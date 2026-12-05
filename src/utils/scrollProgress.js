/** A deterministic scroll mapping: scrolling back restores the exact same pose. */
export function clampProgress(value) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function progressBetween(progress, start, end) {
  if (end <= start) return progress >= end ? 1 : 0;
  return clampProgress((clampProgress(progress) - start) / (end - start));
}

export function laptopPose(progress) {
  const opening = progressBetween(progress, 0.08, 0.72);
  // Smoothstep has no time-dependent state or overshoot at the hinge endpoints.
  const eased = opening * opening * (3 - 2 * opening);
  return {
    lidRotation: -110 + eased * 101,
    screenOpacity: progressBetween(progress, 0.24, 0.53),
    glowOpacity: progressBetween(progress, 0.3, 0.8) * 0.32,
  };
}
