Gen2 edition-gen2

Copyright 2026 CORE One Community Guide contributors. Original nominal designs and conversion tools: GPL-2.0-only. See GPL-2.0.txt.
Official printed parts: Prusa Research, GPL version 2. Preferred published STL meshes are included in official-gpl/. Model 1167816: https://www.printables.com/model/1167816/files . Original file IDs and hashes are in the asset manifest and source-index.json. The converter retains all faces and positions and recomputes display normals. Run python -B build_models.py --output-dir printed-output in this directory.
Build the nominal parts with Python, NumPy and the OCP bindings (cadquery-ocp-novtk). Run python -B build_nominal_hardware.py --output-dir nominal-output . Choose an empty output directory. Native units are mm; the GLB root applies the millimetre-to-metre scale. Nominal screws, pulleys, joints and soft parts illustrate the assembly and do not certify manufacturing dimensions or fits.
