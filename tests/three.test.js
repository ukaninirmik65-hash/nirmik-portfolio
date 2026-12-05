import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { createMonogramGeometry, NU_SCALE, NU_SYMBOL } from "../src/components/three/monogramGeometry.js";

test("extruded logo retains the original monogram path, rounded stroke bounds and depth", () => {
  const brand = readFileSync(new URL("../src/components/BrandLogo.jsx", import.meta.url), "utf8");
  assert.ok(brand.includes(`const symbol = "${NU_SYMBOL}"`));
  const geometry = createMonogramGeometry();
  const { min, max } = geometry.boundingBox;
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} should be ${expected}`);
  close(min.x, (8.5 - 32) * NU_SCALE);
  close(max.x, (55.5 - 32) * NU_SCALE);
  close(min.y, (32 - 51.5) * NU_SCALE);
  close(max.y, (32 - 12.5) * NU_SCALE);
  close(max.z - min.z, 0.44);
  assert.ok(Array.from(geometry.getAttribute("normal").array).every(Number.isFinite));
  geometry.dispose();
});

test("extrusion preserves N and U negative spaces while giving strokes solid front and back faces", () => {
  const geometry = createMonogramGeometry();
  const material = new MeshBasicMaterial();
  const mesh = new Mesh(geometry, material);
  const hit = (x, y, back = false) => new Raycaster(
    new Vector3((x - 32) * NU_SCALE, (32 - y) * NU_SCALE, back ? -3 : 3),
    new Vector3(0, 0, back ? 1 : -1),
  ).intersectObject(mesh).length > 0;
  for (const back of [false, true]) {
    assert.equal(hit(12, 30, back), true, "N upright");
    assert.equal(hit(22, 26, back), true, "N diagonal");
    assert.equal(hit(42, 48, back), true, "U curve");
    assert.equal(hit(52, 24, back), true, "U upright");
    assert.equal(hit(22, 42, back), false, "N open space");
    assert.equal(hit(42, 26, back), false, "U open space");
  }
  geometry.dispose();
  material.dispose();
});
