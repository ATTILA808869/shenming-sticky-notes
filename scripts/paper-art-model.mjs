import { Logger, NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, quantize, textureCompress, weld } from "@gltf-transform/functions";
import sharp from "sharp";

export const limits = { triangles: 150_000, bytes: 4 * 1024 * 1024, minWidthCm: 0.5, maxWidthCm: 38, maxHeightCm: 60, textureSize: 1024 };

const packed = ["KHR_draco_mesh_compression", "EXT_meshopt_compression", "KHR_texture_basisu"];

export async function readModel(bytes) {
  const { json } = await new NodeIO().binaryToJSON(bytes).catch(() => { throw new Error("這不是 GLB 檔，請匯出 GLB 2.0。"); });
  const used = packed.filter(name => json.extensionsUsed?.includes(name));
  if (used.length) throw new Error(`官網讀不到用 ${used.join("、")} 壓縮的模型，匯出時請關閉壓縮。`);
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(bytes);
}

// 檔案本身的尺寸（公分）與內容；GLB 的單位是公尺、Y 軸向上。
export function describeModel(document) {
  const root = document.getRoot(), scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (!scene) throw new Error("GLB 裡沒有場景。");
  const { min, max } = getBounds(scene);
  const [width, height, depth] = max.map((value, axis) => (value - min[axis]) * 100);
  if (![width, height, depth].every(Number.isFinite) || width <= 0 || height <= 0) throw new Error("GLB 裡沒有看得到的模型。");
  let triangles = 0;
  for (const node of root.listNodes()) {
    const copies = node.getExtension("EXT_mesh_gpu_instancing")?.listAttributes()[0]?.getCount() ?? 1;
    for (const part of node.getMesh()?.listPrimitives() ?? []) {
      triangles += copies * (part.getIndices() ?? part.getAttribute("POSITION")).getCount() / 3;
    }
  }
  return { width, height, depth, bottom: min[1] * 100, triangles: Math.round(triangles),
    materials: root.listMaterials().length, textures: root.listTextures().length };
}

// errors 代表放上官網會出問題；warnings 請再看一眼。
export function checkModel(info, widthCm) {
  const errors = [];
  const warnings = [];
  const heightCm = info.height * widthCm / info.width, ratio = info.width / widthCm;
  if (!(widthCm >= limits.minWidthCm && widthCm <= limits.maxWidthCm)) errors.push(`寬度要在 ${limits.minWidthCm}–${limits.maxWidthCm} 公分之間。`);
  if (heightCm > limits.maxHeightCm) errors.push(`換算後高 ${heightCm.toFixed(1)} 公分，超過試搭區可放的 ${limits.maxHeightCm} 公分。`);
  if (info.triangles > limits.triangles) errors.push(`有 ${info.triangles.toLocaleString()} 個三角形，手機會卡，請簡化到 ${limits.triangles.toLocaleString()} 以內。`);
  if (ratio > 2 || ratio < 0.5) warnings.push(`檔案寬 ${info.width.toFixed(2)} 公分，和指定的 ${widthCm} 公分差很多；請確認匯出單位是公尺。顯示時會等比縮放成 ${widthCm} 公分。`);
  if (Math.abs(info.bottom) > info.height * 0.02) warnings.push(`最低點在 ${info.bottom.toFixed(2)} 公分，不在地面；顯示時會自動貼地。`);
  if (info.depth > info.width * 3 || info.height > info.width * 6) warnings.push("深度或高度比寬度大很多；請確認 Y 軸向上、+Z 是正面，而且沒有飛出去的雜點。");
  return { errors, warnings };
}

// 平面折紙感的模型不必存法線：讀取時會重新算出平面，檔案小很多。
function dropFlatNormals(document) {
  for (const mesh of document.getRoot().listMeshes()) for (const part of mesh.listPrimitives()) {
    const position = part.getAttribute("POSITION"), normal = part.getAttribute("NORMAL"), index = part.getIndices();
    if (!normal || part.getMode() !== 4) continue;
    const count = (index ?? position).getCount(), at = i => index ? index.getScalar(i) : i;
    let flat = true;
    for (let i = 0; flat && i < count; i += 3) {
      const corners = [at(i), at(i + 1), at(i + 2)], [p, q, r] = corners.map(c => position.getElement(c, []));
      const u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]);
      const face = u.map((_, k) => u[(k + 1) % 3] * w[(k + 2) % 3] - u[(k + 2) % 3] * w[(k + 1) % 3]);
      const size = Math.hypot(...face);
      if (size < 1e-14) continue;
      flat = corners.every(c => Math.abs(normal.getElement(c, []).reduce((sum, v, k) => sum + v * face[k], 0)) / size > 0.995);
    }
    if (flat) part.setAttribute("NORMAL", null);
  }
}

export async function optimizeModel(document) {
  document.setLogger(new Logger(Logger.Verbosity.WARN));
  dropFlatNormals(document);
  await document.transform(
    dedup(), prune(), weld(),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [limits.textureSize, limits.textureSize], quality: 88 }),
    quantize({ quantizePosition: 14, quantizeNormal: 10 })
  );
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).writeBinary(document);
}
