# 3D Prop Kit Licenses (CC0 1.0 Universal)

All 3D GLB prop assets under `series/assets/kit/` are curated from the 537sonic MediaAssetLibrary and are dedicated to the public domain under **CC0 1.0 Universal (Public Domain Dedication)**.

## Sources

- **Kenney** (`assets/kit/k/*.glb`)
  - Author: Kenney (https://kenney.nl/)
  - Packs used: `furniture-kit`, `mini-shop`, `mini-arcade`, `mini-arena`, `food-kit`, `city-kit-commercial`, `city-kit-roads`, `retro-urban-kit`, `fantasy-town-kit`, `nature-kit`
  - License: CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)

- **Quaternius** (`assets/kit/q/*.glb`)
  - Author: Quaternius (https://quaternius.com/)
  - Packs used: `furniture`, `survival`, `medievaldungeon`, `junkfood`, `publictransport`
  - License: CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)

## Technical Notes

- Vertex normals on all loaded GLBs are sanitized at runtime by `engine/kit.js` (`sanitizeNormals()`) to prevent zero-length normal NaN artifacts in cel-shading/bloom passes.
- Full item list and byte sizes are recorded in `manifest.json`.
