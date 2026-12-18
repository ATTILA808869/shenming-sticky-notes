import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { GET } from "../app/paper-art/route";

test("the paper-art page wraps the studio in the site shell and loads its split files in order", async () => {
  const html = await (await GET()).text();
  assert.ok(html.includes('<main class="brand-shell studio-main"'), "site header and main were inserted");
  const order = ["/paper-art-assets/studio.css", "/brand.css", "/paper-art-layout.css", "/paper-art-assets/models.js", "/paper-art-assets/studio.js"]
    .map(file => html.indexOf(file));
  assert.ok(order.every(index => index > 0), "every split file is referenced");
  assert.deepEqual([...order].sort((a, b) => a - b), order, "styles and scripts keep their original order");
  assert.ok(html.length < 40_000, "the page itself no longer carries the 3 MB model data");
});

test("the model data file only declares the models", async () => {
  const models = await readFile("public/paper-art-assets/models.js", "utf8");
  assert.match(models, /^\/\/.*\nconst models=\[/);
  assert.ok(models.trimEnd().endsWith("];"));
});
