/* brainGrays, v2: a medial sagittal section of the human brain, frontal pole left (Gray's Anatomy, Fig. 720).

   Built by figures/trace/brain-v2/build-brain-grays.mjs (provenance; the file itself is plain data).
   Cortex and sulci: Gray's Fig. 727 (medial surface, public domain, H. V. Carter's plate), mirrored to frontal left and
   registered to Fig. 720 by an affine fitted from landmarks (frontal and occipital poles, vertex, temporal pole) and then
   refined by iterative closest point to the Fig. 720 cerebral silhouette (mean distance 3.0 plate px). Its heavy sulci are
   kept as tapered fills; its thin sulci are curve-fitted strokes. Its interior arcs were checked against Fig. 720 and sit
   8 to 25 plate px off the callosum and thalamus, so the interior is taken from Fig. 720 itself.
   Brainstem, cerebellum, interior: traced from Fig. 720 at plate px (600 x 526), then curve-fitted (calm, error about 0.5 px).
   Geometry is in plate pixels, so the figure and the plate share one coordinate system.

   Structures
   - section (fill), contour: the cerebral silhouette, one closed outline.
   - region sulcus: one-weight strokes (round 5: the heavy tapered bands are centrelines now, and sub-3 px ticks are gone).
   - region: callosum, septum, fornix (open), third ventricle, thalamus, hypothalamus, chiasm, mammillary body, prefrontal zone (fill only, clipped to the silhouette).
   - occluder: the brainstem (midbrain, pons, medulla as one silhouette) and the cerebellum. They carry no fill: the structures behind them are cut away by clip paths (fig-cut-brainstem, fig-cut-cerebellum), so the text set inside the brainstem sits on the wall, not on a fill. Inline: the pons edges inside the brainstem.
   - arbor: four branch centre-lines of the cerebellar white core (open); r-4v: the fourth ventricle.
   - projected (dashed): dorsal striatum (caudate head), nucleus accumbens, amygdala. They lie off the midline.
   - nucleus: source marks at lc, sn, vta, raphe, tmn.

   Colourless: every stroke and fill reads --fig-line, --fig-fine, --fig-fine-opacity, --fig-fill, --fig-ground.
   Every stroke has vector-effect non-scaling-stroke, round caps and joins, pathLength 1 and --draw-order.
   Ids and classes: "region" on every structure, "contour", "sulcus", "heavy", "occluder", "arbor", "open", "projected", "nucleus".
   Routes, anchors and label slots are data; the page draws routes and numerals. */
(function () {
  'use strict';
  window.BenchFigures = window.BenchFigures || {};

  /* the figure's drawn elements in draw order: [id, class, kind, order, clip, d]
     Round 6: the 14 sulcus arcs under 35 px that join no other stroke or the outline are removed (they read as scratches at 2x);
     the remaining sulci are refitted at sigma 2 (tools/fitcurve.mjs). The prefrontal zone ends on the frontal base (no lower spur). */
  const ELEMENTS = [
    ["r-section", "region section", "section", 0, 0, "M150.3 343 C138 348.6 125.9 351 112.4 349 C108.8 348.5 105.3 347.4 101.6 347.1 C85.3 345.5 82 348.2 64.4 341.4 C42.5 333 20.9 316.9 12.6 294.3 C10.1 287.4 9.2 280.2 8.1 272.9 C5.8 258.1 5.4 248 8.1 233.3 C8.6 230.6 8.1 228.2 7.9 225.6 C7 217.3 11.2 209.3 15.4 202.3 C19.4 195.8 24.2 189.8 28.5 183.4 C34.3 174.7 38.8 165.8 45.9 157.9 C54.5 148.4 64.8 141.2 74.2 132.7 C83.7 124 92.1 115.2 103.1 108.2 C123.8 94.9 165.1 79.5 189.2 73.8 C197 71.9 205 71.3 212.8 69.7 C217.4 68.8 221.8 67.2 226.3 66.1 C236.7 63.6 247.3 62.3 258 61.7 C281.1 60.4 303.8 62.8 326.8 65 C333.1 65.6 339.5 65.1 345.8 66 C350.4 66.7 354.7 68.8 359.3 69.3 C369.3 70.3 376.8 69.9 386.9 72.8 C393 74.5 399.1 76.6 404.4 80.1 C406.6 81.5 408.5 83.5 410.9 84.4 C416 86.3 423.3 86.1 429.4 88.2 C439.4 91.8 447.3 98.1 456.3 103.3 C462.5 106.9 469.2 108.4 475 112.7 C482.5 118.2 487.2 125.7 493.9 131.9 C497.8 135.6 502.3 138.3 505.9 142.3 C508.8 145.6 510.6 149.6 513.5 152.8 C517.1 156.8 521.4 160 524.9 164 C531.2 171 535.8 179.1 541.2 186.7 C543.9 190.5 547.2 193.8 550.1 197.5 C559 208.8 565.5 221.8 569.1 235.7 C574.3 255.9 573.6 277.8 572 298.3 C571 312.3 568.3 327.6 556.9 337.1 C534.2 356 502.6 352.9 475.3 351.7 C467.9 351.3 460.7 352 453.3 351.2 C444.8 350.3 436.3 346.9 427.7 347.1 C400.8 347.8 332.8 358.9 307.7 367.4 C285 375.2 262.4 383.4 239.4 390.3 C226 394.4 211.6 399.2 197.4 398.9 C176.6 398.5 142.9 393.3 143 365.9 C143 357.3 147.5 350.7 150.3 343Z"],
    ["r-cortex", "region contour", "contour", 1, 0, "M150.3 343 C138 348.6 125.9 351 112.4 349 C108.8 348.5 105.3 347.4 101.6 347.1 C85.3 345.5 82 348.2 64.4 341.4 C42.5 333 20.9 316.9 12.6 294.3 C10.1 287.4 9.2 280.2 8.1 272.9 C5.8 258.1 5.4 248 8.1 233.3 C8.6 230.6 8.1 228.2 7.9 225.6 C7 217.3 11.2 209.3 15.4 202.3 C19.4 195.8 24.2 189.8 28.5 183.4 C34.3 174.7 38.8 165.8 45.9 157.9 C54.5 148.4 64.8 141.2 74.2 132.7 C83.7 124 92.1 115.2 103.1 108.2 C123.8 94.9 165.1 79.5 189.2 73.8 C197 71.9 205 71.3 212.8 69.7 C217.4 68.8 221.8 67.2 226.3 66.1 C236.7 63.6 247.3 62.3 258 61.7 C281.1 60.4 303.8 62.8 326.8 65 C333.1 65.6 339.5 65.1 345.8 66 C350.4 66.7 354.7 68.8 359.3 69.3 C369.3 70.3 376.8 69.9 386.9 72.8 C393 74.5 399.1 76.6 404.4 80.1 C406.6 81.5 408.5 83.5 410.9 84.4 C416 86.3 423.3 86.1 429.4 88.2 C439.4 91.8 447.3 98.1 456.3 103.3 C462.5 106.9 469.2 108.4 475 112.7 C482.5 118.2 487.2 125.7 493.9 131.9 C497.8 135.6 502.3 138.3 505.9 142.3 C508.8 145.6 510.6 149.6 513.5 152.8 C517.1 156.8 521.4 160 524.9 164 C531.2 171 535.8 179.1 541.2 186.7 C543.9 190.5 547.2 193.8 550.1 197.5 C559 208.8 565.5 221.8 569.1 235.7 C574.3 255.9 573.6 277.8 572 298.3 C571 312.3 568.3 327.6 556.9 337.1 C534.2 356 502.6 352.9 475.3 351.7 C467.9 351.3 460.7 352 453.3 351.2 C444.8 350.3 436.3 346.9 427.7 347.1 C400.8 347.8 332.8 358.9 307.7 367.4 C285 375.2 262.4 383.4 239.4 390.3 C226 394.4 211.6 399.2 197.4 398.9 C176.6 398.5 142.9 393.3 143 365.9 C143 357.3 147.5 350.7 150.3 343Z"],
    ["r-pfc", "region zone", "zone", 2, 1, "M275 40 C270.75 48.49 265.41 57.05 262.32 66.04 C259.86 73.2 259.28 81.12 257.65 88.51 C253.37 107.9 243.73 128.69 230.59 143.7 C198.85 179.97 163.96 181.61 136.89 228.8 C132.18 237 127.35 245.97 125.79 255.41 C122.13 277.44 125.99 299.34 135.86 319.39 C140.35 328.5 147.94 336.57 151.51 346.03 C147.5 352 143.5 358 140.5 364.5 C128 380 60 405 -11.73 420 C-13.95 383.2 -12 333.47 -12 295.27 C-12 210.27 -12 125.27 -12 40.27 C19.36 38.38 51.3 40 82.73 40 C146.82 40 210.91 40 275 40Z"],
    ["f-path91", "region sulcus", "sulcus", 30, 0, "M72 273.7 C76.4 266.3 81 256.8 90.9 256.7 C93.6 256.7 96.3 257.2 98.9 256.5 C101.7 255.8 103.4 252.9 106 252.2 C109.4 251.2 112.9 256 116.5 254.2 C119.2 252.9 116.2 248 118.5 246.7 C119.9 245.9 122 247.4 123.4 247.4 C125.4 247.5 126.3 245.1 128.3 245.3 C129.5 245.4 130.5 246.2 131.6 246.5 C132.1 246.7 132.9 247 133.2 246.4 C134.6 243.5 130.9 235.5 130 232.6 C126.2 220.5 121 209 116.7 197 C115.5 193.9 112 187.4 113.3 184 C115.3 178.5 138.5 169.7 144.4 167.3 C156.7 162.2 171 151.7 181.7 148.4 C197.6 143.5 214.8 143.9 230.9 139.4 C241.4 136.5 248.6 131.4 252.3 120.8 C253.1 118.4 256 103.9 257 103.7 C259.8 103.2 264.3 110.1 265.6 111.9 C272 120.7 276.4 132.9 286.7 138.1 C293.9 141.8 302.4 140.7 310.1 142.5 C320.5 144.9 330.1 149.7 340.7 151.8 C344.2 152.5 355 155.9 357.9 154.9 C361.4 153.8 368.5 142.8 371.6 139.6 C375.3 135.8 380 133 383.5 129 C386.6 125.5 388.5 121.1 391.2 117.3 C398.1 107.6 406.1 99.8 410.2 88.3"],
    ["f-path119", "region sulcus", "sulcus", 34, 0, "M305.6 330.8 C317.7 325.7 366.6 314.3 378.7 315.6 C384.3 316.2 389.3 319.5 394.8 320.8 C401.3 322.4 408.1 321.7 414.7 322.7 C422.3 323.8 429.5 326.4 437.2 326.7 C449.2 327.3 461.3 326 472.9 323 C478 321.7 483.1 319.5 488.4 319.3 C495.9 319 502.3 323.7 509.5 324.7 C521.9 326.6 533.4 321.8 543.9 315.7"],
    ["f-path121", "region sulcus", "sulcus", 35, 0, "M353.4 291.9 C363.3 289 373.1 290.9 383.1 289.2 C391.7 287.7 399.2 282.8 407.5 280.4 C413.6 278.6 420.1 279 426.1 276.9 C428.9 275.9 431.6 274.5 434.1 272.9 C448.4 263.3 457 234.6 473.2 218 C477 214 493.5 210.6 499.8 207.4 C527.4 225.6 522 238.4 536.7 250.7 C536.9 245.7 536.4 240.7 536.3 235.7 C546.9 257.2 556.2 279.4 565.4 301.5"],
    ["r-cc", "region", "region", 40, 0, "M394.6 275 C390.4 275.3 383.7 277.1 379.8 275.4 C374.5 273.1 349.1 247.7 340.6 241.5 C321.4 227.8 282.7 215.7 259.3 218.1 C238.7 220.1 219.4 224.2 199.6 229.8 C195.2 231.1 190.3 231.9 186.2 233.8 C180 236.5 179 244.5 162.9 249.9 C155.5 252.3 137.6 260.7 133.6 250.3 C133.1 248.9 132.3 247.4 132.4 245.9 C132.7 243.2 134.8 240.3 136 238 C137.3 235.4 138.4 232.3 140.3 230.1 C151.7 215.9 178.8 207.5 195.5 201.1 C209.2 195.9 223.2 191.5 237.3 187.3 C243.1 185.6 250.4 181.9 256.5 182.3 C291.5 184.1 328.3 216.1 354 237.5 C368.1 249.2 382.9 260.8 394.6 275Z"],
    ["r-septum", "region", "region", 41, 0, "M177.5 242.5 C179.8 239.9 182.1 236.4 184.9 234.4 C188.3 232 202 229.1 206.8 227.8 C226.3 222.2 241.3 218.3 261.8 220 C262 223.5 262.9 228.3 261.7 231.7 C260.6 235.3 254.1 240.9 251.3 243.7 C249.3 245.7 247.3 248.3 244.9 249.9 C231.1 258.9 196 260.1 182.5 250 C180.3 248.4 178.9 244.9 177.5 242.5Z"],
    ["e-fornix", "region", "open", 42, 0, "M170 252.5 C179 253.9 226.1 259 229.9 262 C234.7 265.7 236.1 271.9 237.5 277.5"],
    ["r-3v", "region", "region", 43, 0, "M250 236 C251.9 235.4 253.8 234.7 255.7 234.1 C257.6 235.7 260.9 237.8 261.8 240.3 C262.5 242.2 262.4 263.7 261.8 266.2 C261.1 269.5 259.2 272.8 257.7 275.8 C256 274.7 253.1 273.5 252.2 271.7 C249.6 266.8 250 242.6 250 236Z"],
    ["r-thal", "region", "region", 44, 0, "M262 232 C275 229.4 279 227.3 292.4 230.3 C294.9 230.9 297.7 231.2 300 232.3 C302.7 233.7 308.6 237.6 309.5 240.5 C310.5 243.5 308.9 259.2 307.5 262.1 C305.6 266.3 300.3 272 296.7 275 C293.9 277.2 288.6 276.8 285.2 277.2 C279.6 277.8 269.9 276.7 266.3 271.4 C260.8 263.7 262 241.5 262 232Z"],
    ["r-hyp", "region", "region", 45, 0, "M240 262 C243.3 262 248.8 260.9 251.8 262.4 C254.1 263.6 260.6 273.3 261.7 275.9 C262.6 278.2 264.4 290.4 263.2 292.3 C262.4 293.6 260.8 294.6 259.6 295.5 C252.7 301 250.6 300 242.1 300 C240.2 296.3 237.6 292.5 236.4 288.5 C235.3 284.9 235.4 275.3 236.3 271.6 C237.1 268.3 238.8 265.1 240 262Z"],
    ["r-mb", "region", "region", 47, 0, "M252 303 C251.5 303.9 251.6 304.8 250.9 305.7 C248.1 309.3 240.4 308.4 240.2 303.2 C239.9 297.9 247.6 296.7 250.6 300 C251.5 301 251.4 302 252 303Z"],
    ["o-brainstem", "region occluder", "occluder", 48, 0, "M261.81 299.95 C263.34 294.38 263.86 288.87 267.83 284.34 C280.5 269.89 312.17 267.12 324.6 283.27 C334.12 295.63 330.69 312.4 332.71 326.8 C333.83 334.73 336.29 342.4 337.79 350.25 C341.84 371.47 343.85 393.28 343.48 414.89 C343.2 430.82 338.81 448.25 322.41 454.51 C310.24 459.16 287.68 462.36 280.61 447.95 C276.46 439.48 278.41 429.29 273.78 420.98 C267.71 410.09 252.68 409.06 246.79 398.03 C239.71 384.78 240.56 344.95 246.09 331.03 C250.43 320.09 258.62 311.53 261.81 299.95Z"],
    ["l-pons-top", "region inline", "inline", 49, 0, "M252 322 C264.9 316.8 277.2 313.5 290.1 321.3 C295.1 324.3 299.4 329.1 303.8 332.9 C313.3 328.7 322 323.4 330.9 318.1"],
    ["l-pons-right", "region inline", "inline", 50, 0, "M304 333 C305.7 339.7 305.5 346.9 305.7 353.8 C306.3 366 308.4 386.2 303.9 397.5 C302.7 400.5 298.8 404.5 296.2 406.5 C290.4 410.8 275.2 412.4 268 413"],
    ["o-cerebellum", "region occluder", "occluder", 51, 0, "M362.2 365.7 C356.8 359.4 341.7 344.9 339.7 337.9 C336.6 327.6 337.6 313.3 344.2 304.4 C346.5 301.3 350.2 299.2 353.1 296.8 C355.6 294.7 357.6 292 360.3 290.2 C367.7 285.6 379 284.5 387.4 285.4 C391.9 285.8 396.9 286.1 401.2 287.6 C425.4 296.1 449.3 321.2 464.2 341.6 C468.7 347.7 470.7 355.6 475.4 361.5 C480.9 368.2 489.7 368.1 495.6 373.5 C505.1 382.3 507.2 406.1 502.8 417.8 C498.1 430.6 483.8 435.8 473.2 442.9 C457.3 453.5 439.6 460.6 420.8 464.3 C417.1 465.1 412.8 463.9 409.4 464.9 C406.9 465.7 404.8 467.4 402.4 468.2 C379.2 475.7 355.6 476.8 341.9 453.1 C339 448.1 337.5 441.8 336.4 436.1 C334 423.2 335.6 377.1 345.3 368.1 C350 363.8 356.6 364.6 362.2 365.7Z"],
    ["r-4v", "region", "region", 52, 0, "M335 380.3 C335.7 386.9 336.8 393.6 337 400.2 C337.1 408.2 336.8 422.5 335.9 430.2 C335.3 436.2 334 442.1 333 448 C331.4 433.8 329.3 412.2 330.1 398.2 C330.3 394.9 330.1 386.7 331.2 384.1 C331.9 382.5 333.8 381.4 335 380.3Z"],
    ["f-arbor_a", "region arbor", "arbor", 53, 0, "M362.5 365.5 C371.7 366.4 381.2 366.6 390.3 368.6 C398.5 370.5 406 374.2 414.4 375.1 C432.9 377 451.5 374.8 470 373.8"],
    ["f-arbor_b", "region arbor", "arbor", 54, 0, "M390 368.5 C389 356.4 390.9 346.4 386 335"],
    ["f-arbor_c", "region arbor", "arbor", 55, 0, "M412.5 375 C411 383.9 409 391.8 405 400"],
    ["r-str", "region projected", "projected", 57, 0, "M179.8 255 C179.1 256.7 179.1 258 177.6 259.3 C170.9 265.9 151.8 268.8 143.5 264.4 C141.7 263.5 141.4 262.3 140.2 260.9 C141 259.2 141 258 142.4 256.6 C149.3 250.1 168.3 247.1 176.6 251.6 C178.3 252.5 178.7 253.7 179.8 255Z"],
    ["r-nac", "region projected", "projected", 58, 0, "M198 276 C197.5 276.9 197.5 277.8 196.8 278.7 C193.2 283 184.4 283 180.2 279.6 C179 278.7 178.9 277.6 178.1 276.4 C178.5 275.4 178.3 274.6 179 273.7 C182.4 268.8 192.2 268.9 196.2 272.8 C197.3 273.8 197.4 274.8 198 276Z"],
    ["r-amy", "region projected", "projected", 59, 0, "M203.6 356.3 C201.7 366.8 177.6 361.8 180.5 351.3 C183.1 341.5 205.5 346.2 203.6 356.3Z"],
    ["r-lc", "region nucleus", "nucleus", 60, 0, "M292.8 352 C292.8 350.23 294.23 348.8 296 348.8 C297.77 348.8 299.2 350.23 299.2 352 C299.2 353.77 297.77 355.2 296 355.2 C294.23 355.2 292.8 353.77 292.8 352 Z"],
    ["r-sn", "region nucleus", "nucleus", 61, 0, "M314.8 292 C314.8 290.23 316.23 288.8 318 288.8 C319.77 288.8 321.2 290.23 321.2 292 C321.2 293.77 319.77 295.2 318 295.2 C316.23 295.2 314.8 293.77 314.8 292 Z"],
    ["r-vta", "region nucleus", "nucleus", 62, 0, "M288.8 312 C288.8 310.23 290.23 308.8 292 308.8 C293.77 308.8 295.2 310.23 295.2 312 C295.2 313.77 293.77 315.2 292 315.2 C290.23 315.2 288.8 313.77 288.8 312 Z"],
    ["r-raphe", "region nucleus", "nucleus", 63, 0, "M298.8 446 C298.8 444.23 300.23 442.8 302 442.8 C303.77 442.8 305.2 444.23 305.2 446 C305.2 447.77 303.77 449.2 302 449.2 C300.23 449.2 298.8 447.77 298.8 446 Z"],
    ["r-tmn", "region nucleus", "nucleus", 64, 0, "M246.8 294 C246.8 292.23 248.23 290.8 250 290.8 C251.77 290.8 253.2 292.23 253.2 294 C253.2 295.77 251.77 297.2 250 297.2 C248.23 297.2 246.8 295.77 246.8 294 Z"]
  ];
  const SILHOUETTE = "M150.3 343 C138 348.6 125.9 351 112.4 349 C108.8 348.5 105.3 347.4 101.6 347.1 C85.3 345.5 82 348.2 64.4 341.4 C42.5 333 20.9 316.9 12.6 294.3 C10.1 287.4 9.2 280.2 8.1 272.9 C5.8 258.1 5.4 248 8.1 233.3 C8.6 230.6 8.1 228.2 7.9 225.6 C7 217.3 11.2 209.3 15.4 202.3 C19.4 195.8 24.2 189.8 28.5 183.4 C34.3 174.7 38.8 165.8 45.9 157.9 C54.5 148.4 64.8 141.2 74.2 132.7 C83.7 124 92.1 115.2 103.1 108.2 C123.8 94.9 165.1 79.5 189.2 73.8 C197 71.9 205 71.3 212.8 69.7 C217.4 68.8 221.8 67.2 226.3 66.1 C236.7 63.6 247.3 62.3 258 61.7 C281.1 60.4 303.8 62.8 326.8 65 C333.1 65.6 339.5 65.1 345.8 66 C350.4 66.7 354.7 68.8 359.3 69.3 C369.3 70.3 376.8 69.9 386.9 72.8 C393 74.5 399.1 76.6 404.4 80.1 C406.6 81.5 408.5 83.5 410.9 84.4 C416 86.3 423.3 86.1 429.4 88.2 C439.4 91.8 447.3 98.1 456.3 103.3 C462.5 106.9 469.2 108.4 475 112.7 C482.5 118.2 487.2 125.7 493.9 131.9 C497.8 135.6 502.3 138.3 505.9 142.3 C508.8 145.6 510.6 149.6 513.5 152.8 C517.1 156.8 521.4 160 524.9 164 C531.2 171 535.8 179.1 541.2 186.7 C543.9 190.5 547.2 193.8 550.1 197.5 C559 208.8 565.5 221.8 569.1 235.7 C574.3 255.9 573.6 277.8 572 298.3 C571 312.3 568.3 327.6 556.9 337.1 C534.2 356 502.6 352.9 475.3 351.7 C467.9 351.3 460.7 352 453.3 351.2 C444.8 350.3 436.3 346.9 427.7 347.1 C400.8 347.8 332.8 358.9 307.7 367.4 C285 375.2 262.4 383.4 239.4 390.3 C226 394.4 211.6 399.2 197.4 398.9 C176.6 398.5 142.9 393.3 143 365.9 C143 357.3 147.5 350.7 150.3 343Z";

  const ROUTES = {"lc-pfc":"M296 352 C287.3 340.7 278 329.6 269.9 317.8 C258.6 301.4 248.2 284.1 238.7 266.6 C234.7 259.4 226.3 241.4 221.7 236 C216.6 229.9 206.1 222.6 199.7 217.2 C196 214.1 187.6 205.6 183.5 204.2 C177.8 202.3 168.7 202.8 162.6 202.4 C154.6 201.7 138.9 199.4 131.7 200.2 C122.7 201.4 105.7 207.3 96.1 210","sn-str":"M318 292 C313.6 287.6 302.7 275 298.1 272.5 C293.9 270.2 267.3 267.6 260.7 266.7 C245.8 264.5 230.8 263.6 215.9 262.2 C204.6 261.1 193.4 258.8 182.1 258.1 C174.9 257.6 167.4 258 160.1 258","vta-nac":"M292 312 C281.9 308 271.7 302.9 261.3 299.9 C250.4 296.8 239.1 295.4 228.3 292 C216.4 288.3 200.5 280.7 188 276","raphe-amy":"M302 446 C298.7 428 295.6 409.9 291.9 392 C279.2 388 266.3 384.5 253.8 379.9 C232.9 372.2 212.5 362.8 192 354","tmn-hyp":"M250 294 C251.3 291.3 252.7 288.6 254 286 C252 283.3 250 280.7 248 278"};
  const ANCHORS = {"pfc":[96,210],"str":[160,258],"nac":[188,276],"hyp":[248,278],"amy":[192,354],"lc":[296,352],"sn":[318,292],"vta":[292,312],"raphe":[302,446],"tmn":[250,294]};

  const STYLE = {
    contour: 'fill:none;stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
    section: 'fill:var(--fig-fill,none);stroke:none',
    region: 'fill:var(--fig-fill,none);stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
    sulcus: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
    open: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
    occluder: 'fill:none;stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
    arbor: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
    projected: 'fill:var(--fig-fill,none);stroke:var(--fig-fine,currentColor);stroke-opacity:.6;stroke-dasharray:3 3;stroke-width:var(--fig-w-fine,1px)',
    nucleus: 'fill:none;stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
    zone: 'fill:var(--fig-fill,none);stroke:none',
    inline: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
  };

  /* The occluders (the brainstem and the cerebellum) carry no fill. What lies behind them is cut away by clip paths instead:
     everything drawn before the brainstem (draw order 0 to 47) is clipped to the outside of both silhouettes, and the two
     inline pons edges (49, 50) to the outside of the cerebellum. The picture is the same as a ground-coloured fill, and no
     text set inside the brainstem sits on a fill (bench-meta.js, bench.js: source labels). */
  function markup() {
    const parts = [];
    const occ = id => ELEMENTS.filter(e => e[0] === id)[0][5];
    const BIG = 'M-1000 -1000 H1000 V1000 H-1000 Z';
    const cls = (s2, clipId) => clipId ? '<g clip-path="url(#' + clipId + ')">' : '';
    parts.push('<g class="fig-brain" fill="none" stroke-linecap="round" stroke-linejoin="round">');
    parts.push('<defs>'
      + '<clipPath id="fig-brain-clip"><path d="' + SILHOUETTE + '"/></clipPath>'
      + '<clipPath id="fig-cut-brainstem"><path clip-rule="evenodd" d="' + BIG + ' ' + occ('o-brainstem') + '"/></clipPath>'
      + '<clipPath id="fig-cut-cerebellum"><path clip-rule="evenodd" d="' + BIG + ' ' + occ('o-cerebellum') + '"/></clipPath>'
      + '</defs>');
    const pathTag = (id, cl, kind, order, clip, d) => {
      const extra = clip ? ' clip-path="url(#fig-brain-clip)"' : '';
      return '<path class="' + cl + '" id="' + id + '" pathLength="1" vector-effect="non-scaling-stroke" style="--draw-order:' + order + ';' + STYLE[kind] + '" d="' + d + '"' + extra + '/>';
    };
    for (const [id, cl, kind, order, clip, d] of ELEMENTS) {
      if (order === 0) parts.push(cls('', 'fig-cut-cerebellum'), cls('', 'fig-cut-brainstem'));
      if (order === 48) parts.push('</g>');
      parts.push(pathTag(id, cl, kind, order, clip, d));
      if (order === 48) parts.push('</g>');
      if (order === 49) parts.push(cls('', 'fig-cut-cerebellum'));
      if (order === 50) parts.push('</g>');
      if (order === 51) { /* the cerebellum outline is drawn above what is behind it */ }
    }
    parts.push('</g>');
    return parts.join('\n');
  }

  window.BenchFigures.brainGrays = {
    viewBox: [2, 54, 590, 430],
    markup: markup(),
    anchors: ANCHORS,
    routes: ROUTES,
    credit: "After Gray's Anatomy (1918), Figs. 720 and 727, H. V. Carter. Public domain.",
    notes: 'Median sagittal section, frontal pole left. Cortex and sulci from Fig. 727 (mirrored, registered to Fig. 720); '
      + 'brainstem, cerebellum and interior traced from Fig. 720 at plate px (600 x 526). '
      + 'Projected (dashed): dorsal striatum (caudate head), nucleus accumbens, amygdala. '
      + 'Colour by CSS variables --fig-line, --fig-fine, --fig-fine-opacity, --fig-fill, --fig-ground (default currentColor). '
      + 'Every stroke has pathLength 1 and --draw-order. Projected elements carry class "projected".',
  };
})();
