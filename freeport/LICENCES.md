# FREEPORT third-party files

Three.js r180, copyright 2010–2025 Three.js Authors. The two ES modules in vendor/ come from the npm package three@0.180.0 under the [MIT licence](vendor/THREE-LICENSE.txt). Keep the licence with the distribution.

All sixteen JPEGs in assets/ came from [Poly Haven](https://polyhaven.com/license) under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The 1K diffuse maps use the source identifiers. The five matching OpenGL normal maps use the suffix -n. The panoramas are resized 4096 × 2048 tonemapped JPEGs.

| Local name | Source |
| --- | --- |
| day | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) |
| sunset | [Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky) |
| cobblestone_floor_01 | [Cobblestone Floor 01](https://polyhaven.com/a/cobblestone_floor_01) |
| asphalt_02 | [Asphalt 02](https://polyhaven.com/a/asphalt_02) |
| plastered_wall | [Plastered Wall](https://polyhaven.com/a/plastered_wall) |
| rough_plaster_broken | [Rough Plaster Broken](https://polyhaven.com/a/rough_plaster_broken) |
| red_brick_03 | [Red Brick 03](https://polyhaven.com/a/red_brick_03) |
| aerial_grass_rock | [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) |
| rock_wall_02 | [Rock Wall 02](https://polyhaven.com/a/rock_wall_02) |
| pavement_03 | [Pavement 03](https://polyhaven.com/a/pavement_03) |
| roof_tiles_14 | [Roof Tiles 14](https://polyhaven.com/a/roof_tiles_14) |

## Additional material

- The opening still, `assets/arrival.webp`, is an original full-HD frame captured directly from this game's renderer at the ferry quay, with the supplied CC0 skies and surface maps. The `wordmark.svg` lettering, harbour icon and controls are original vector drawings.

- The original instrumental theme `assets/tide.mp3` (68 s) and harbour ambience `assets/marina.mp3` (34 s) were generated for FREEPORT with OpenAI Sound and encoded from the generated WAVs with FFmpeg. Dynamic effects are generated in `audio.js` with Web Audio.
- The architecture, scenery, foliage, people, vehicles, interfaces, writing, logo, signs, window textures, lighting, water and map are original code, geometry, SVG or procedurally drawn artwork for this project. No third-party character, vehicle, city, icon or music pack is included. Interface lettering uses system fonts.
- The development dependencies in the source package are listed in package-lock.json. Only the vendored Three.js runtime ships with the game.
