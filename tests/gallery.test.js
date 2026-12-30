import test from "node:test";
import assert from "node:assert/strict";
import { GALLERY } from "../src/layout/layouts/gallery.js";
import { validateLayout, expandLayout } from "../src/layout/layoutEngine.js";
import { sampleCard } from "../src/layout/sampleData.js";

test("every ready-made template is valid and fills without warnings", () => {
  assert.equal(new Set(GALLERY.map((g) => g.id)).size, GALLERY.length);
  for (const { id, layout } of GALLERY) {
    assert.deepEqual(validateLayout(layout), [], id);
    const out = expandLayout(layout, sampleCard());
    assert.deepEqual(out.warnings, [], id);
    const text = JSON.stringify(out.blocks);
    assert.ok(text.includes("Sample Student Name"), id);
    assert.ok(!/undefined|NaN|\{\{/.test(text), id);
  }
});
