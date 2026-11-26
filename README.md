# Tween Studio

Tween Studio is a browser-based drawing and animation workspace.

## Current baseline
- Standalone HTML app (`index.html`)
- Frame-based animation timeline, layers, drawing tools, selection transforms, audio/lip-sync utilities, export options, and Stick Rig
- Selection connected-component picking has been tightened to immediate 8-neighbour connectivity to reduce accidental merging of nearby painted regions.

## Overhaul roadmap
1. Replace raster-connected selection with an explicit object model, preserving independent objects.
2. Group/Ungroup, multi-selection, marquee selection, object hierarchy and per-object lock/visibility.
3. Transform handles, snapping and alignment tools.
4. Stick Rig joint dragging and pose-library refinements.
5. Timeline and tween improvements.
6. Reliability, recovery, export and compatibility testing.

## Limitations of this checkpoint
The current app is still primarily raster/layer based. The tightened flood-fill selection is an interim mitigation, not a true object/group architecture. The roadmap items above are not represented as implemented features until they are coded and tested.
