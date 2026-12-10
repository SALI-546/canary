"use client";
/** Folds the side menu to icons and remembers it. The choice is applied before first paint, in app/layout.tsx. */
export function toggleSide() {
  const root = document.documentElement, mini = root.dataset.side !== "mini";
  if (mini) root.dataset.side = "mini"; else delete root.dataset.side;
  try { localStorage.setItem("canary.side", mini ? "mini" : ""); } catch { /* private mode */ }
}
