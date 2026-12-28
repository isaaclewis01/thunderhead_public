# Pip 3D Workshop

Project Cosmos · tooling baseline for Pip Study 09 (v0.9)

## Open the workshop

Visit: https://isaaclewis01.github.io/thunderhead_public/pip-3d/

Open **🛠 3D Workshop** at the bottom of the viewer. The panel stays collapsed by default.

- **Front / Side / Back / Top / Under**: repeatable inspection angles, freezing motion for comparison.
- **Freeze motion**: inspect a still silhouette.
- **Wireframe**: visualize triangle density and artifacts.
- **Normal colors**: inspect surface orientation.
- **Grid + axes**: identify the model's orientation and body proportions.
- **Audit geometry**: check approximately matched edges, very small triangles, and normal direction.
- **Export OBJ for Blender**: download the current procedural surface as a reusable mesh.
- **Save PNG view**: capture a visual reference for the next study.

The existing Three.js viewer is still the entry point. The workshop does not modify or resculpt geometry.

## Geometry baseline: Study 09

Measured using `workshop-tools.js` against the committed v0.9 procedural model:

| Metric | Baseline |
| --- | ---: |
| Triangles | 53,120 |
| Approximate unique vertices, 4-decimal matching | 26,530 |
| Boundary edges at matching tolerance | 0 |
| Non-manifold edges at matching tolerance | 47 |
| Faces with area under 1e-7 model units² | 306 |
| Faces opposite interpolated normals | 0 |

**Interpretation:** The body is one connected-looking surface, but its topology is **not yet clean/manifold**. Zero boundary edges is not proof of a watertight, production-ready mesh. Our current marching-tetrahedra extraction creates small and occasionally overlapping/degenerate triangles. Results are approximate and depend on coordinate rounding.

## External tools to recruit

1. **Blender:** sculpting, voxel remeshing, and retopology. Official guide: https://docs.blender.org/manual/en/5.4/modeling/meshes/retopology.html
2. **glTF Transform:** later, inspect/optimize a exported GLB. https://gltf-transform.dev/cli
3. **Khronos glTF Validator:** verify glTF/GLB compliance before publication. https://github.com/KhronosGroup/glTF-Validator
4. **Three.js:** the existing browser preview and inspection frontend. Wireframe reference: https://threejs.org/docs/pages/WireframeGeometry.html

The tools above are proposed parts of the workflow; this repository update does **not** install Blender or any CLI on the Captain's computer.

## Study 10 planning checklist (historical)

1. Audit the silhouette from all five view presets. Save PNG comparisons.
2. Fix model topology (non-manifold edges and tiny faces) before rigging. Compare counts against Study 09.
3. Refine mantle/head proportions and arm curvature using real octopus reference images.
4. Export OBJ to Blender for a remesh experiment. Keep the source procedural model in Git history.
5. Reintroduce eyes and suckers only after the base model reads properly.

## Study 11: eight arm poses and interbrachial webbing

Source: `docs/pip-3d/index.html`, commit `707ed577`.

- Replaced straight radial trajectories with eight distinct Catmull-Rom arm centerlines. Each has independently chosen reach, lateral sweep, elevation, distal hook, and tip lift.
- Blended a thin, scalloped interbrachial membrane into the central SDF crown, joining neighboring arm bases without detached meshes.
- Kept the previous mantle, eye mounds, and funnel; no new eyes, suckers, facial expression, or materials.
- Used a small constant isosurface offset (-0.0004 model units) to avoid near-degenerate extraction cases; this is a meshing tolerance adjustment, not a topology repair.

| Approximate geometry metric | Study 10 | Study 11 |
| --- | ---: | ---: |
| Triangles | 43,564 | 52,180 |
| Unique vertices at 4 decimal places | 21,750 | 26,018 (approximate; recheck in viewer) |
| Boundary edges | 0 | 0 |
| Non-manifold edges | 55 | 22 |
| Tiny triangles | 272 | 232 |
| Zero-area faces | 0 | 0 |
| Reversed face normals | 0 | 0 |

**Not yet verified:** published mobile appearance, web silhouette from below, all camera presets, or an actual OBJ import into Blender. The audit is coordinate-rounded and cannot certify a rig-ready mesh.

**Next checks after a break:** compare front, top, and underside silhouettes; verify the web does not look like a flat disk; reduce the remaining non-manifold edges; export and inspect the OBJ in Blender.

## Manual release checks

- Page loads on a mobile browser without a JavaScript error.
- Workshop opens and closes without blocking the viewer when closed.
- All five view presets produce distinct orientations.
- Wireframe, normal colors, freeze, and grid toggle off and on.
- Mesh audit reports results and does not freeze the browser indefinitely.
- OBJ downloads and imports into Blender as a mesh.
- PNG capture contains the rendered model.
- Previous Git commits remain available to compare or revert.

This checklist is not marked complete until tested on the published website. No automatic browser or Blender validation is implied by a successful code commit.
