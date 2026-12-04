# Tween Studio

A self-contained browser animation and drawing studio. Open `index.html` in a modern browser.

## Current build (v34)

Single-file studio: drawing (pens, brushes, shapes, text, fill, symmetry), object engine with groups, layers per frame, timeline with holds and onion skin, tweening and loops, stick rig, Character Studio with poses and props, script-to-animation, audio and lip sync, microphone recording, camera, and exports (PNG, GIF, ZIP, JSON, WebM/MP4). Projects autosave in the browser.

Files: `index.html` (current), `index.backup.html` (previous build, v33), `CHANGELOG.md`, `TEST-REPORT.md`, `SCRIPT-FORMAT.md`.

## Planned major overhaul

- **Object model:** explicit object records, persistent independent selection, non-destructive group/ungroup, group nesting and selection modes.
- **Selection & transform:** reliable multi-selection, transform handles, numeric transforms, snapping controls, alignment and distribution.
- **Object panel:** ordering, naming, hide/lock, context actions and keyboard navigation.
- **Rigging:** direct joint interaction, reusable poses and rig controls.
- **Animation:** timeline improvements, tweening, onion skin, paths and camera motion.
- **Drawing:** editable shapes, curve tools, shape/text properties.
- **Reliability:** autosave/recovery, project backup, regression checks and export validation.

## Development note

The current selection workflow is primarily raster-based and uses floating selections. The roadmap's object/group system requires an architectural change to preserve distinct objects, not a cosmetic patch to the selection tolerance. Implementing it incrementally while retaining compatibility with existing projects is the goal.
