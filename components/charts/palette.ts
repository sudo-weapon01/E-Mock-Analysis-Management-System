/** Shared chart palette — kept in JS so it can be used inside SVG attributes. */
export const C = {
  blue: "#2563eb",
  deepBlue: "#1e3a8a",
  cyan: "#06b6d4",
  emerald: "#059669",
  mint: "#10b981",
  lime: "#84cc16",
  gold: "#eab308",
  amber: "#f59e0b",
  orange: "#f97316",
  red: "#ef4444",
  crimson: "#be123c",
  violet: "#7c3aed",
  purple: "#8b5cf6",
  pink: "#ec4899",
  slate: "#94a3b8",
} as const;

export const CATEGORY_SERIES = [C.blue, C.emerald, C.amber, C.orange, C.violet, C.cyan, C.pink, C.lime, C.crimson];

export const gradeColours: Record<number, string> = {
  1: "#059669",
  2: "#10b981",
  3: "#22c55e",
  4: "#84cc16",
  5: "#eab308",
  6: "#f59e0b",
  7: "#f97316",
  8: "#ef4444",
  9: "#b91c1c",
};
