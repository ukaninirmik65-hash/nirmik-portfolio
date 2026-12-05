export function normalizeTheme(value) {
  return ["dark", "light", "system"].includes(value) ? value : "dark";
}

export function resolveTheme(preference, systemDark) {
  const value = normalizeTheme(preference);
  return value === "system" ? (systemDark ? "dark" : "light") : value;
}
