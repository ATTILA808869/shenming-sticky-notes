// 把做好的 3D 配件接進紙藝試搭：檢查、壓縮、做縮圖、登記。用法見 docs/paper-art-models.md。
import { access, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { checkModel, describeModel, limits, optimizeModel, readModel } from "./paper-art-model.mjs";

const registryFile = "lib/paper-art-accessories.json", assets = "public/paper-art-assets";
const usage = `用法：npm run paper-art:add -- <模型資料夾或 GLB> --id lotus-lamp --name 蓮花燈 --width 8.5
  --width    含裝飾的最大寬度（公分）
  --preview  預覽圖，省略時用資料夾裡唯一的 PNG
  --check    只檢查，不寫入任何檔案
  --replace  更新已登記的同一款配件`;

async function only(folder, extension) {
  const found = (await readdir(folder)).filter(name => name.toLowerCase().endsWith(extension));
  if (found.length !== 1) throw new Error(`${folder} 裡有 ${found.length} 個 ${extension} 檔，請直接指定要用哪一個。`);
  return join(folder, found[0]);
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    id: { type: "string" }, name: { type: "string" }, width: { type: "string" }, preview: { type: "string" },
    check: { type: "boolean" }, replace: { type: "boolean" }
  } });
  const widthCm = Number(values.width);
  if (positionals.length !== 1 || !Number.isFinite(widthCm) || widthCm <= 0) throw new Error(usage);
  const source = resolve(positionals[0]);
  const glb = (await stat(source)).isDirectory() ? await only(source, ".glb") : source;

  const original = await readFile(glb), document = await readModel(original);
  const info = describeModel(document), { errors, warnings } = checkModel(info, widthCm);
  const size = factor => [info.width, info.depth, info.height].map(value => (value * factor).toFixed(1)).join(" × ");
  console.log(`檔案尺寸（寬 × 深 × 高）：${size(1)} 公分`);
  console.log(`試搭顯示：${size(widthCm / info.width)} 公分`);
  console.log(`${info.triangles.toLocaleString()} 個三角形、${info.materials} 種材質、${info.textures} 張貼圖`);
  for (const warning of warnings) console.warn("請確認：" + warning);
  if (errors.length) throw new Error(errors.join("\n"));

  const bytes = await optimizeModel(document);
  console.log(`檔案大小：${Math.round(original.length / 1024)} KB → ${Math.round(bytes.length / 1024)} KB`);
  if (bytes.length > limits.bytes) throw new Error("壓縮後仍超過 4 MB，請減少三角形或貼圖。");
  if (values.check) return console.log("檢查通過，沒有寫入檔案。");

  const id = values.id ?? "", name = values.name?.trim();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || !name) throw new Error("--id 請用小寫英文、數字和連字號，並用 --name 填中文名稱。\n" + usage);
  const registry = JSON.parse(await readFile(registryFile, "utf8")), index = registry.findIndex(item => item.id === id);
  const taken = index >= 0 || await access(join(assets, id + ".glb")).then(() => true, () => false);
  if (taken && !values.replace) throw new Error(`「${id}」已經存在。新配件請換一個 id；要更新同一款請加 --replace。`);
  const preview = values.preview ? resolve(values.preview) : await only(dirname(glb), ".png");
  const thumbnail = await sharp(preview).resize(160, 160, { fit: "contain", background: "#2c1e17" }).flatten({ background: "#2c1e17" }).webp({ quality: 90 }).toBuffer();

  const entry = { id, name, widthCm };
  if (index >= 0) registry[index] = entry; else registry.push(entry);
  await writeFile(join(assets, id + ".glb"), bytes);
  await writeFile(join(assets, id + ".webp"), thumbnail);
  await writeFile(registryFile, JSON.stringify(registry, null, 2) + "\n");
  console.log(`已登記「${name}」。執行 npm test 後，就能在試搭頁的「裝飾配件區」看到。`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
