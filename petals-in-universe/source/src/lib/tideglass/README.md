# Tideglass

From a low viewpoint, a calm sea reaches a dawn horizon. Gentle swells roll toward the camera, slow, draw closer together and lose height over the shallow sand. The low sun lays a column of glitter across the water. Five slabs of sea glass rest on the sand below, seen through clear water with moving bands of refracted light. The background fills the dimensions of its host.

Move the mouse over the water, or hold and move a finger. Wind presses the water aside and it piles into a glassy bank on either side. The crowns of the sea glass emerge first, then the rippled sand between them. The glass comes out of the water dark and glossy, and dries to a pale frosted face. Foam gathers where the banks break, a thin wash runs over the sand, and spray lifts off both crests. Move away or lift your finger and the returning wash splits around the slabs, carrying its bubbles until they fade. Links, scrolling and text selection above the background keep their native behavior.

## Vanilla JavaScript

Three slabs carry a chalk-white inscription: a collection, an open book and an envelope. Set the host’s `data-tideglass-labels` attribute to add three short captions, in that order. The inscriptions are hidden under water and appear as each slab is uncovered. They are decorative. Place functional page content in a sibling layer above the field.

```html
<link rel="stylesheet" href="./src/styles.css">
<div id="pool" data-tideglass-labels="Work|About|Contact" style="height: 65vh"></div>
<script type="module">
  import { mountTideglass } from './src/tideglass.js';
  const field = mountTideglass(document.querySelector('#pool'), { glassSize: 110, speed: 72 });
  await field.ready;
  // Call field.destroy() when removing the host.
</script>
```

The controller provides `ready`, `update(partialOptions)`, `pause()`, `play()`, `getState()` and `destroy()`. Updates preserve the position of the swells. The decorative field leaves page input to the host.

## React and Next.js

Import the stylesheet and the component from `adapters/react/Tideglass.js`. The adapter mounts on the client, applies option updates in place and cleans up on unmount.

```jsx
<Tideglass data-tideglass-labels="Work|About|Contact" options={{ glassTint: '#569387', speed: 85 }} style={{ height: '65vh' }} />
```

## Rendering

WebGL2 traces the scene for every pixel. The component times the graphics processor once and draws fewer pixels on a slower one. Reduced motion shows a still channel under the pointer and still water on release. Without WebGL2, a Canvas 2D still shows the same scene at a lower resolution, without moving foam or spray. See `CUSTOMIZATION.md` for the settings.
