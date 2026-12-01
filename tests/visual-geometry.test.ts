import test from "node:test";
import assert from "node:assert/strict";
import { perimeterPath } from "../trofy/visual-geometry.ts";

test("photo progress draws only the earned fraction clockwise, closing at 100%", () => {
  assert.equal(perimeterPath(104, 54, 0), "");
  assert.equal(perimeterPath(104, 54, .5), "M52 2L102 2L102 52L52 52");
  assert.equal(perimeterPath(104, 54, 1), "M52 2L102 2L102 52L2 52L2 2L52 2Z");
  assert.equal(perimeterPath(104, 54, 2), perimeterPath(104, 54, 1));
  assert.equal(perimeterPath(104, 54, NaN), "");
  assert.equal(perimeterPath(104, 54, -.1), "");
  // One third travels to the upper-right and nearly to the lower-right.
  assert.equal(perimeterPath(104, 54, 1 / 3), "M52 2L102 2L102 52");
});
