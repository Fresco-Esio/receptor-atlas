/* brainGrays: a medial sagittal section of the human brain, frontal pole LEFT.
   Final-pass fixes: the hypothalamus anchor moved from (240,296) to (244,284), inside the hypothalamic outline and clear of
   the TMN source at (250,300) (the two nodes overlapped). The tmn-hyp route is withdrawn (it read as a stub on the figure):
   the TMN source is a node only, until its anatomy is confirmed.
   Round 2: contour traced from Gray 720 (pixels, smoothed); pons and medulla traced from a gridded zoom of Gray 720; seven
   cortical sulci traced from the plate's dark lines; projected structures drawn as solid brass at 28 percent.
   Redrawn from Gray's Anatomy (1918), Fig. 720, H. V. Carter. Public domain.
   Geometry is in plate pixels (the plate is 600 x 526), so the figure and the plate share one coordinate system.

   Structures
   - contour (1.6): the outer silhouette of cerebrum, cerebellum and brainstem, one closed outline.
   - fine (0.9 at 72 percent): callosum, septum, third ventricle, thalamus, hypothalamus, chiasm, mammillary body,
     pons, midbrain, medulla, fourth ventricle, cerebellar arbor (a few centre-lines), restrained sulci.
   - projected (fine, dashed): dorsal striatum (caudate head), nucleus accumbens, amygdala. They lie off the
     midline, so they are drawn as outlines seen through the section.
   - nuclei: small marks at the source positions (lc, sn, vta, raphe, tmn).

   Colourless. The page supplies --fig-line, --fig-fine, --fig-fine-opacity and --fig-fill (default currentColor).
   Every stroke has vector-effect non-scaling-stroke, round caps and joins, pathLength 1 and --draw-order.
   Ids and classes: "region" on every structure, "contour", "fine", "projected", "nucleus", "sulcus", "arbor".
   Routes, anchors and label slots are data; the page draws routes and numerals. */
(function () {
  'use strict';
  window.BenchFigures = window.BenchFigures || {};

  const D = {
    "sil": [
      [273.7, 60.9],
      [280.5, 60.5],
      [289.4, 60.8],
      [306.7, 66.3],
      [309, 66],
      [315.5, 63.7],
      [326.6, 61.7],
      [351.6, 63.8],
      [370, 67.7],
      [388, 74.9],
      [398.5, 76.1],
      [410.9, 79.6],
      [418.2, 83.8],
      [424.9, 86.9],
      [430.9, 89],
      [437.2, 90],
      [441.1, 92.7],
      [451.9, 97.9],
      [464.9, 108],
      [470.7, 109.3],
      [474, 110.9],
      [492.4, 125.9],
      [507.6, 142.6],
      [514.2, 151.8],
      [528, 175.1],
      [534.3, 184.5],
      [551.8, 214.2],
      [558.4, 223.5],
      [563.5, 232.4],
      [566.8, 242],
      [569.2, 251.9],
      [575.8, 263.7],
      [579.6, 274.1],
      [581.8, 289.6],
      [587.2, 304.1],
      [589.3, 319.3],
      [589.4, 326.2],
      [587.4, 342.4],
      [584.6, 354.2],
      [579.5, 368.1],
      [576.3, 374.7],
      [569, 385.7],
      [558.9, 396.8],
      [554.1, 399.6],
      [549.4, 400.4],
      [539.5, 400.3],
      [531.6, 398.2],
      [520.9, 400.3],
      [510.3, 399.8],
      [508.7, 402.1],
      [506.7, 411.1],
      [504.5, 418.2],
      [502.3, 422.3],
      [498.9, 426.8],
      [487.7, 437.3],
      [478.7, 444.2],
      [461.8, 454.4],
      [446.9, 461.9],
      [437.4, 465.5],
      [413.9, 469],
      [411.3, 468.8],
      [407.3, 466.5],
      [405.5, 466.3],
      [403.4, 467.3],
      [395.6, 473.6],
      [389, 476.9],
      [382.6, 478.4],
      [372.8, 478.1],
      [362.9, 475.3],
      [355.7, 471.1],
      [347.6, 465],
      [342.5, 459],
      [337, 454.8],
      [333.8, 453.2],
      [332.6, 458.5],
      [328, 465],
      [322.5, 471.2],
      [317.5, 476.6],
      [311.5, 479],
      [305, 478.8],
      [300, 476.2],
      [296.6, 471],
      [295.6, 465],
      [293.2, 459],
      [290, 454.8],
      [285.5, 447],
      [281, 437],
      [277, 426],
      [273, 419],
      [271.1, 416.5],
      [270.1, 414.2],
      [268.1, 412.6],
      [260.8, 408.7],
      [254.7, 404.1],
      [247.9, 397.1],
      [245.6, 392.3],
      [244.1, 390.8],
      [241.9, 390.7],
      [236, 392.7],
      [232.3, 393.4],
      [223.3, 393.5],
      [218.5, 393],
      [202.8, 387.4],
      [195.2, 382],
      [185.5, 380.6],
      [174.3, 376.5],
      [170.2, 374.3],
      [163.9, 369.3],
      [161.2, 364.3],
      [158.4, 358.7],
      [155.2, 354.9],
      [150.5, 353.4],
      [128.2, 354.5],
      [112.7, 353.3],
      [93.2, 349.7],
      [67.7, 346.1],
      [61.4, 344.4],
      [50.6, 339.1],
      [46.6, 336.5],
      [29.9, 318.1],
      [20.7, 309.5],
      [18, 305.6],
      [16, 301.4],
      [10.9, 282.5],
      [8, 274.7],
      [7.6, 268],
      [9.1, 258.8],
      [5.2, 249.1],
      [4.6, 245.4],
      [4.7, 240.5],
      [8.4, 223.1],
      [8.9, 211.1],
      [11.4, 203.1],
      [19.2, 191.3],
      [28.2, 183.2],
      [33.8, 169.5],
      [36.5, 164.6],
      [39.4, 161],
      [45.7, 156],
      [52.6, 153.4],
      [55.6, 151.5],
      [64.9, 139.3],
      [73.7, 129.5],
      [81.8, 122.7],
      [89.1, 118.6],
      [98.4, 114.5],
      [111, 111.1],
      [121.5, 101.7],
      [129.2, 96.2],
      [140.7, 89.9],
      [152.4, 84.4],
      [157.5, 82.4],
      [163, 81.2],
      [180.5, 79.8],
      [194.5, 72.6],
      [204.1, 69.1],
      [213.2, 67],
      [225.3, 64.9],
      [235.8, 63.7],
      [260.7, 63.3]
    ],
    "CALLOSUM": [
      [134, 242],
      [137, 234],
      [143, 226],
      [153, 219],
      [165, 213],
      [178, 206],
      [190, 201],
      [203, 196],
      [216, 192],
      [228, 188],
      [245, 184],
      [252, 182],
      [266, 184],
      [280, 190],
      [296, 196],
      [310, 200],
      [323, 203],
      [336, 207],
      [345, 212],
      [360, 220],
      [373, 230],
      [385, 242],
      [393, 253],
      [396, 263],
      [394, 270],
      [388, 275],
      [377, 278],
      [365, 271],
      [352, 262],
      [340, 252],
      [322, 242],
      [307, 235],
      [290, 229],
      [272, 219],
      [260, 215],
      [245, 214],
      [228, 217],
      [212, 220],
      [196, 225],
      [178, 234],
      [162, 244],
      [148, 249],
      [136, 247]
    ],
    "SEPTUM": [
      [178, 238],
      [196, 227],
      [212, 220],
      [228, 217],
      [245, 214],
      [258, 217],
      [263, 223],
      [250, 240],
      [238, 250],
      [222, 254],
      [200, 252],
      [184, 248]
    ],
    "THIRD_V": [
      [256, 236],
      [270, 232],
      [290, 232],
      [306, 236],
      [320, 242],
      [332, 252],
      [330, 262],
      [318, 270],
      [300, 274],
      [280, 275],
      [266, 274],
      [260, 262],
      [256, 248]
    ],
    "THALAMUS": [
      [250, 246],
      [256, 234],
      [272, 229],
      [300, 230],
      [322, 238],
      [338, 252],
      [340, 266],
      [330, 276],
      [312, 281],
      [290, 282],
      [272, 280],
      [258, 272],
      [251, 262]
    ],
    "HYP": [
      [236, 262],
      [251, 262],
      [258, 272],
      [272, 280],
      [284, 290],
      [272, 296],
      [264, 308],
      [248, 316],
      [230, 320],
      [218, 324],
      [222, 306],
      [232, 290],
      [237, 276]
    ],
    "PONS": [
      [254, 318],
      [272, 316],
      [288, 320],
      [299, 331],
      [303, 350],
      [302, 374],
      [297, 396],
      [285, 408],
      [268, 411],
      [252, 402],
      [243, 386],
      [240, 362],
      [242, 338],
      [246, 324]
    ],
    "MIDBRAIN": [
      [290, 276],
      [312, 272],
      [330, 276],
      [336, 290],
      [334, 306],
      [322, 318],
      [303, 322],
      [291, 317],
      [283, 306],
      [281, 292],
      [284, 282]
    ],
    "MEDULLA": [
      [274, 411],
      [288, 412.5],
      [302, 412.5],
      [316, 412],
      [327, 413],
      [333, 424],
      [334, 440],
      [333, 451],
      [329, 459],
      [322, 469],
      [313, 477],
      [304, 477.5],
      [297, 470],
      [293, 460],
      [289, 452],
      [283, 442],
      [278, 428],
      [273, 417]
    ],
    "BRAINSTEM_BACK": [
      [330, 300],
      [331, 330],
      [331, 360],
      [331, 390],
      [331, 420],
      [332, 448]
    ],
    "FOURTH_V": [
      [330, 300],
      [335, 298],
      [338, 340],
      [337, 380],
      [334, 398],
      [330, 380],
      [329, 340]
    ],
    "TECTUM": [
      [331, 270],
      [338, 267],
      [349, 272],
      [359, 282],
      [361, 288],
      [354, 293],
      [346, 292],
      [340, 287],
      [335, 282]
    ],
    "TENTORIUM": [
      [338, 302],
      [346, 296],
      [356, 290],
      [366, 286],
      [379, 283],
      [389, 284],
      [403, 287],
      [416, 292],
      [426, 296],
      [438, 304],
      [456, 318],
      [474, 338],
      [490, 358],
      [500, 380]
    ],
    "CHIASM": {
      "cx": 226,
      "cy": 326,
      "rx": 13,
      "ry": 6.5,
      "rot": -0.45
    },
    "MB": {
      "cx": 271,
      "cy": 303,
      "rx": 12,
      "ry": 9,
      "rot": 0
    },
    "MASSA": {
      "cx": 285,
      "cy": 255.5,
      "rx": 9,
      "ry": 6.5,
      "rot": 0
    },
    "FOLIA": [
    [
      [351.3, 303.3],
      [368.2, 294.8],
      [384.9, 292.6],
      [403.1, 296.7],
      [421.8, 304],
      [437.8, 315.2],
      [452.7, 327.7],
      [466.7, 343.3],
      [479.7, 359.5],
      [488.4, 376.1]
    ],
    [
      [364.8, 308],
      [377.3, 303.9],
      [386.9, 304],
      [401.8, 308],
      [416.7, 313.7],
      [429.2, 322.5],
      [442.4, 332.7],
      [453.6, 345.3],
      [464.8, 358.6],
      [473.2, 369.3]
    ],
    [
      [375.4, 316.7],
      [379.2, 315.2],
      [391.2, 317.2],
      [401.4, 320.7],
      [410.1, 323.9],
      [420.7, 331.1],
      [433.2, 340.8],
      [440.1, 348.1],
      [449.8, 359],
      [459.2, 370.8]
    ],
    [
      [381.4, 327],
      [382.3, 327.6],
      [389.9, 329],
      [399.5, 332.8],
      [404.1, 334.3],
      [412.1, 339.6],
      [420.3, 346],
      [424.9, 349.2],
      [432.7, 357.9],
      [440.4, 366.4]
    ],
    [
      [383.7, 341.2],
      [385.8, 341.4],
      [391.1, 343.5],
      [398.2, 346.3],
      [397.4, 345.4],
      [402.3, 348.7],
      [405.7, 351.1],
      [412.3, 356.2],
      [418.9, 361.4],
      [417.5, 360.4]
    ]
    ],
    "SULCI": [
      [
        [527.5, 320.5],
        [527.5, 316.5],
        [529.5, 310.5],
        [531.5, 308.5],
        [531.5, 304.5],
        [537.5, 298.5],
        [537.5, 296.5],
        [542.5, 291.5],
        [548.5, 288.5],
        [550.5, 285.5],
        [554.5, 285.5],
        [557.5, 282.5],
        [560.5, 282.5],
        [562.5, 280.5],
        [566.5, 280.5],
        [569.5, 277.5],
        [572.5, 280.5],
        [572.5, 290.5],
        [575.5, 304.5],
        [574.5, 309.5],
        [575.5, 311.5],
        [575.5, 322.5],
        [577.5, 330.5],
        [576.5, 334.5],
        [578.5, 337.5],
        [578.5, 345.5],
        [571.5, 352.5],
        [570.5, 356.5],
        [571.5, 361.5],
        [569.5, 368.5],
        [562.5, 373.5],
        [561.5, 378.5],
        [558.5, 381.5],
        [555.5, 382.5],
        [552.5, 386.5],
        [544.5, 388.5],
        [541.5, 385.5],
        [537.5, 385.5],
        [534.5, 382.5],
        [527.5, 387.5],
        [524.5, 387.5],
        [515.5, 391.5],
        [510.5, 389.5],
        [510.5, 385.5]
    ],
      [
        [482.5, 256.5],
        [478.5, 252.5],
        [478.5, 249.5],
        [473.5, 245.5],
        [464.5, 229.5],
        [464.5, 225.5],
        [461.5, 215.5],
        [462.5, 211.5],
        [461.5, 209.5],
        [465.5, 206.5],
        [465.5, 202.5],
        [470.5, 199.5],
        [472.5, 192.5],
        [479.5, 185.5],
        [484.5, 185.5],
        [486.5, 183.5],
        [493.5, 182.5],
        [495.5, 180.5],
        [495.5, 177.5],
        [490.5, 171.5],
        [491.5, 164.5],
        [480.5, 152.5],
        [480.5, 150.5],
        [477.5, 148.5],
        [476.5, 145.5],
        [473.5, 142.5],
        [472.5, 134.5],
        [469.5, 130.5],
        [469.5, 124.5],
        [467.5, 122.5],
        [467.5, 119.5]
    ],
      [
        [181.5, 134.5],
        [193.5, 135.5],
        [200.5, 130.5],
        [203.5, 126.5],
        [207.5, 110.5],
        [210.5, 106.5],
        [213.5, 106.5],
        [215.5, 104.5],
        [222.5, 104.5],
        [223.5, 103.5],
        [224.5, 104.5],
        [237.5, 103.5],
        [240.5, 100.5],
        [245.5, 98.5],
        [254.5, 98.5],
        [256.5, 96.5],
        [266.5, 95.5],
        [284.5, 85.5],
        [287.5, 87.5]
    ],
      [
        [105.5, 158.5],
        [98.5, 165.5],
        [96.5, 165.5],
        [90.5, 170.5],
        [88.5, 170.5],
        [77.5, 177.5],
        [76.5, 196.5],
        [70.5, 204.5],
        [70.5, 207.5],
        [65.5, 212.5],
        [55.5, 213.5],
        [51.5, 212.5],
        [41.5, 206.5],
        [34.5, 206.5],
        [33.5, 205.5],
        [23.5, 207.5]
    ],
      [
        [544.5, 346.5],
        [544.5, 341.5],
        [543.5, 340.5],
        [545.5, 338.5],
        [545.5, 328.5],
        [542.5, 323.5],
        [532.5, 323.5],
        [523.5, 331.5],
        [521.5, 331.5],
        [519.5, 336.5],
        [520.5, 337.5],
        [520.5, 342.5],
        [518.5, 349.5],
        [519.5, 365.5]
    ],
      [
        [422.5, 156.5],
        [422.5, 159.5],
        [420.5, 161.5],
        [419.5, 165.5],
        [416.5, 167.5],
        [416.5, 174.5],
        [413.5, 177.5],
        [412.5, 182.5],
        [409.5, 186.5],
        [409.5, 188.5],
        [413.5, 191.5],
        [413.5, 195.5],
        [415.5, 199.5],
        [415.5, 206.5],
        [409.5, 212.5],
        [407.5, 217.5]
    ],
      [
        [319.5, 123.5],
        [316.5, 121.5],
        [314.5, 115.5],
        [310.5, 112.5],
        [309.5, 106.5],
        [305.5, 102.5],
        [307.5, 94.5],
        [306.5, 92.5],
        [309.5, 87.5],
        [308.5, 78.5],
        [313.5, 72.5],
        [317.5, 72.5],
        [319.5, 70.5]
    ]
    ],
    "PFC_REGION": [
      [121, 189],
      [115, 214],
      [104, 227],
      [100, 252],
      [104, 262],
      [80, 272],
      [50, 262],
      [26, 236],
      [24, 210],
      [40, 180],
      [70, 150],
      [100, 130]
    ],
    "STRIATUM": {
      "cx": 160,
      "cy": 256,
      "rx": 22,
      "ry": 9,
      "rot": -0.2
    },
    "NAC": {
      "cx": 184,
      "cy": 277,
      "rx": 11,
      "ry": 6,
      "rot": 0
    },
    "AMY": {
      "cx": 188,
      "cy": 352,
      "rx": 12,
      "ry": 8,
      "rot": 0.3
    },
    "NUCLEI": {
      "lc": {
        "cx": 316,
        "cy": 346,
        "rx": 5,
        "ry": 5,
        "rot": 0
      },
      "sn": {
        "cx": 316,
        "cy": 302,
        "rx": 8,
        "ry": 6,
        "rot": 0
      },
      "vta": {
        "cx": 296,
        "cy": 310,
        "rx": 6,
        "ry": 5,
        "rot": 0
      },
      "raphe": {
        "cx": 318,
        "cy": 390,
        "rx": 3,
        "ry": 6,
        "rot": 0
      },
      "tmn": {
        "cx": 250,
        "cy": 300,
        "rx": 4,
        "ry": 4,
        "rot": 0
      }
    },
    "ROUTES": {
      "lc-pfc": "M316 346 C326 326 336 304 332 282 C328 262 312 244 290 234 C262 224 226 220 196 222 C166 224 128 224 96 230",
      "sn-str": "M316 302 C300 292 286 286 266 280 C246 274 222 268 200 262 C186 258 172 256 162 256",
      "vta-nac": "M296 310 C280 316 262 318 246 314 C226 308 206 292 190 282 C186 280 185 278 184 277",
      "raphe-amy": "M318 390 C304 386 290 378 272 372 C250 366 220 360 198 356 C192 355 188 354 186 352"
    },
    "ANCHORS": {
      "pfc": [92, 230],
      "str": [162, 256],
      "nac": [184, 277],
      "hyp": [244, 284],
      "amy": [186, 352],
      "lc": [316, 346],
      "sn": [316, 302],
      "vta": [296, 310],
      "raphe": [318, 390],
      "tmn": [250, 300]
    },
    "labelSlots": {
      "pfc": {
        "at": [79, 225],
        "side": "left"
      },
      "str": {
        "at": [148, 258],
        "side": "left"
      },
      "nac": {
        "at": [184, 291],
        "side": "left"
      },
      "hyp": { "at": [226, 284], "side": "left" },
      "amy": {
        "at": [183, 367],
        "side": "left"
      },
      "lc": {
        "at": [318, 360],
        "side": "right"
      },
      "sn": {
        "at": [318, 288],
        "side": "right"
      },
      "vta": {
        "at": [291, 297],
        "side": "left"
      },
      "raphe": {
        "at": [311, 378],
        "side": "left"
      },
      "tmn": {
        "at": [237, 305],
        "side": "left"
      }
    },
    "VIEWBOX": [2, 54, 590, 428]
  };

  const r = n => Math.round(n * 10) / 10;

  /* Catmull-Rom through points, as cubic beziers. Closed or open. Smooth (C1) everywhere. */
  function curveSegs(pts, closed) {
    const n = pts.length;
    const at = i => closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))];
    let d = '';
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`;
    }
    return d;
  }
  const spline = (pts, closed) =>
    `M${r(pts[0][0])} ${r(pts[0][1])}` + curveSegs(pts, closed) + (closed ? ' Z' : '');

  /* points on an ellipse, rotated by rot radians about its centre (y down) */
  function ellipsePts(e, n) {
    const out = [], c = Math.cos(e.rot || 0), s = Math.sin(e.rot || 0);
    for (let i = 0; i < n; i++) {
      const a = 2 * Math.PI * i / n;
      const x = e.rx * Math.cos(a), y = e.ry * Math.sin(a);
      out.push([e.cx + x * c - y * s, e.cy + x * s + y * c]);
    }
    return out;
  }
  const ellSpline = (e, n) => spline(ellipsePts(e, n || 16), true);

  /* open traces from the skeleton are hand-jittered: resample by arc length, then smooth with a Gaussian (endpoints kept) */
  function resampleOpen(P, h) {
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const N = Math.max(3, Math.round(L[L.length - 1] / h)), out = []; let seg = 1;
    for (let k = 0; k <= N; k++) {
      const s = L[L.length - 1] * k / N;
      while (seg < P.length - 1 && L[seg] < s) seg++;
      const f = (s - L[seg - 1]) / ((L[seg] - L[seg - 1]) || 1);
      out.push([P[seg - 1][0] + (P[seg][0] - P[seg - 1][0]) * f, P[seg - 1][1] + (P[seg][1] - P[seg - 1][1]) * f]);
    }
    return out;
  }
  function smoothOpen(P, sigma) {
    const Q = resampleOpen(P, 2.5), n = Q.length, r = Math.ceil(sigma * 3), w = [];
    for (let j = -r; j <= r; j++) w.push(Math.exp(-j * j / (2 * sigma * sigma)));
    return Q.map((_, i) => {
      if (i === 0 || i === n - 1) return Q[i];
      let x = 0, y = 0, sw = 0;
      for (let j = -r; j <= r; j++) {
        const k = Math.min(n - 1, Math.max(0, i + j)), ww = w[j + r];
        x += Q[k][0] * ww; y += Q[k][1] * ww; sw += ww;
      }
      return [x / sw, y / sw];
    });
  }

  const LINE = 'stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)';
  const FINE = 'stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)';
  const FILL = 'fill:var(--fig-fill,none)';

  /* one element: kind selects its stroke family */
  function el(shape, id, cls, order, kind, attrs) {
    const style = kind === 'contour' ? `fill:none;${LINE}`
      : kind === 'section' ? 'fill:var(--fig-fill,none);stroke:none'
      : kind === 'region' ? `${FILL};${FINE}`
      : kind === 'open' ? `fill:none;${FINE}`
      : kind === 'projected' ? `${FILL};stroke:var(--brass);stroke-opacity:.28;stroke-width:var(--fig-w-fine,1px)`
      : `fill:none;${FINE}`;
    return `<${shape} class="${cls}" id="${id}" pathLength="1" vector-effect="non-scaling-stroke" style="--draw-order:${order};${style}" ${attrs}/>`;
  }
  const path = (id, cls, order, kind, d, extra) => el('path', id, cls, order, kind, `d="${d}"${extra || ''}`);

  function markup() {
    const SIL = spline(D.sil, true);
    const parts = [];
    let o = 0;
    parts.push('<g class="fig-brain" fill="none" stroke-linecap="round" stroke-linejoin="round">');
    parts.push(`<defs><clipPath id="fig-brain-clip"><path d="${SIL}"/></clipPath></defs>`);
    parts.push(path('r-section', 'region section', o, 'section', SIL));
    parts.push(path('r-cortex', 'region contour', o++, 'contour', SIL));

    /* prefrontal cortex: a fill in front of the first frontal sulcus, clipped to the silhouette */
    parts.push(path('r-pfc', 'region', o++, 'region', spline(D.PFC_REGION, true), ' clip-path="url(#fig-brain-clip)"'));

    /* restrained sulci */
    D.SULCI.forEach((pts, i) => parts.push(path(`s-${i}`, 'region sulcus', o, 'open', spline(smoothOpen(pts, 1.1), false))));
    o++;

    /* the cerebellar folia: stacked arcs that follow the cerebellar contour */
    D.FOLIA.forEach((pts, i) => parts.push(path(`f-folia-${i}`, 'region arbor', o, 'open', spline(smoothOpen(pts, 0.6), false))));
    o++;

    /* interior, midline */
    parts.push(path('r-cc', 'region', o, 'region', spline(D.CALLOSUM, true)));
    parts.push(path('r-septum', 'region', o, 'region', spline(D.SEPTUM, true)));
    parts.push(path('r-thal', 'region', o, 'region', spline(D.THALAMUS, true)));
    parts.push(path('r-3v', 'region', o, 'region', spline(D.THIRD_V, true)));
    parts.push(path('r-massa', 'region', o++, 'region', ellSpline(D.MASSA, 14)));

    /* hypothalamus floor */
    parts.push(path('r-hyp', 'region', o, 'region', spline(D.HYP, true)));
    parts.push(path('r-chiasm', 'region', o, 'region', ellSpline(D.CHIASM, 12)));
    parts.push(path('r-mb', 'region', o++, 'region', ellSpline(D.MB, 12)));

    /* brainstem: pons, midbrain, medulla and the fourth ventricle */
    parts.push(path('r-pons', 'region', o, 'region', spline(D.PONS, true)));
    parts.push(path('r-midbrain', 'region', o, 'region', spline(D.MIDBRAIN, true)));
    parts.push(path('r-medulla', 'region', o, 'region', spline(D.MEDULLA, true)));
    parts.push(path('e-brainstem-back', 'region', o, 'open', spline(D.BRAINSTEM_BACK, false)));
    parts.push(path('r-4v', 'region', o, 'region', spline(D.FOURTH_V, true)));
    parts.push(path('r-tectum', 'region', o, 'region', spline(D.TECTUM, true)));
    parts.push(path('e-cerebellum-roof', 'region', o++, 'open', spline(D.TENTORIUM, false)));

    /* projected (off-midline) structures, dashed */
    parts.push(path('r-str', 'region projected', o, 'projected', ellSpline(D.STRIATUM, 18)));
    parts.push(path('r-nac', 'region projected', o, 'projected', ellSpline(D.NAC, 14)));
    parts.push(path('r-amy', 'region projected', o++, 'projected', ellSpline(D.AMY, 16)));

    /* source nuclei */
    for (const [name, e] of Object.entries(D.NUCLEI)) parts.push(path(`r-${name}`, 'region nucleus', o, 'region', ellSpline(e, 12)));
    o++;
    parts.push('</g>');
    return parts.join('\n');
  }

  window.BenchFigures.brainGrays = {
    viewBox: D.VIEWBOX,
    markup: markup(),
    anchors: D.ANCHORS,
    routes: D.ROUTES,
    labelSlots: D.labelSlots,
    credit: "After Gray's Anatomy (1918), Fig. 720, H. V. Carter. Public domain.",
    notes: 'Median sagittal section, frontal pole left, traced from Gray Fig. 720 at plate pixels (600 x 526). '
      + 'Projected (dashed): dorsal striatum (caudate head), nucleus accumbens, amygdala. '
      + 'Colour by CSS variables --fig-line, --fig-fine, --fig-fine-opacity, --fig-fill (default currentColor). '
      + 'Every stroke has pathLength 1 and --draw-order. Projected elements carry class "projected"; the intro draws each stroke on with a stroke-dasharray and dashoffset (page CSS); the dash returns to the inline value after the intro.',
  };
})();
