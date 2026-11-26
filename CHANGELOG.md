# Changelog

## Overhaul checkpoint
- Reduced pixel-connected selection expansion from a 5x5 neighborhood to an immediate 3x3 neighborhood (8-neighbor connectivity).
- Reduced the fringe pixel association around lifted masks from 5x5 to 3x3 to lessen accidental capture of nearby artwork.
- Documented the explicit object/group architecture as the next foundational work.

- Selection flood-fill now uses 4-direction connectivity (diagonal-only contact won't merge selection regions); fringe extraction follows same adjacency.

### Layer locking
- Added a lock/unlock control in the layer list.
- Locked layers block drawing, direct selection/lifting, select-layer-content, and pasting.
- JavaScript syntax check passed; browser interaction testing remains pending.
