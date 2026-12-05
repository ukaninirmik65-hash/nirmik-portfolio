import test from "node:test";
import assert from "node:assert/strict";
import { clampProgress, progressBetween, laptopPose } from "../src/utils/scrollProgress.js";

test("scroll progress is bounded and invalid input cannot create invalid transforms", () => {
  assert.equal(clampProgress(-1), 0);
  assert.equal(clampProgress(2), 1);
  for (const value of [NaN, Infinity, -Infinity, undefined]) assert.equal(clampProgress(value), 0);
  assert.equal(progressBetween(0.5, 0.5, 0.5), 1);
  assert.equal(progressBetween(0.25, 0.5, 0.5), 0);
});

test("lid aligns with base when closed and stops at its readable open angle", () => {
  assert.deepEqual(laptopPose(0), { lidRotation: -110, screenOpacity: 0, glowOpacity: 0 });
  assert.deepEqual(laptopPose(1), { lidRotation: -9, screenOpacity: 1, glowOpacity: 0.32 });
  assert.deepEqual(laptopPose(-5), laptopPose(0));
  assert.deepEqual(laptopPose(5), laptopPose(1));
});

test("opening is monotonic and scrolling backward restores every intermediate pose", () => {
  const samples = Array.from({ length: 101 }, (_, index) => index / 100);
  const forward = samples.map(laptopPose);
  for (let index = 1; index < forward.length; index++) {
    assert.ok(forward[index].lidRotation >= forward[index - 1].lidRotation);
    assert.ok(forward[index].screenOpacity >= forward[index - 1].screenOpacity);
    assert.ok(forward[index].glowOpacity >= forward[index - 1].glowOpacity);
  }
  const backward = [...samples].reverse().map(laptopPose).reverse();
  assert.deepEqual(backward, forward);
  assert.ok(laptopPose(0.4).lidRotation > -110 && laptopPose(0.4).lidRotation < -9);
  assert.ok(laptopPose(0.4).screenOpacity > 0 && laptopPose(0.4).screenOpacity < 1);
});
