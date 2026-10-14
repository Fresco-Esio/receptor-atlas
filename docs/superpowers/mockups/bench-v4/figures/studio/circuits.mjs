/* The circuit layer for the Gray 720 brain, in figure units (the editor's coordinates).
   Sources sit where the nuclei are; regions are where their fibres end. Routes follow the classic pathways in projection:
     lc-pfc     dorsal noradrenergic bundle: up the tegmentum, over the hypothalamus, under the genu, round into medial PFC
     sn-str     nigrostriatal: up and forward through the thalamic level (internal capsule, projected) to the caudate head
     vta-nac    mesolimbic: forward along the medial forebrain bundle under the hypothalamus to the accumbens
     tmn-hyp    histaminergic: from the posterior hypothalamus forward to the anterior hypothalamus (short)
     raphe-amy  serotonergic: forward from the pontine raphe, ventrally, into the medial temporal lobe
   Striatum, accumbens and amygdala lie off the midline: they are drawn projected (dashed ovals). */
import { fitPath } from '../../../tools/fitcurve.mjs';

export const SOURCES = { lc: [566, 484], sn: [541, 410], vta: [506, 430], raphe: [528, 507], tmn: [470, 393] };
export const TARGETS = { pfc: [206, 286], str: [345, 330], nac: [366, 386], hyp: [433, 379], amy: [372, 505] };

const ell = (cx, cy, rx, ry, rot = 0) => {
  const c = Math.cos(rot), s = Math.sin(rot), k = 0.5523;
  const P = (x, y) => [cx + x * c - y * s, cy + x * s + y * c].map(v => v.toFixed(2)).join(' ');
  return `M${P(rx, 0)} C${P(rx, ry * k)} ${P(rx * k, ry)} ${P(0, ry)} C${P(-rx * k, ry)} ${P(-rx, ry * k)} ${P(-rx, 0)} C${P(-rx, -ry * k)} ${P(-rx * k, -ry)} ${P(0, -ry)} C${P(rx * k, -ry)} ${P(rx, -ry * k)} ${P(rx, 0)}Z`;
};
const smooth = (pts, closed = false) => fitPath('M' + pts.map(p => p.join(' ')).join(' L') + (closed ? 'Z' : ''), { sigma: 2.5, error: 0.6, corner: 175, closed }).d;

/* the lit regions: hypothalamus and the prefrontal zone as tints, the three off-midline nuclei projected */
export const REGIONS = {
  /* hypothalamus: below the hypothalamic sulcus, from the lamina terminalis back to the mammillary body */
  hyp: { kind: 'tint', d: smooth([[424, 372], [438, 356], [458, 352], [480, 360], [500, 378], [497, 395], [480, 402], [466, 410], [452, 428], [436, 446], [424, 440], [420, 410], [421, 386]], true) },
  /* medial prefrontal: the frontal lobe in front of a line from the vertex-front down past the genu, clipped to the silhouette */
  pfc: { kind: 'zone', d: smooth([[300, 30], [292, 120], [270, 200], [246, 262], [238, 300], [244, 340], [268, 372], [290, 420], [300, 520], [-40, 520], [-40, 30]], true) },
  str: { kind: 'projected', d: ell(345, 330, 30, 17, -0.18) },
  nac: { kind: 'projected', d: ell(366, 386, 17, 11, -0.1) },
  amy: { kind: 'projected', d: ell(372, 505, 19, 13, 0.15) },
};

export const ROUTES = {
  'lc-pfc': smooth([SOURCES.lc, [570, 452], [566, 412], [552, 384], [522, 368], [485, 362], [450, 360], [412, 352], [385, 358], [352, 364], [318, 367], [288, 364], [262, 355], [243, 337], [229, 313], TARGETS.pfc]),
  'sn-str': smooth([SOURCES.sn, [530, 386], [508, 360], [478, 344], [440, 335], [400, 330], [370, 330], TARGETS.str]),
  'vta-nac': smooth([SOURCES.vta, [488, 430], [466, 428], [440, 418], [412, 404], [388, 392], TARGETS.nac]),
  'tmn-hyp': smooth([SOURCES.tmn, [458, 384], [446, 379], TARGETS.hyp]),
  'raphe-amy': smooth([SOURCES.raphe, [500, 512], [460, 514], [420, 512], [394, 508], TARGETS.amy]),
};
