import { copyFile, mkdir } from "node:fs/promises";
import { delimiter, join, resolve } from "node:path";
import { build } from "esbuild";
import sharp from "sharp";

const output = resolve(process.argv[2] ?? "public/paper-art-assets");
await mkdir(output, { recursive: true });
if (process.argv[3]) {
  const source = resolve(process.argv[3]);
  await Promise.all([
    copyFile(join(source, "mini-treasure-chest.glb"), join(output, "mini-treasure-chest.glb")),
    sharp(join(source, "mini-treasure-chest-preview.png")).resize(128, 128, {
      fit: "contain", background: "#2c1e17"
    }).webp({ quality: 90 }).toFile(join(output, "mini-treasure-chest.webp"))
  ]);
}
await build({
  entryPoints: ["lib/paper-art-scene.mjs"],
  outfile: join(output, "scene.mjs"),
  bundle: true,
  format: "esm",
  minify: true,
  target: "es2020",
  nodePaths: (process.env.NODE_PATH ?? "").split(delimiter).filter(Boolean)
});
