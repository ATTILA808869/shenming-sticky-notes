// 打包試搭頁的 3D 顯示程式：lib/paper-art-scene.mjs → public/paper-art-assets/scene.mjs
import { build } from "esbuild";

await build({
  entryPoints: ["lib/paper-art-scene.mjs"],
  outfile: process.argv[2] ?? "public/paper-art-assets/scene.mjs",
  bundle: true,
  format: "esm",
  minify: true,
  target: "es2020"
});
