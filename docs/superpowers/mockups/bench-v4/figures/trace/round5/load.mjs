// Loads the brain figure's ELEMENTS, SILHOUETTE, ANCHORS by evaluating the file with a fake window.
import fs from 'node:fs';
export const BRAIN = 'O:/Receptor Museum/atlas-app/docs/superpowers/mockups/bench-v4/figures/brain-grays.js';
export function loadBrain(file = BRAIN) {
  const src = fs.readFileSync(file, 'utf8');
  // expose the internals: append a getter before the closing IIFE
  const patched = src.replace(/\}\)\(\);\s*$/, 'window.__dump = { ELEMENTS, SILHOUETTE, ROUTES, ANCHORS, LABEL_SLOTS };\n})();');
  const win = {};
  new Function('window', patched)(win);
  return win.__dump;
}
export function bboxOf(d, fitcurve) {
  const subs = fitcurve.parsePath(d);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, L = 0;
  for (const s of subs) {
    const pts = fitcurve.flatten(s, 1);
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      if (i) L += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    }
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, len: L, subs: subs.length };
}
