# Test report

- JavaScript syntax check: PASS (extracted script validated with Node `--check`).
- Runtime interaction testing in a browser: NOT performed in this checkpoint.
- Selection radius mitigation: source change confirmed; visual behavior still requires browser testing with touching, near-touching and separated shapes.
- Group/Ungroup: NOT implemented yet; requires a persistent independent object model.

- JavaScript syntax validation: passed (`node --check`). Selection algorithm update: 4-neighbor connectivity to avoid diagonal merging. Browser interaction tests not performed.

### Latest build: layer locking
- [x] JavaScript syntax validation (`node --check`) passed.
- [ ] Browser/UI interaction testing pending.
- Layer lock UI and guards added for drawing, selection lifting, layer-content selection, and paste.

- Syntax check after layer-lock autosave patch: `node --check` passed.
- GitHub update attempt: blocked by `403 Resource not accessible by integration`; remote remains unchanged.

### Multi-track audio checkpoint
- JavaScript syntax validation: PASS (`node --check`).
- Multi-track controls, per-track preview/volume/start offset/remove, local persistence and playback hooks added.
- Responsive phone panel CSS added.
- Real mobile/browser interaction testing: NOT performed in this environment.

### Multi-audio follow-up
- `node --check` on extracted JavaScript: PASS.
- Chromium executable present; automated real-device/mobile interaction testing has not been completed.
- Reviewed multi-track playback scheduling, trim boundaries, persistence fields, and responsive CSS.


## Responsive update validation
- Inline JavaScript syntax checked with Node.
- CSS mobile breakpoints added for 600px, 360px, and compact landscape heights.
- Live device/browser testing not performed; touch behavior still requires real-device verification.

### Object selection/deletion patch (2026-11-27)
- `node --check` passed for the extracted JavaScript.
- Delete button now discards the active floating selection rather than restoring it (previous behavior effectively cancelled the lift).
- Selection changed to color-family flood fill for single-point selection. Touching same-colour objects may still merge; this raster-based interim selection does not yet provide true independent object IDs.
- Marquee path updated to use marquee sampled pixels.
- Live browser interaction test remains outstanding.

### Object metadata groundwork
- JavaScript syntax check passed after adding floating-selection object IDs and editable names.
- Full independent-object persistence, hierarchy/grouping, marquee isolation and live browser/device testing remain outstanding.

### Duplicate selection control (latest)
- Added a Duplicate button to selected-object properties.
- Duplicate commits the original selected content, snapshots the layer for undo, and creates a shifted floating copy named with a "copy" suffix.
- `node --check` passed for extracted script. Live browser/device test not performed.

### Selection precision patch (2026-11-27)
- JavaScript syntax check: PASS (`node --check` on extracted script).
- Multi-seed selection mask marked exact; lift skips neighboring-pixel expansion for exact masks.
- Manual browser/device interaction test: NOT PERFORMED.

## Context action bar and wheel routing patch
- JavaScript syntax validation (`node --check`) passed.
- Context action bar added for active floating selection.
- Group and Ungroup controls are currently informational placeholders until persistent object/group architecture is implemented.
- Wheel input over horizontal-only overflow surfaces now scrolls those surfaces horizontally; vertical overflow surfaces retain vertical scrolling and overscroll containment.
- Live browser and hardware wheel testing remain outstanding.

## Object separation patch (Nov 27, 2026)
- JS extracted from latest HTML and passed `node --check`.
- Manual click/marquee selection code now promotes extracted floating artwork to a new persistent object layer on the active frame.
- Runtime/browser testing remains outstanding. Group/ungroup and multi-object manipulation are not implemented by this patch.

## 2026-11-27 layer grouping patch
- JavaScript syntax check (`node --check`): passed.
- Added Ctrl/Cmd/Shift-click layer multi-selection, Group/Ungroup controls, and persistent group metadata in JSON.
- Interactive browser test: not completed. Group semantics currently label layers with group metadata; composite group transforms/hierarchy collapsing are not implemented.


### Object-layer picking refinement
- Static review confirms selection branch now chooses full-layer alpha mask for object-marked layers. Browser interaction testing not performed.


## 2026-11-27 — Group undo and wheel-routing pass
- [x] JavaScript syntax check (`node --check`) passed.
- [x] Group/Ungroup metadata operations connected to undo/redo stack (code inspection).
- [x] Wheel routing includes vertical panel consumption, horizontal overflow conversion and Shift-wheel pan (code inspection).
- [ ] Interactive browser smoke test: pending.
- [ ] Regression test: drawing, timeline, audio, export, selection and project load/save not yet comprehensively tested.

## 2026-11-27 — Group selection behaviour verification
- [x] Extracted JavaScript syntax check (`node --check`): PASS.
- [x] Static inspection of group-member selection handler: PASS.
- [ ] Live browser interaction: NOT VERIFIED. Local Chromium navigation was blocked with `ERR_BLOCKED_BY_ADMINISTRATOR` when attempting localhost.
- [ ] Regression tests for canvas transforms, drawing, audio and export: outstanding.

## 2026-11-27 Canvas size feature
- Added 1280 × 720 YouTube as the new default canvas dimensions.
- Added presets: 1920 × 1080, 1080 × 1920, 1080 × 1080, 1080 × 1350, 2048 × 2048, and custom dimensions.
- Resizing scales each existing frame/layer to the new dimensions and updates canvas display surfaces; project JSON includes width/height and restores them.
- `node --check` on script extracted from the latest HTML passed.
- Live browser testing remains blocked by Chromium localhost navigation policy; resizing, drawing, playback, and export have not been visually verified.

### Canvas resize choice patch
- JavaScript syntax check passed after adding the resize mode choice (scale vs center-preserve).
- Browser interaction testing remains blocked in the current environment; the resize prompts and visual results are not yet confirmed live.

### Safe-area guides patch
- JavaScript syntax check: passed (`node --check`).
- Toggle and rendering logic inspected; interactive browser verification remains blocked in the prior local-browser smoke-test environment.


### Playback-rate range patch
- Source check: FPS slider maximum updated to 60 and tooltip clarified.
- JavaScript syntax verification pending in this patch cycle; live playback/export testing remains pending.

### Timeline keyboard-navigation patch
- Added Page Up / Page Down ten-frame navigation and Home / End first-last frame navigation.
- JavaScript syntax check (`node --check`) passed on the extracted script.
- Interactive browser regression validation remains outstanding.

### Timeline frame shortcut patch
- Extracted JavaScript syntax check: PASS (`node --check`).
- ZIP archive integrity check: PASS (`unzip -t`).
- Browser interaction test: NOT RUN; prior Chromium local-host navigation was blocked by the environment (`ERR_BLOCKED_BY_ADMINISTRATOR`).

### GIF aspect ratio patch
- Extracted JavaScript syntax check: PASS (`node --check`).
- ZIP integrity check: PASS (`unzip -t`).
- Code-level inspection: GIF output dimensions are derived proportionally from source canvas dimensions, with the longest edge capped at 640px.
- Interactive GIF export playback/visual inspection: NOT RUN; local browser navigation remains blocked in this environment.

### Latest batch checks
- JavaScript syntax check (`node --check` on extracted inline script): passed.
- Main HTML and project HTML synchronization: passed.
- ZIP integrity (`unzip -t`): passed.
- Project-file FPS loading change and custom canvas-size validation: source-level review only; interactive browser test remains unavailable in this environment.


### Portable audio track export/import patch
- Inline JavaScript syntax validation: PASS (`node --check` on extracted script).
- HTML copies synchronized: PASS.
- Portable audio-track serialization and import hydration: implemented, but not exercised in live browser playback/import tests in this environment.

### Audio playback bugfix checks (2026-11-27)
- JavaScript extracted from standalone HTML: `node --check` passed.
- Standalone HTML matches project index and backup byte-for-byte.
- Static inspection confirms the clip trim-out handler closes over its track record and playback resync clears prior delay timers.
- Live browser/audio-device playback remains unverified in this environment.

### Cross-check and merge (2026-11-27, evening) — automated browser tests (Chromium, 1366/1024/768/375 px)
- PASS: syntax; no page errors while drawing, Shift-lines, shapes, object properties, frame add/duplicate/select, templates, play, loop tween, rig, camera, layer lock, canvas presets, safe area, effects, save, Projects.
- PASS: layer group/ungroup with undo; locked layer blocks drawing and carries to new frames; saved project keeps size, frames and lock; reload keeps a 1080 × 1920 project, template frames and an extra audio clip.
- PASS: no page-wide or top-bar horizontal overflow at 375 px; bottom bar scrolls about 62 px.
- FIXED during testing: grouping needed a pointer-only workaround; top bar overflowed 279 px on phones; templates were not centred on non-16:9 canvases; low-memory canvas size had been removed.
- NOT TESTED: audible playback/mixing, MP4 export, real iPhone/Android, video import, very large projects.

## v31 reliability pass
- Stress test (seeded random actions, 50 steps x 2 seeds, round trip checks): pass, no page errors, mass undo/redo clean.
- Phone emulation (Pixel 5): intro scene 89 frames at 640x360 builds in about 4 s, GIF 3 s, ZIP 3 s, WebM 30 s, heap 86 MB, no long tasks over 500 ms.
- Storage failure modes (IndexedDB blocked, quota exceeded, localStorage blocked): editing continues; user is warned that work is not saved.
- Known gaps: no real-device audio check, MP4 untested in this environment, two tiny-screen layout checks at 320x568 and 568x320.

## v33
- Recolour twice, thin-line recolour, outline recolour, fill+outline move as one, group/ungroup, add-to-selection, outline button, multi-select recolour, stick rig object + tween: all checked by script. Regression suites a1-a7, c3, c4, s2, m3 and a seeded fuzz run pass.

## v34 (overall-check merge), Chromium automated tests
- PASS: ellipse + Fill recoloured three times; outline moves with the fill; pen-drawn box filled white then moved as one object; thin line recoloured twice; redo works; autosave survives reload; text tool places text on desktop.
- PASS: seeded random-action fuzz (3 desktop seeds x 260 steps, 2 phone seeds x 120 steps): no page errors or crashes.
- Note: after moving an object, the first Undo returns it to its original place as a selected (floating) object and the second Undo clears the selection step. This is by design in the new build.
- Not tested: real-device audio/mic, MP4 export, text tool on a real phone keyboard, character/rig in-place edit beyond load without errors.
