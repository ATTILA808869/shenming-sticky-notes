import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import sharp from "sharp";
import * as THREE from "three";

const out = resolve(process.argv[2] ?? "public/paper-art-assets");
const chest = new THREE.Group();
const colors = {
  gold: 0xeac044, edge: 0xffdf69, darkGold: 0xb17818, shade: 0x633513,
  lining: 0x492015, red: 0xaa3223, ruby: 0xd25a36, cream: 0xffe49b
};
const materials = new Map();

function mesh(parent, geometry, color, position = [0, 0, 0], rotation = [0, 0, 0]) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshBasicMaterial({ color }));
  const part = new THREE.Mesh(geometry, materials.get(color));
  part.position.set(...position);
  part.rotation.set(...rotation);
  parent.add(part);
}

function box(parent, size, pos, color) {
  mesh(parent, new THREE.BoxGeometry(...size), color, pos);
}

function disc(parent, radius, thickness, pos, color, steps = 10, tilt = Math.PI / 2) {
  mesh(parent, new THREE.CylinderGeometry(radius, radius, thickness, steps), color, pos, [tilt, 0, 0]);
}

function face(parent, points, color) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
  mesh(parent, geometry, color);
}

box(chest, [1, .055, .744], [0, .028, 0], colors.darkGold);
box(chest, [.98, .34, .048], [0, .213, .346], colors.gold);
box(chest, [.98, .34, .048], [0, .213, -.346], colors.darkGold);
for (const side of [-1, 1]) {
  box(chest, [.045, .34, .72], [side * .475, .213, 0], colors.gold);
  box(chest, [.055, .035, .736], [side * .475, .385, 0], colors.edge);
  box(chest, [.042, .33, .008], [side * .428, .213, .374], colors.edge);
}
box(chest, [.966, .04, .69], [0, .30, 0], colors.lining);
box(chest, [1, .037, .05], [0, .385, .35], colors.edge);
box(chest, [1, .035, .05], [0, .057, .35], colors.darkGold);

const lid = new THREE.Group();
lid.position.set(0, .395, -.348);
lid.rotation.x = -Math.PI * .27;
chest.add(lid);
const arc = Array.from({ length: 9 }, (_, i) => {
  const angle = Math.PI * i / 8;
  return [Math.sin(angle) * .176, .362 * (1 - Math.cos(angle))];
});
for (let i = 0; i < arc.length - 1; i++) {
  const [ax, az] = arc[i], [bx, bz] = arc[i + 1];
  const left = -.513, right = .513;
  const a = [left, ax, az], b = [right, ax, az], c = [right, bx, bz], d = [left, bx, bz];
  const gold = [0xebbc3e, 0xf5cf52, 0xffd955, 0xe6b031][i % 4];
  face(lid, [a, b, c, a, c, d], gold);
  for (const x of [left, right]) {
    face(lid, [[x, 0, .362], [x, ax, az], [x, bx, bz]], colors.darkGold);
  }
}
box(lid, [1.01, .024, .72], [0, -.015, .36], colors.lining);
box(lid, [1.041, .043, .04], [0, .006, .719], colors.edge);
box(lid, [1.043, .015, .035], [0, -.024, .722], colors.shade);
for (let i = 0; i < 11; i++) {
  disc(lid, .024, .016, [(i - 5) * .088, -.031, .742], colors.darkGold, 8);
  disc(lid, .010, .022, [(i - 5) * .088, -.031, .743], colors.cream, 6);
}

for (const [x, z, r, h] of [[-.27, .12, .105, .09], [.20, .20, .10, .085],
  [-.09, -.15, .095, .118], [.24, -.105, .086, .14], [.03, .08, .08, .15]]) {
  disc(chest, r, h, [x, .32 + h / 2, z], colors.darkGold, 9, 0);
  disc(chest, r * .87, .012, [x, .328 + h, z], colors.edge, 9, 0);
  disc(chest, r * .45, .016, [x, .331 + h, z], colors.cream, 8, 0);
}

disc(chest, .149, .028, [0, .262, .379], colors.shade, 12);
disc(chest, .136, .033, [0, .262, .390], colors.edge, 12);
disc(chest, .111, .037, [0, .262, .406], colors.red, 12);
for (let i = 0; i < 8; i++) {
  const angle = i / 8 * Math.PI * 2;
  disc(chest, .022, .018, [.071 * Math.cos(angle), .262 + .071 * Math.sin(angle), .431], colors.edge, 6);
}
disc(chest, .040, .019, [0, .262, .435], colors.cream, 8);
disc(chest, .022, .022, [0, .262, .438], colors.ruby, 8);

chest.updateMatrixWorld(true);
const bounds = new THREE.Box3().setFromObject(chest);
const center = bounds.getCenter(new THREE.Vector3());
const width = bounds.getSize(new THREE.Vector3()).x;
const normalize = point => [(point.x - center.x) / width, (point.y - bounds.min.y) / width, (point.z - center.z) / width];
const groups = new Map();
const thumbnail = [];
const camera = new THREE.OrthographicCamera(-.83, .83, .83, -.83, .01, 20);
camera.position.set(2.1, 1.55, 2.75);
camera.lookAt(0, .38, .02);
camera.updateMatrixWorld(true);
const light = new THREE.Vector3(.38, .8, .49).normalize();
const round = n => Number(n.toFixed(5));

chest.traverse(part => {
  if (!part.isMesh) return;
  const { geometry, material, matrixWorld } = part;
  const srgb = material.color.clone().convertLinearToSRGB();
  const key = material.color.getHexString();
  if (!groups.has(key)) groups.set(key, [[srgb.r, srgb.g, srgb.b].map(round), []]);
  const positions = geometry.attributes.position;
  const vertex = index => new THREE.Vector3().fromBufferAttribute(positions, index).applyMatrix4(matrixWorld);
  for (let i = 0; i < (geometry.index?.count ?? positions.count); i += 3) {
    const points = [i, i + 1, i + 2].map(index => vertex(geometry.index?.getX(index) ?? index));
    groups.get(key)[1].push(...points.map(point => normalize(point).map(round)));
    const world = points.map(point => new THREE.Vector3(...normalize(point)));
    const normal = new THREE.Triangle(...world).getNormal(new THREE.Vector3());
    const projection = world.map(point => point.clone().project(camera));
    const brightness = .57 + .43 * Math.abs(normal.dot(light));
    const fill = [srgb.r, srgb.g, srgb.b].map(c => Math.min(255, Math.round(c * brightness * 255)));
    thumbnail.push({
      z: projection.reduce((sum, point) => sum + point.z, 0),
      svg: `<polygon points="${projection.map(point => `${round((point.x + 1) * 128)},${round((1 - point.y) * 128)}`).join(" ")}" fill="rgb(${fill.join(",")})" stroke="rgb(${fill.join(",")})" stroke-width=".45"/>`
    });
  }
});

await mkdir(out, { recursive: true });
await writeFile(join(out, "mini-treasure-chest.mesh.json"), JSON.stringify([...groups.values()]));
const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${thumbnail.sort((a, b) => b.z - a.z).map(piece => piece.svg).join("")}</svg>`;
await sharp(Buffer.from(drawing)).trim().resize(128, 128, { fit: "contain", background: "#00000000" })
  .webp({ quality: 87 }).toFile(join(out, "mini-treasure-chest.webp"));
