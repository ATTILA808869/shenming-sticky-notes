import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Fixed, unlit shading. Bases are lit from the viewer; accessories keep the light
// of the offline modelling preview, so a model looks the same in both places.
function flatMaterial({ accessory = false, map = null, transparent = false, alphaTest = 0 } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent,
    uniforms: { map: { value: map }, cutoff: { value: alphaTest } },
    vertexShader: `
      attribute ${accessory ? "vec4" : "vec3"} color;
      varying vec4 shade;
      ${map ? "varying vec2 at;" : ""}
      void main() {
        ${accessory ? `
          vec3 n = normalize(normal);
          shade = vec4(color.rgb * (.46 + .61 * abs(dot(n, vec3(-.38, .73, .56)))), color.a);
        ` : `
          vec3 n = normalize(normalMatrix * normal);
          shade = vec4(color * (.59 + .50 * abs(dot(n, vec3(-.45, .69, -.55)))), 1.0);
        `}
        ${map ? "at = uv;" : ""}
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float cutoff;
      varying vec4 shade;
      ${map ? "uniform sampler2D map; varying vec2 at;" : ""}
      void main() {
        vec4 paint = shade${map ? " * texture2D(map, at)" : ""};
        if (paint.a < cutoff) discard;
        gl_FragColor = vec4(clamp(paint.rgb, 0.0, 1.0), ${transparent ? "paint.a" : "1.0"});
      }`
  });
}

const channels = ["getX", "getY", "getZ", "getW"];
// Read any glTF attribute (interleaved, quantized or plain) as ordinary numbers.
function numbers(attribute, size) {
  const out = new Float32Array(attribute.count * size);
  for (let i = 0; i < attribute.count; i++) {
    for (let k = 0; k < size; k++) out[i * size + k] = k < attribute.itemSize ? attribute[channels[k]](i) : 1;
  }
  return out;
}

// Turn whatever the modelling tool exported (many parts, moved or rotated nodes,
// repeated beads, vertex colours, textures) into one mesh per look, in model space.
function flattenModel(model) {
  const groups = new Map();
  const paint = new THREE.Color();
  model.updateMatrixWorld(true);
  model.traverse(part => {
    if (!part.isMesh) return;
    const source = part.material;
    const map = part.geometry.attributes.uv ? source.map : null;
    const key = map || source.transparent || source.alphaTest ? source : "solid";
    if (!groups.has(key)) {
      groups.set(key, { map, transparent: source.transparent, alphaTest: source.alphaTest, position: [], normal: [], color: [], uv: [], index: [], count: 0 });
    }
    const group = groups.get(key);
    // glTF: a model without normals is meant to have flat faces.
    const raw = part.geometry.attributes.normal || !part.geometry.index ? part.geometry : part.geometry.toNonIndexed();
    const uvChannel = map?.channel ? raw.attributes["uv" + map.channel] ?? raw.attributes.uv : raw.attributes.uv;
    const count = raw.attributes.position.count;
    const colors = new Uint8Array(count * 4);
    const vertexColors = raw.attributes.color && numbers(raw.attributes.color, 4);
    for (let i = 0; i < count; i++) {
      paint.copy(source.color);
      if (vertexColors) {
        paint.r *= vertexColors[i * 4]; paint.g *= vertexColors[i * 4 + 1]; paint.b *= vertexColors[i * 4 + 2];
      }
      paint.convertLinearToSRGB();
      const alpha = source.opacity * (vertexColors ? vertexColors[i * 4 + 3] : 1);
      colors.set([paint.r, paint.g, paint.b, alpha].map(value => Math.round(Math.min(1, Math.max(0, value)) * 255)), i * 4);
    }
    const instance = new THREE.Matrix4();
    for (let copy = 0; copy < (part.isInstancedMesh ? part.count : 1); copy++) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(numbers(raw.attributes.position, 3), 3));
      if (raw.attributes.normal) geometry.setAttribute("normal", new THREE.BufferAttribute(numbers(raw.attributes.normal, 3), 3));
      else geometry.computeVertexNormals();
      if (part.isInstancedMesh) {
        part.getMatrixAt(copy, instance);
        geometry.applyMatrix4(instance);
      }
      geometry.applyMatrix4(part.matrixWorld);
      group.position.push(geometry.attributes.position.array);
      group.normal.push(geometry.attributes.normal.array);
      group.color.push(colors);
      if (map) group.uv.push(numbers(uvChannel, 2));
      const index = raw.index ? Uint32Array.from(raw.index.array) : Uint32Array.from({ length: count }, (_, i) => i);
      group.index.push(index.map(i => i + group.count));
      group.count += count;
    }
  });
  const join = (Type, parts) => {
    const all = new Type(parts.reduce((sum, part) => sum + part.length, 0));
    let offset = 0;
    for (const part of parts) { all.set(part, offset); offset += part.length; }
    return all;
  };
  const flat = new THREE.Group();
  for (const group of groups.values()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(join(Float32Array, group.position), 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(join(Float32Array, group.normal), 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(join(Uint8Array, group.color), 4, true));
    if (group.map) {
      geometry.setAttribute("uv", new THREE.BufferAttribute(join(Float32Array, group.uv), 2));
      // Colours are mixed as they are seen on screen, like the plain-colour parts.
      group.map.colorSpace = THREE.NoColorSpace;
      group.map.needsUpdate = true;
    }
    geometry.setIndex(new THREE.BufferAttribute(join(Uint32Array, group.index), 1));
    flat.add(new THREE.Mesh(geometry, flatMaterial({ accessory: true, ...group })));
  }
  return flat;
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

// A decoration's angles in degrees. Pictures only use turn and roll.
const facing = new THREE.Euler();
function setFacing({ turn = 0, tilt = 0, roll = 0 }) {
  return facing.set(-tilt * Math.PI / 180, -turn * Math.PI / 180, -roll * Math.PI / 180, "YXZ");
}

// The outermost points of a model around its centre: enough to tell how much room it
// takes at any angle without going through every vertex again.
function outermostPoints(model, center, scale) {
  const directions = [], best = [], points = [];
  for (let i = 0; i < 240; i++) {
    const y = 1 - (i + .5) / 120, r = Math.sqrt(1 - y * y), angle = i * 2.399963;
    directions.push([r * Math.cos(angle), y, r * Math.sin(angle)]);
    best.push(-Infinity);
    points.push(new THREE.Vector3());
  }
  for (const { geometry } of model.children) {
    const { array } = geometry.attributes.position;
    for (let v = 0; v < array.length; v += 3) {
      for (let i = 0; i < directions.length; i++) {
        const d = directions[i], reach = array[v] * d[0] + array[v + 1] * d[1] + array[v + 2] * d[2];
        if (reach > best[i]) { best[i] = reach; points[i].fromArray(array, v); }
      }
    }
  }
  return [...new Map(points.map(point => [point.toArray().join(), point])).values()]
    .map(point => point.sub(center).multiplyScalar(scale));
}

export function createPaperArtScene({ onRestore } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .05, 8);
  const loader = new GLTFLoader();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const view = { width: 1, height: 1 };
  const baseMaterial = flatMaterial();
  const bases = new WeakMap();
  const objects = new Map();
  const plane = new THREE.PlaneGeometry(1, 1);
  let currentBase;
  // Phones drop the 3D context in the background; three.js rebuilds it, we only redraw.
  renderer.domElement.addEventListener("webglcontextrestored", () => onRestore?.());

  function baseMeshFor(base) {
    if (!bases.has(base)) bases.set(base, createBase(base, baseMaterial));
    return bases.get(base);
  }

  async function load(url) {
    const { scene: source } = await loader.loadAsync(url);
    const model = flattenModel(source);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.x) || size.x <= 0 || size.y <= 0) throw new Error("Empty accessory model");

    const template = new THREE.Group();
    const normalized = new THREE.Group();
    normalized.scale.setScalar(1 / size.x);
    // Accessories turn around their middle.
    normalized.position.copy(center).multiplyScalar(-1 / size.x);
    normalized.add(model);
    template.add(normalized);
    const height = size.y / size.x, depth = size.z / size.x;
    const points = outermostPoints(model, center, 1 / size.x), point = new THREE.Vector3(), room = new THREE.Box3();
    let known, extent;
    // Room taken at the given angles, for a width of 1: how far the lowest point is below
    // the middle, the total height, and the footprint on the paper.
    const extentAt = angles => {
      const key = [angles.turn, angles.tilt, angles.roll].join();
      if (key !== known) {
        const rotation = new THREE.Quaternion().setFromEuler(setFacing(angles));
        room.makeEmpty();
        for (const p of points) room.expandByPoint(point.copy(p).applyQuaternion(rotation));
        known = key;
        extent = { below: -room.min.y, height: room.max.y - room.min.y,
          width: 2 * Math.max(-room.min.x, room.max.x), depth: 2 * Math.max(-room.min.z, room.max.z) };
      }
      return extent;
    };
    return { template, height, depth, extentAt };
  }

  // Angles after dragging a decoration like a ball, as seen on screen (all in radians).
  function rotated(angles, right, down, clockwise = 0) {
    const axis = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(camera.quaternion);
    const by = (direction, angle) => new THREE.Quaternion().setFromAxisAngle(direction, angle);
    const result = by(axis(0, 0, 1), -clockwise).multiply(by(axis(0, 1, 0), right)).multiply(by(axis(1, 0, 0), down))
      .multiply(new THREE.Quaternion().setFromEuler(setFacing(angles)));
    const { x, y, z } = facing.setFromQuaternion(result, "YXZ");
    // "|| 0" avoids showing minus zero.
    const degrees = value => Math.round(-value * 180 / Math.PI) || 0;
    return { turn: degrees(y), tilt: degrees(x), roll: degrees(z) };
  }

  function objectFor(item) {
    if (objects.has(item)) return objects.get(item);
    let object;
    if (item.mesh) {
      object = item.mesh.template.clone();
    } else {
      const texture = new THREE.CanvasTexture(item.image);
      texture.colorSpace = THREE.SRGBColorSpace;
      object = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: texture, alphaTest: 17 / 255, transparent: true, side: THREE.DoubleSide }));
    }
    object.traverse(child => { child.userData.item = item; });
    objects.set(item, object);
    scene.add(object);
    return object;
  }

  function draw({ base, items, selection, width, height, pixelRatio = 1, scale, yaw, pitch, target }) {
    if (width <= 0 || height <= 0) return null;
    const baseMesh = baseMeshFor(base);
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
      object.rotation.copy(setFacing(item));
      if (item.mesh) {
        object.scale.setScalar(item.width);
        object.position.set(item.x, item.y + item.width * item.mesh.extentAt(item).below, item.z);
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
    if (view.width !== width || view.height !== height || view.pixelRatio !== pixelRatio) {
      Object.assign(view, { width, height, pixelRatio });
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    }
    renderer.render(scene, camera);
    return { canvas: renderer.domElement, outline: objects.has(selection) ? outlineOf(selection) : undefined };
  }

  function project(point) {
    point.project(camera);
    return [(point.x + 1) * view.width / 2, (1 - point.y) * view.height / 2];
  }

  function outlineOf(item) {
    const object = objects.get(item);
    if (!item.mesh) {
      return { points: [[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]].map(([x,y]) => project(object.localToWorld(new THREE.Vector3(x,y,0)))) };
    }
    const { height, depth } = item.mesh, points = [];
    for (const x of [-.5, .5]) for (const y of [-height / 2, height / 2]) for (const z of [-depth / 2, depth / 2]) {
      points.push(project(object.localToWorld(new THREE.Vector3(x, y, z))));
    }
    const left = Math.min(...points.map(p => p[0])), top = Math.min(...points.map(p => p[1]));
    return { rect: [left, top, Math.max(...points.map(p => p[0])) - left, Math.max(...points.map(p => p[1])) - top] };
  }

  // The decoration whose outline is closest to a point on the preview, within reach.
  function nearby(x, y, reach) {
    let best, bestDistance = reach;
    for (const item of objects.keys()) {
      const { rect, points } = outlineOf(item);
      const xs = rect ? [rect[0], rect[0] + rect[2]] : points.map(p => p[0]);
      const ys = rect ? [rect[1], rect[1] + rect[3]] : points.map(p => p[1]);
      const distance = Math.hypot(Math.max(Math.min(...xs) - x, 0, x - Math.max(...xs)), Math.max(Math.min(...ys) - y, 0, y - Math.max(...ys)));
      if (distance < bestDistance) { best = item; bestDistance = distance; }
    }
    return best;
  }

  // Height of the paper that carries something standing at x, z: the highest face under
  // its footprint, no higher than `from`. Rolled paper is hollow, so one point is not enough.
  function surface(base, x, z, from, width, depth) {
    const { array } = baseMeshFor(base).geometry.attributes.position;
    // Check points at most 4 mm apart, so a wide piece cannot miss the thin rims of the rolls.
    const reachX = width * 4 / 11, reachZ = depth * 4 / 11;
    const stepsX = Math.max(8, Math.ceil(2 * reachX / .004)), stepsZ = Math.max(8, Math.ceil(2 * reachZ / .004));
    const stepX = 2 * reachX / stepsX, stepZ = 2 * reachZ / stepsZ, startX = x - reachX, startZ = z - reachZ;
    let top = 0; // the table
    for (let i = 0; i < array.length; i += 9) {
      const ax = array[i], ay = array[i + 1], az = array[i + 2], bx = array[i + 3], by = array[i + 4], bz = array[i + 5];
      const cx = array[i + 6], cy = array[i + 7], cz = array[i + 8];
      if (Math.max(ay, by, cy) <= top || Math.min(ay, by, cy) > from) continue;
      if (Math.max(ax, bx, cx) < x - width / 2 || Math.min(ax, bx, cx) > x + width / 2) continue;
      if (Math.max(az, bz, cz) < z - depth / 2 || Math.min(az, bz, cz) > z + depth / 2) continue;
      const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(area) < 1e-12) continue; // upright face
      const lastI = Math.min(stepsX, Math.floor((Math.max(ax, bx, cx) - startX) / stepX));
      const lastK = Math.min(stepsZ, Math.floor((Math.max(az, bz, cz) - startZ) / stepZ)), firstK = Math.max(0, Math.ceil((Math.min(az, bz, cz) - startZ) / stepZ));
      for (let n = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - startX) / stepX)); n <= lastI; n++) for (let k = firstK; k <= lastK; k++) {
        const px = startX + n * stepX, pz = startZ + k * stepZ;
        const u = ((px - ax) * (cz - az) - (cx - ax) * (pz - az)) / area;
        const v = ((bx - ax) * (pz - az) - (px - ax) * (bz - az)) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const y = ay + u * (by - ay) + v * (cy - ay);
        if (y <= from && y > top) top = y;
      }
    }
    return top;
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

  return { draw, load, pick, nearby, surface, rotated };
}
