export const CAROUSEL_INTERVAL = 2600;
export const CAROUSEL_DURATION = 1150;
export const carouselEase = [0.22, 0.8, 0.22, 1];

export function relativePosition(index, phase, count) {
  return ((index - phase + count / 2) % count + count) % count - count / 2;
}

export function carouselPose(relative, spacing, size = 1) {
  const distance = Math.abs(relative);
  const mix = (a, b, t) => a + (b - a) * t;
  const scale = distance <= 1 ? mix(1.12, .82, distance) : mix(.82, .59, Math.min(distance - 1, 1));
  const y = distance <= 1 ? mix(-20, 12, distance) : mix(12, 43, Math.min(distance - 1, 1));
  const opacity = distance <= 1 ? mix(1, .9, distance) : distance <= 2 ? mix(.9, .58, distance - 1) : .58 * Math.max(0, 3 - distance);
  return { x: relative * Math.min(size > 1 ? 280 : 164, spacing), y: y * size, z: -85 * distance * size, scale, rotateY: -23 * relative, rotateZ: 3 * relative, opacity };
}
