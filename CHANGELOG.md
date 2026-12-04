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

### Layer-lock persistence
- Layer lock/unlock changes now trigger project autosave (`markDirty`) so the state is saved after toggling.
- GitHub push was attempted but blocked by integration 403.

### Multi-track audio enhancement
- Added a separate multi-audio panel supporting selection of multiple audio files at once.
- Added per-track preview, volume, start-offset (seconds), and remove controls.
- Additional tracks are saved locally per project using IndexedDB and synchronized to animation playback.
- Responsive panel styling and larger touch targets for phone use.
- JavaScript syntax validation passed; device/browser interaction testing still pending.

### Multi-audio timeline improvements (2026-11-26)
- Added draggable audio clip bars to adjust start position visually.
- Added trim-in and trim-out fields, individual volume, preview, remove, and stop-preview controls.
- Added trim-out playback stopping and fixed delayed audio start during animation playback.
- Improved panel layout and touch targets for narrow/mobile screens.
- Extra-track metadata persistence now includes trim-out.


## Mobile responsiveness update
- Phone-first CSS layout for widths down to 320px, targeting iPhone 5/6-class screens.
- Reduced toolbar and layer-strip footprints; touch-sized controls, scrollable timeline, safe-area-aware overlays, and small-landscape layout.
- CSS-only changes; JavaScript functionality unchanged.

## Object selection and deletion fix
- Updated single-point selection flood fill to follow a seed-colour family instead of blindly absorbing all connected opaque pixels, reducing merging when differently-coloured drawings touch.
- Marquee selection now uses the pixels sampled in the marquee rather than treating the whole connected region as one flood fill.
- Object properties Delete now actually discards the floating selection; Undo restores the original layer snapshot.

### Object groundwork (Nov 27, 2026)
- Floating selections now receive an object identity and editable name field, establishing metadata groundwork for a fuller object model.
- This identity/name currently applies to the active floating selection only; it is not yet a persistent object hierarchy after raster placement.

### Selection workflow addition
- Added a Duplicate control to floating-selection object properties. It commits the selected raster content and creates a shifted copy as a new floating selection with a distinct name.
- JavaScript syntax checked with Node; browser interaction remains unverified.

### Selection precision patch (2026-11-27)
- Marquee/lasso multi-seed selections now preserve their exact mask and skip the single-pixel expansion pass used to soften single-object pick masks.
- This reduces accidental inclusion of pixels just outside a multi-selection boundary, especially around adjacent artwork.
- Still raster selection; marquee-selected pixels are combined into one floating selection and are not persistent independent objects.

## Selection context and wheel scrolling
- Added a canvas-context action bar for the current floating selection (Duplicate, Delete, Place, Group, Ungroup).
- Group/Ungroup are surfaced but explicitly indicate that persistent multi-object/group architecture is still pending; no false claim of working group functionality.
- Routed vertical mouse-wheel input to horizontal scrolling for horizontally overflowing strips/panels when hovered, and applied scroll containment to panels.
- Verified JavaScript syntax; no interactive browser test performed.

## Object separation groundwork (Nov 27, 2026)
- Manual click and marquee pixel selections are promoted into their own persistent layer/object after extraction, instead of being committed back into the original shared layer.
- Newly extracted objects are identified in the Layers panel with an object marker and independent layer selection.
- This is a meaningful separation step for selected artwork, but does not yet implement native vector objects, multi-object grouping, or ungrouping.

## Layer selection and explicit grouping (2026-11-27)
- Added Ctrl/Cmd/Shift-click multi-selection in the layer panel.
- Added explicit Group and Ungroup controls in the Layers header; grouping stores persistent group metadata without merging pixels.
- Group markers and layer metadata are retained in project JSON import/export and cloned frame metadata.
- Multi-selection is highlighted in the layer panel.
- Grouping is metadata-based at this stage; grouped layers are not yet treated as a single transformable composite object.


### Object-layer picking refinement
- Selecting an existing promoted object layer lifts its full alpha-content as one unit instead of re-running colour-family flood-fill. This is a partial improvement; object layers are still raster canvases, not vector/object instances.


### Group metadata undo + scroll routing pass (2026-11-27)
- Group and Ungroup metadata operations now enter the undo/redo stack and restore group associations when undone/redone.
- Group/Ungroup operations commit any floating selection before applying changes.
- Improved wheel routing: vertical wheel scrolls vertical panel content under the pointer; horizontal-only overflowing strips consume vertical wheel input; Shift-wheel can pan horizontally when supported.
- Scroll routing includes the multi-audio panel and respects modifier-wheel zoom behavior.
- JavaScript syntax check passed. Browser smoke test is pending.

## 2026-11-27 — Group selection behaviour
- Plain-clicking a layer that belongs to a manually created group selects all members of that group in the layer panel.
- Ctrl/Cmd-click retains individual additive/toggle selection for manual selection workflows.
- Shift-click selects a contiguous range of layers from the current anchor.
- Group button tooltip reflects selected-layer count and explicit grouping remains user-triggered.
- This improves layer-panel selection semantics only; group members are not yet a single transformable canvas object.

## 2026-11-27 — Canvas presets and YouTube default
- Changed the new-project canvas default to 1280 × 720 (16:9 YouTube format).
- Added canvas-size presets for Full HD, vertical video, square, portrait, and large square formats, plus custom dimensions (64–4096 px).
- Canvas resizing scales existing layer artwork across frames and updates the working canvas; project JSON stores dimensions and restores them on load.
- JavaScript syntax checked. Interactive resizing/export/browser behavior remains unverified due to the local browser navigation restriction documented in TEST-REPORT.md.

### Canvas resize workflow refinement
- Canvas preset/custom resizing now offers a choice: scale/stretch existing artwork to the new dimensions, or keep artwork at its original pixel size and center it on the resized canvas (with edge crop/blank space as applicable).
- YouTube 1280 × 720 remains the default preset.

### Safe-area composition guides
- Added a canvas Safe area toggle to overlay a 5% inset rectangle and center crosshair for composition alignment.
- Guides are editor-only and do not modify artwork or export output.


### Timeline playback range update
- Expanded the playback FPS control from 1–30 to 1–60 FPS, with tooltip clarification.
- This is a UI/model control extension; browser playback timing and export timing still require live validation.

### Timeline navigation keyboard shortcuts
- Page Up / Page Down jump backward or forward by ten frames.
- Home / End jump to the first or last frame.
- Left / Right remain single-frame navigation.
- Navigation stops playback first and avoids firing while ordinary text inputs are focused.

### Timeline frame-edit keyboard shortcuts
- Ctrl/Cmd+Shift+N inserts a blank frame after the current frame.
- Ctrl/Cmd+Shift+D duplicates the current frame.
- Ctrl/Cmd+Shift+X deletes the current frame (subject to the existing minimum-one-frame safeguard).
- Shortcuts are ignored while editing text/select fields and stop playback first.

### GIF export aspect-ratio correction
- GIF export now derives its dimensions from the source canvas and preserves aspect ratio rather than forcing every project into 640×360.
- The longest output dimension is capped at 640px (or less for smaller source canvases) to keep palette conversion manageable.

### Beta development batch — canvas preset validation and 60 FPS project loading
- Project JSON loading now accepts the editor's supported 1–60 FPS range instead of silently clamping saved projects to 30 FPS.
- Custom canvas-size entry now rejects non-numeric, out-of-range, or incomplete dimensions and restores the preset selector to the actual project dimensions when cancelled or rejected.
- Re-synchronized the standalone HTML, project HTML and backup.


### Portable multi-track audio projects
- Project JSON exports now embed additional audio clips as data URLs alongside their names, volumes, offsets, and trim settings.
- Importing a portable project rebuilds the additional audio clip list from the embedded audio and saves it to the local project library.
- This closes the gap where extra audio tracks were stored only in browser IndexedDB and could be lost when moving a project to another browser/device.

### Audio playback bugfix batch (2026-11-27)
- Fixed the extra-audio clip `timeupdate` trim-out handler referencing an undefined variable (`track`); it now closes over the clip's actual track record.
- Clears outstanding delayed-start timers when resynchronizing extra audio playback, preventing stale scheduled starts from overlapping after timeline navigation/restarts.

### Cross-check and merge (2026-11-27, evening)
Merged the project's updates (groups, object layers, canvas presets, safe area, FPS 60, shortcuts, GIF aspect ratio, portable audio) with the earlier fixes. Changes made during the merge:
- Kept the **Actions** and **File** menus. The timeline and top bars no longer scroll off-screen on phones; the new Safe area and canvas-size controls were added to the File menu.
- Layer lock follows the layer across frames and is saved; locked layers also block Clear layer, Draw pose, rig and loop tween, and image import.
- Layer grouping: Ctrl/Cmd-click now also includes the layer you had selected, so two clicks are enough to group. New **Multi** button lets touch screens select several layers by tapping.
- Templates and the Stick rig are now centred on any canvas size (vertical, square) instead of sitting in the top-left.
- Restored the low-memory canvas size on old/low-memory devices (854 × 480 instead of 1280 × 720).
- Portable extra audio: both save formats (`audioTracks` and the older `extra`) load; backups include extra audio; WebM/MP4 export mixes extra tracks.
- Layer panel header no longer squeezes its buttons into a column.

### Fix: selection handles in the wrong place after a canvas-size change
- Cause: changing the canvas size (or opening a project with a different size) also resized the screen-space overlay canvas (`#ui`) to the artwork size, so handles, the pivot, the camera box and the ruler were drawn stretched and offset. The overlay now always follows the stage size (`sizeUI()`).

### Fix: Selection menu buttons (Duplicate / Delete / Place) did nothing
- Cause: the floating Selection bar lives inside the canvas area, and the canvas pointer handler treated a press on it as a press on the canvas, which placed the object and hid the bar before the button's click could run. The handler now ignores presses on the bar (as it already did for the options panel).
- Tested: Duplicate, Delete, Place and the panel Delete each act on the selection; Undo restores a deleted object.

### Stability pass (no new features)
- Fixed: "Select layer content" and Copy (with nothing selected) did nothing — two internal functions shared the name `layerBox`, so the loop-tween one replaced the selection one. Renamed the loop-tween helper.
- Fixed: Save / Export did nothing when the page is hosted outside the Claude viewer. Files now download through the normal browser download when the viewer's save service is not present.
- Fixed: the top bar collapsed Save/New into the File menu on ordinary desktop widths; the title now hides earlier so the bar fits.
- Fixed: "Import frames" threw an error when no video had been chosen.
- Removed the Group / Ungroup buttons from the selection bar (they only showed a message). Layer grouping still works from the Layers panel (Multi, then Group).
- Tested by script: draw/undo/redo, frames (add, duplicate, delete, multi-select ops), layers, clear, play, selection bar, all export types (PNG, GIF, ZIP, JSON, WebM), save then open round trip, all 11 templates, rig, camera, panels, 375px phone layout.

### Simpler phone / tablet layout
- On phones and tablets (portrait up to 820px wide) and on short landscape screens, the canvas now takes most of the screen. Tools sit in one scrolling row under the canvas (colour first), then a slim row of Play / Onion / Loop / Layers / Actions, then the frame strip.
- Layers, Options and Actions open as sheets only when you ask for them (Layers button, Options button, Actions menu) and close when you tap the canvas.
- FPS moved into the Actions menu; "Onion skin" button is now "Onion".
- Desktop layout unchanged.

### Frame menu
- Tap the selected frame again (or long-press / right-click any frame) to open a menu: Copy, Paste after, Duplicate, Add blank after, Hold longer/shorter, Move left/right, Effects, Select frames, Delete.
- Ctrl/Cmd+Shift+C and Ctrl/Cmd+Shift+V copy and paste a frame from the keyboard.
- Duplicating a frame now keeps its camera key.

### Object engine: nothing sticks together unless you group it
- Every pen stroke, line, rectangle, ellipse, fill, pasted selection and imported image is now its own object inside its layer. Touching strokes no longer merge.
- Select tool: tap an object to pick it (move, rotate, resize, delete, duplicate). Drag a box or draw a lasso to pick several: they move as a temporary group and separate again when placed.
- Group (selection bar) keeps several objects together until you press Ungroup. Select layer content picks every object on the layer.
- Eraser cuts through objects; Fill creates a separate fill object behind the lines.
- Tween, Loop tween, duplicate/copy/paste frame, save/open, export and undo/redo all carry objects.
- Old drawings (merged pixels) can still be selected; they become objects once placed. Options -> "Objects: On/Off" switches back to classic merging if you want it.
- Canvas size change flattens groups into single objects and clears undo history.

### Merged from the other copy (cross-check of TweenStudioProject-3)
- Autosave now fires after adding, duplicating, deleting and moving a frame, and after changing FPS.
- Frame hold changes (single frame and multi-select) can be undone.
- A cancelled touch (pointercancel, e.g. a palm or system gesture) rolls back the interrupted stroke, drag or lasso instead of finishing it.
- Layer opacity of 0% is kept when opening a project (it used to snap to 100%).
- Layer name double-click no longer selects text; tapping a layer name selects the layer cleanly.
- Duplicating several selected frames keeps their camera keys.
- That copy did not have the object engine; everything else in it matched this build.

## v22 — full audit
- Adding, deleting and moving layers can now be undone/redone.
- Ctrl/Shift/Multi-click on a layer name works again for multi-select.
- ~230 automated checks across tools, frames, layers, objects, tween, save/open, exports, effects and phone layouts all pass.

## v23 — Character studio
- FPS − / + buttons added; stepper buttons (FPS, Hold) no longer close the Actions menu.
- New Character panel: original coloured cartoon dad with body/colour/face sliders, 22 pose presets, saved poses, pose A→B tween, walk/run cycles, props and effects.
- New ready-made scene: walk in, turn on the radio, sit, pick a book and read, on your night-room picture (stick figure removed).

## v24 — icons and responsiveness
- Undo, Redo, Close, Play, prev/next, New, Save, Open, Fit, Import, Clear, Duplicate, Delete, Group, flips, frame/layer buttons and more are now icons (names kept as tooltips; menus show icon + name).
- File and Actions menus are icons too; desktop top bar no longer compacts needlessly.
- Projects dialog no longer runs off narrow screens; Options popup hidden by default on mid-size screens.

## v25 — memory management
- Imported images and video frames are downscaled (max 800 px long side, 560 on low-memory devices) and stored as objects instead of full-size canvases.
- Import limits now follow a memory budget for the device instead of a fixed 80 frames; the video dialog shows an estimate.
- Live project size estimate in the status line; warning when a project reaches 80% of the budget.
- Video file/element is released after import or when the dialog closes.

## v26 — Script to animation
- New Script panel: paste a JSON shot list and build the animation on the night room with your character (walk, run, say with lip movement, radio, sit, pick a book, read, poses, moods, emotes, props, exit).
- Ask Claude button writes the shot list from plain text when the studio is opened inside Claude.
- Dialogue timing sheet for adding audio. See SCRIPT-FORMAT.md.

## v27 — freeze fix
- Autosave re-encoded every layer of every frame as PNG on each save, which froze large projects for a second or more. Unchanged layers are now skipped (dirty tracking) and blank layers cost nothing.

## v28 - cross-check merge (resize safety + microphone)
- Merged: mobile memory limits and undo trimming, staged canvas resize, live microphone recording (Record while playing, 3 min / 32 MB cap, clip lands on the audio tracks at the current frame), pause/resume, hardened PNG/GIF/video export, project-load rollback and backup validation, audio optimiser, lip-sync memory guard, responsive refinements.
- Fixed: canvas resize used JSON cloning on object bitmaps, which broke every imported or character object (drawImage error). Bitmaps are now kept by reference.
- Fixed: Character and Rig panels overflowed the window bottom on desktop.
- Microphone works only on HTTPS or localhost, not inside the Claude artifact viewer; it fails with a clear message there.

## v29 - startup safety
- The last project is no longer auto-opened if it did not finish opening last time, or if it is large on a phone (over 60 frames). A fresh example loads with a message; open the project from Projects.
- Project loading yields to the browser every few frames and shows progress, so the page stays responsive.

## v30 - voice recording and video export
- Fixed: exported video dropped extra audio tracks (voice recordings). A timer overflow paused them immediately. Export now waits for each clip to load and clamps timers.
- Voice recordings are stored as WAV instead of WebM so they play, seek and export reliably.
- Microphone capture no longer applies echo cancellation, noise suppression or auto-gain, which could mute the voice while music played. Use headphones while recording.

## v31 - reliability pass
- New: a clear warning when the browser cannot save your work (storage full or blocked) instead of failing silently.
- Verified: random-action stress test (draw, frames, layers, undo/redo, save and reopen, with pixel-exact round trips) shows no errors; the 89-frame intro scene builds, plays and exports GIF, WebM and ZIP on an emulated phone; storage failures do not break editing.

## v32 - pinned live preview
- Character studio and Stick rig now keep a live preview of the figure pinned at the top of the panel. It stays visible while you scroll the sliders, including on phones where the panel covers the canvas.
- The stick rig panel gained its own preview, updated with every slider.

## v33 - colouring, outlines, groups, movable windows
- Fill tool now recolours: click any line, outline or filled area and just that part changes colour, as many times as you like (the new fill used to be hidden behind the old one). Clicking empty enclosed space still makes a new fill.
- A new fill is bonded to the outline it touches (they become one Shape group), so moving a filled circle moves the outline too.
- Object properties: Outline (colour + width) adds an outline around any selected object; shapes get a separate Fill colour (also a Fill colour box in the shape tool options). Colour now also works on groups and multi-selections.
- Selection: + Add button (or Shift/Ctrl-click) adds objects to the selection, then Group keeps them together; Ungroup separates them.
- Stick rig: Draw pose and Tween now create objects (movable, recolourable, outlinable) instead of flat pixels; added line colour, head colour and thickness.
- Character studio and Stick rig previews are now separate floating windows that stay visible while you use the sliders (also on phones). All floating panels and previews can be moved by dragging their title bar.

## v34 — merge of the "overall-check" file (2026-12-04)
- Base is now the overall-check build: text tool, outline styles (solid/dashed/dotted), corner radius, gradients, symmetry, stamp brush, in-app colour picker, layers toggle on phones, and in-place editing of placed characters and stick rigs.
- Shapes are single objects (fill and outline move together); tapping with Fill recolours the existing object, repeatedly.
- Ported from v30: voice recordings stored as WAV, mic echo/noise/gain filters off, export waits for audio metadata and clamps timers so voice tracks reach the exported video.
- Fixed: desktop layout overflowed the window by 50 px (layers panel cut off, top bar overlapped the tool rail).
- Fixed: the text editor closed the instant it opened (the opening click stole focus), so text could not be typed.
- Not carried over from v33 (replaced by the equivalents above): region recolour, "+ Add" selection button, movable windows (the new build has a hide/show preview instead).

## v34.1 (2026-12-04)
- Fixed: Character studio and Stick rig panels could not scroll on shorter windows, so only the first few controls (skin, hair, shirt, pants) were reachable. The panel now always fits the screen and its content scrolls, including after the panel has been dragged.
- Fixed: the "Editing placed character / stick rig" bar was unreadable in dark mode, and its Done/Cancel buttons were squeezed.

## v34.2 (2026-12-04)
- Fixed: onion skin did nothing on phones. The button looked on but the setting started off, so the ghost frames (drawings and characters) never showed until you tapped it twice. It now starts on everywhere and the button always matches.

## v34.3 (2026-12-04)
- Fixed: onion skin was invisible whenever the frame had a background (a room picture or a solid fill), because the ghost was drawn underneath it. The ghost now draws on top, and full-canvas background layers are left out of the ghost so it doesn't tint the whole scene.

## v34.4 (2026-12-04)
- Fixed: editing a placed character (or stick rig) after the project was saved and reopened reset it to the standing pose. The pose, look and rig data were not being written to saves. They are now saved and restored, so the editor opens on the pose the character really has. Characters saved by older versions have no stored pose; for those, the editor says so and starts from the studio's current settings.
