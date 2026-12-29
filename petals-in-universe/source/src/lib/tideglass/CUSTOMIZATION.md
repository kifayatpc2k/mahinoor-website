# Tideglass settings

Pass these options when mounting the component or change individual values with `update()`.

| Setting | Key | Range or format | Default |
| --- | --- | --- | --- |
| Glass size | `glassSize` | 65–135% | 100 |
| Glass tint | `glassTint` | Six-digit hex color | `#438d78` |
| Sand color | `sandColor` | Six-digit hex color | `#e6d4ad` |
| Sunlight strength | `sunlight` | 0–160% | 100 |
| Drift speed | `speed` | 0–200% | 100 |

Glass size changes each slab around its own center. Wider slabs divert the returning wash around a wider footprint. Glass tint colors all five pieces: deep and clear when wet or under water, pale and frosted when dry, with a slight variation from piece to piece. Sand color sets the bed, both under the water and where it is exposed. Sunlight strength controls the sun's glitter on the water, the bands of light on the bed and the glints on wet sand and glass. At zero the scene is lit by the sky alone.

The three middle slabs carry a symbol on their face. Supply short captions in the host markup with `data-tideglass-labels="Work|About|Contact"`. An empty entry leaves just the symbol on that slab. The water hides the inscriptions as the channel fills.

At the default speed a crest advances one offshore wavelength in eight seconds. The next crest takes its place as the first runs into the shallows. A speed of zero holds the swells, the ripples and the light on the bed. Pointer wind, foam and spray still respond. Call `pause()` to freeze the whole scene and `play()` to resume it.
