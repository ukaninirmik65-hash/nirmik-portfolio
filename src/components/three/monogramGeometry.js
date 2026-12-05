import { BufferGeometry, Float32BufferAttribute, Path } from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";

// The original BrandLogo SVG centerline, including its reflected S control point.
export const NU_SYMBOL = "M12 48V16L32 36V16M32 36C32 43 36 48 42 48S52 43 52 36V16";
export const NU_SCALE = 0.065;

export function createMonogramGeometry(depth = 0.44) {
  const n = new Path().moveTo(12, 48).lineTo(12, 16).lineTo(32, 36).lineTo(32, 16);
  const u = new Path().moveTo(32, 36)
    .bezierCurveTo(32, 43, 36, 48, 42, 48)
    .bezierCurveTo(48, 48, 52, 43, 52, 36).lineTo(52, 16);
  const vertices = [];
  const key = (point) => `${point[0].toFixed(5)},${point[1].toFixed(5)}`;
  const triangle = (a, b, c, z) => vertices.push(...a, z, ...b, z, ...c, z);

  for (const path of [n, u]) {
    // Expand the actual 7px rounded SVG stroke. Extruding the expanded triangle
    // surface and its boundary preserves the open letterforms and rounded ends.
    const stroke = SVGLoader.pointsToStroke(path.getPoints(48),
      SVGLoader.getStrokeStyle(7, "#fff", "round", "round"), 16);
    const positions = stroke.getAttribute("position");
    const edges = new Map();
    for (let i = 0; i < positions.count; i += 3) {
      const points = [0, 1, 2].map((j) => [
        (positions.getX(i + j) - 32) * NU_SCALE,
        (32 - positions.getY(i + j)) * NU_SCALE,
      ]);
      let [a, b, c] = points;
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area) < 1e-10) continue;
      if (area < 0) [b, c] = [c, b];
      triangle(a, b, c, depth / 2);
      triangle(c, b, a, -depth / 2);
      for (const [start, end] of [[a, b], [b, c], [c, a]]) {
        const edgeKey = [key(start), key(end)].sort().join("|");
        const edge = edges.get(edgeKey);
        edges.set(edgeKey, { start, end, count: (edge?.count || 0) + 1 });
      }
    }
    for (const { start: a, end: b, count } of edges.values()) {
      if (count !== 1) continue;
      vertices.push(...a, depth / 2, ...a, -depth / 2, ...b, depth / 2,
        ...b, depth / 2, ...a, -depth / 2, ...b, -depth / 2);
    }
    stroke.dispose();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}
