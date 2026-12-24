import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { checkModel, describeModel, limits, readModel } from "../scripts/paper-art-model.mjs";
import { paperArtAccessories } from "./paper-art-accessories";

test("every registered accessory has a usable model and thumbnail", async () => {
  assert.equal(new Set(paperArtAccessories.map(item => item.id)).size, paperArtAccessories.length, "ids are unique");
  for (const item of paperArtAccessories) {
    assert.match(item.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(item.name.trim());
    const [model, image] = await Promise.all([readFile("public" + item.model), readFile("public" + item.image)]);
    assert.ok(model.length <= limits.bytes, `${item.id} is small enough for phones`);
    assert.equal(image.toString("latin1", 8, 12), "WEBP");
    assert.deepEqual(checkModel(describeModel(await readModel(model)), item.initialWidth * 100).errors, [], item.id);
  }
});

test("the model check catches wrong units and models that are too heavy or tall", () => {
  const good = { width: 8, height: 8, depth: 6, bottom: 0, triangles: 1000, materials: 1, textures: 0 };
  assert.deepEqual(checkModel(good, 8), { errors: [], warnings: [] });
  assert.equal(checkModel({ ...good, width: 800, height: 800, depth: 600 }, 8).warnings.length, 1);
  assert.equal(checkModel({ ...good, triangles: 200_000 }, 8).errors.length, 1);
  assert.equal(checkModel({ ...good, height: 80 }, 8).errors.length, 1);
});

test("the bundled 3D view matches its source", async () => {
  const folder = await mkdtemp(join(tmpdir(), "paper-art-"));
  try {
    const output = join(folder, "scene.mjs");
    await promisify(execFile)(process.execPath, ["scripts/build-paper-art-scene.mjs", output]);
    assert.ok((await readFile(output)).equals(await readFile("public/paper-art-assets/scene.mjs")), "run npm run paper-art:build-scene");
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
