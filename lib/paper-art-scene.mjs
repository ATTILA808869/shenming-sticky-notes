import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

function flatMaterial(vertexColors) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { paint: { value: new THREE.Vector3() } },
    vertexShader: `
      ${vertexColors ? "attribute vec3 color;" : "uniform vec3 paint;"}
      varying vec3 shade;
      void main() {
        ${vertexColors ? `
          vec3 n = normalize(normalMatrix * normal);
          shade = color * (.59 + .50 * abs(dot(n, vec3(-.45, .69, -.55))));
        ` : `
          vec3 n = normalize(normal);
          shade = paint * (.46 + .61 * abs(dot(n, vec3(-.38, .73, .56))));
        `}
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 shade;
      void main() { gl_FragColor = vec4(clamp(shade, 0.0, 1.0), 1.0); }`
  });
}

function createBase(data, material) {
  const positions = [];
  const colors = [];
  for (const [rgb, vertices] of data) {
    for (const point of vertices) {
      positions.push(...point);
      colors.push(...rgb);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

export function createPaperArtScene() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .05, 8);
  const loader = new GLTFLoader();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const baseMaterial = flatMaterial(true);
  const bases = new WeakMap();
  const objects = new Map();
  const plane = new THREE.PlaneGeometry(1, 1);
  let currentBase;

  async function load(url) {
    const { scene: model } = await loader.loadAsync(url);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.x) || size.x <= 0 || size.y <= 0) throw new Error("Empty accessory model");

    // Preserve the source faces and the reference viewer's flat, fixed lighting.
    model.traverse(part => {
      if (!part.isMesh) return;
      const material = flatMaterial(false);
      const color = part.material.color.clone().convertLinearToSRGB();
      material.uniforms.paint.value.set(color.r, color.g, color.b);
      part.material = material;
    });
    const template = new THREE.Group();
    const normalized = new THREE.Group();
    normalized.scale.setScalar(1 / size.x);
    normalized.position.set(-center.x / size.x, -bounds.min.y / size.x, -center.z / size.x);
    normalized.add(model);
    template.add(normalized);
    return { template, height: size.y / size.x };
  }

  function objectFor(item) {
    if (objects.has(item)) return objects.get(item);
    let object;
    if (item.mesh) {
      object = item.mesh.template.clone();
    } else {
      const texture = new THREE.CanvasTexture(item.image);
      texture.colorSpace = THREE.SRGBColorSpace;
      object = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: texture, alphaTest: 17 / 255, side: THREE.DoubleSide }));
    }
    object.traverse(child => { child.userData.item = item; });
    objects.set(item, object);
    scene.add(object);
    return object;
  }

  function draw({ base, items, selection, width, height, scale, yaw, pitch, target }) {
    if (width <= 0 || height <= 0) return null;
    if (!bases.has(base)) bases.set(base, createBase(base, baseMaterial));
    const baseMesh = bases.get(base);
    if (currentBase !== baseMesh) {
      if (currentBase) scene.remove(currentBase);
      scene.add(baseMesh);
      currentBase = baseMesh;
    }
    for (const [item, object] of objects) {
      if (items.includes(item)) continue;
      scene.remove(object);
      if (!item.mesh) {
        object.material.map.dispose();
        object.material.dispose();
      }
      objects.delete(item);
    }
    for (const item of items) {
      const object = objectFor(item);
      object.rotation.set(0, -item.turn * Math.PI / 180, item.mesh ? 0 : -item.roll * Math.PI / 180, "YXZ");
      if (item.mesh) {
        object.scale.setScalar(item.width);
        object.position.set(item.x, item.y, item.z);
      } else {
        const imageHeight = item.width * item.image.height / item.image.width;
        object.scale.set(item.width, imageHeight, 1);
        object.position.set(item.x, item.y + imageHeight / 2, item.z);
      }
    }

    // Match the existing stage's camera so switching renderers does not jump the layout.
    const distance = 1 / .62;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * scale * distance)));
    camera.aspect = width / height;
    camera.position.set(distance * Math.sin(yaw) * Math.cos(pitch),
      target + distance * Math.sin(pitch), distance * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(0, target, 0);
    camera.updateProjectionMatrix();
    if (renderer.domElement.width !== width || renderer.domElement.height !== height) renderer.setSize(width, height, false);
    renderer.render(scene, camera);

    const object = objects.get(selection);
    let outline;
    if (object) {
      if (selection.mesh) {
        const { min, max } = new THREE.Box3().setFromObject(object);
        const corners = [];
        for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
          corners.push(new THREE.Vector3(x, y, z));
        }
        const points = corners.map(project);
        const left = Math.min(...points.map(p => p[0])), top = Math.min(...points.map(p => p[1]));
        outline = { rect: [left, top, Math.max(...points.map(p => p[0])) - left, Math.max(...points.map(p => p[1])) - top] };
      } else {
        outline = { points: [[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]].map(([x,y]) => project(object.localToWorld(new THREE.Vector3(x,y,0)))) };
      }
    }
    return { canvas: renderer.domElement, outline };

    function project(point) {
      point.project(camera);
      return [(point.x + 1) * width / 2, (1 - point.y) * height / 2];
    }
  }

  function pick(x, y) {
    raycaster.setFromCamera(pointer.set(x * 2 - 1, 1 - y * 2), camera);
    for (const hit of raycaster.intersectObjects(scene.children, true)) {
      const item = hit.object.userData.item;
      if (!item || item.mesh) return item;
      const { width, height } = item.image;
      const alpha = item.image.getContext("2d").getImageData(
        Math.min(width - 1, Math.floor(hit.uv.x * width)),
        Math.min(height - 1, Math.floor((1 - hit.uv.y) * height)), 1, 1
      ).data[3];
      if (alpha > 16) return item;
    }
  }

  return { draw, load, pick };
}
