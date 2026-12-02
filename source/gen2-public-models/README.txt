CORE One+ (Gen 2) — fan guard and wiper pad
Copyright 2026 CORE One Community Guide contributors. GPL-2.0-only; see GPL-2.0.txt.

The rear cover has an original slotted grille, clear passages for the probe lead and tie, and four screw bores. The shape illustrates the assembly; the grille is a nominal design. Source coordinates are mm.
The guard generator uses Python, NumPy, Shapely and manifold3d. Run the following command in this directory.
  python build_cover.py ../../dist/gen2/rear-fan-cover-mesh.js
The viewer deforms the nominal elastomer supplied in assets/gen2-installed. The pad generator uses the Python standard library.
  python build_pad.py ../../dist/assets/gen2-installed/nominal-wiper-pad-fit-v2.glb ../../dist/gen2/wiper-pad.js
The bed board uses material colours and a normal-based substrate edge shader. The code is in dist/gen2/kit-wiper-bed-finish.js. The nominal pad and guard are visualization models, not certified replacement parts.
