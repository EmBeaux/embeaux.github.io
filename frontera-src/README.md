# Frontera island walk

The React homepage at `/` loads the WebAssembly module and village models
immediately. The tour starts at the arch in first person. Matt walks up,
waves, introduces the village in text and leads visitors to the first table.
Advance with **Next stop** or leave with **Free walk**. Reduced motion waits
for **Follow Matt** and goes directly to each stop. **Resume tour** returns
to the current stop. After the fifth stop, **Restart tour** returns to the greeting.

The first table just inside the gate holds Matt’s floating book. Select
**Open the book** to meet Matt, browse six family photos and read his career
timeline. Swipe the print, use the thumbnails or arrow buttons, or press
Left or Right with the album focused. **Career** jumps to the timeline.

Each of the ten houses has its own table outside. The guided route continues to
Hermes, Software Factory, Bastion One and Frontera. The other tables
revisit those projects and open related details. Tap the active table or its
display, press E or select **Interact** to open that stop in a dialog. Villagers
keep walking unless the visitor prefers reduced motion. Close with the X,
Escape or a click outside the dialog to return to the same stop. On the homepage,
**Island view** keeps your place on the tour. Drag to orbit or select **Pan**
and drag. A two-finger gesture pans and zooms the model.

`/projects/` is a separate project index for visitors without WebGL 2 or
WebAssembly. The same dialogs support direct links to `#bio`, `#hermes`,
`#software-factory`, `#bastion-one` and `#frontera`. Old EpicAtlas and
Dependencies links resolve to Bastion One. Hermes follows the forge task
through a six-step board. Software Factory uses sample routes and real
delivery metrics. Bastion One shows captured viewer data with local pan,
zoom and DUT controls. The game gallery contains two silent clips and two
stills from the native PC build. Video playback is user-initiated.

The independent `/frontera/?embed=1` view has a transparent background. Drag the
free-floating model in either axis, pinch or use the mouse wheel after
focusing the island to zoom, and use **Walk the village** or V for street
level. Use WASD or hold the touch controls to move, drag to look, and press
R to reset. The stand-alone `/frontera/?view=walk` link starts at the gate.

## Run the site

From the website root, use `npm ci`, then `npm run dev` and visit
`/`. For a production check, run `npm run build`, then
`npm run preview`. Serve over HTTP with `.wasm` served as
`application/wasm`. Use a WebGL 2 browser. The Pages build can use the
precompiled module and prepared models under `public/frontera/`.

## Reproduce the island

The source build used Frontera-native revision
`9158a598d471c1db77e586ed660e5797345c8ce8`, Emscripten 7.0.5,
Python 3 with Pillow and the original local game assets. In a Bash shell
with an activated emsdk, run these from the website root.

```sh
native=/path/to/Frontera-native
bash frontera-src/build-wasm.sh "$native"
python3 -B frontera-src/prepare_models.py "$native"
node frontera-src/check-wasm.mjs
node frontera-src/check-tour.mjs
npm run build
```

The C++ bridge uses the authored seed-1 preview, native ground queries,
settlement plots, house bounds, collision resolution and five native
Timetable routes. It repeats the 60-second schedule, speeding through the
sleeping hours. The site uses the Marches buildings, entrance and a subset
of the game’s resident rigs with idle and walk clips. See
`public/frontera/models/CREDITS.txt`.

The browser draws a small floating crop of the village with its own
landscape dressing and lighting. The player walks outside, at an eye
height of 1.62 metres on the homepage and 1.7 metres in the separate walk.
The guide and magical projections are web-only Three.js objects. The five
residents follow native routes independently and can cross the visitor’s
view. Building interiors, work-specific poses, combat,
simulation of the broader campaign, save data and the Vulkan renderer
are outside this preview. The example has no connection to the game process.

## Controls

Walk with WASD, turn with left and right arrows or drag to look.
Shift increases speed. V toggles the orbit view. R resets the camera.
H hides or shows the controls. Touchscreens have directional buttons and
drag controls. The island view can also be rotated by dragging.
