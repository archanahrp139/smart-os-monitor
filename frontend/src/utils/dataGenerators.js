export function generateHistory(base, spread, count = 40) {
  return Array.from({ length: count }, () =>
    Math.min(100, Math.max(0, base + (Math.random() - 0.5) * spread * 2))
  );
}
