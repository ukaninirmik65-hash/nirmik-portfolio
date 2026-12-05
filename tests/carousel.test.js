import test from "node:test";
import assert from "node:assert/strict";
import { carouselPose, relativePosition, CAROUSEL_DURATION, CAROUSEL_INTERVAL } from "../src/utils/carousel.js";

test("curved carousel uses the requested center, adjacent and outer poses", () => {
  assert.deepEqual(carouselPose(0, 164), { x: 0, y: -20, z: -0, scale: 1.12, rotateY: -0, rotateZ: 0, opacity: 1 });
  const adjacent = carouselPose(1, 164), outer = carouselPose(-2, 164);
  assert.equal(adjacent.scale, .82); assert.equal(adjacent.y, 12); assert.equal(adjacent.opacity, .9);
  assert.equal(outer.scale, .59); assert.equal(outer.y, 43); assert.equal(outer.opacity, .58);
  assert.equal(outer.rotateY, 46); assert.equal(outer.rotateZ, -6); assert.equal(outer.z, -170);
  assert.equal(CAROUSEL_INTERVAL, 2600); assert.equal(CAROUSEL_DURATION, 1150);
});
test("loop normalization is visually identical and wrap changes occur only on invisible cards", () => {
  for (let phase = -25; phase < 25; phase += .125) for (let card = 0; card < 11; card++) {
    assert.equal(relativePosition(card, phase, 11), relativePosition(card, phase + 11, 11));
    const before = carouselPose(relativePosition(card, phase - .001, 11), 164);
    const after = carouselPose(relativePosition(card, phase + .001, 11), 164);
    if (Math.abs(before.x - after.x) > 1) assert.equal(before.opacity + after.opacity, 0);
    else assert.ok(Math.abs(before.scale - after.scale) < .001);
  }
});
test("desktop cards retain scale and arc with proportional height and depth", () => {
  const size = 220 / 126;
  for (const relative of [-2, -1, 0, 1, 2]) {
    const mobile = carouselPose(relative, 164);
    const desktop = carouselPose(relative, 280, size);
    assert.equal(desktop.scale, mobile.scale);
    assert.equal(desktop.opacity, mobile.opacity);
    assert.equal(desktop.x, relative * 280);
    assert.equal(desktop.y, mobile.y * size);
    assert.equal(desktop.z, mobile.z * size);
  }
  assert.equal(carouselPose(3, 280, size).opacity, 0);
});
