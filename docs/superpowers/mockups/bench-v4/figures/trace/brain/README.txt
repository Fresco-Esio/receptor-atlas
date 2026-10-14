Brain figure provenance (round 2). Inputs: ../../source-grays/Gray720.png (600 x 526, plate px).
  trace720.py  outer silhouette: white background flood, opening, largest blob, holes filled, boundary, smoothing.
               usage: python trace720.py Gray720.png sil720.json 3.0 0.9
  sulci720.py  dark-line centre-lines inside the silhouette (Zhang-Suen), long paths kept.
               usage: python sulci720.py Gray720.png sulci.json 55 18 8 ; the kept set (sulci-kept.json) is the paths
               outside the callosum, brainstem and cerebellum zones with length >= 45 px.
  apply_brain.py  writes sil720.json, sulci-kept.json, and the hand-placed pons and medulla into ../../brain-grays.js.
The pons, medulla and the remaining interior were hand-placed from a gridded 4x zoom of Gray720.png.
