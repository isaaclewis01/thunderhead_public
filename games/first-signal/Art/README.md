# First Room: procedural art blockout

This is an original Blender 4.x scene for First Signal. It mirrors the 11×7 test room in `Engine/World.cs`, including the player start, the low-frequency relay, the closed gate, the rough cell, duct, charging pad, and exit. The procedural script was executed with Blender 4.3.2.

Run from the `games/first-signal` directory:

```sh
blender -b -t 4 -P Art/first_room.py -- --output ./art-output
```

Use `--no-render` to export the editable .blend and .glb without creating the PNG preview. The GLB excludes the preview camera, lights, and ground. The near outer walls are intentionally shown as a cutaway for visibility.

## Engine integration contract (proposal)

- Grid cell (x,y) maps to Blender world coordinates `((x-5)*1.38, (3-y)*1.38, Z)`. Z is up.
- The current C# simulation remains the source of truth for collisions, form, energy, pulse reach, and gate state. The mirrored layout in this script must be updated if the game map changes.
- Gate decoration, relay, rover, and other meshes are named for later selection and grouping.
- The generated GLB is a visual blockout, not an animated or rigged character pack. A future renderer will need to assign dynamic transforms to individual objects/groups and apply snapshots, rather than treat the whole export as one static live scene.
- No assets are copied from games, franchises, or external libraries.

The Blender scene is intended for editing and art direction. Game-ready rigging, collision proxies, UV/lightmap optimization, asset IDs, animation, and renderer integration are future milestones.
