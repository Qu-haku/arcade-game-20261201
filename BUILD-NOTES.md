# ORBITBREAKER build notes

The game uses Canvas 2D, fixed 60 Hz simulation, swept projectile collisions, and prewarmed pools. The planet, ships, trails, and audio are procedural. Ten waves introduce each enemy in isolation before mixing the fleet. The pressure values in `game/src/config.js` are pacing targets. A full playthrough at production difficulty and the effective firepower ratios still need validation.

## Test results

- Scripted keyboard and pointer events drove the real input handlers and simulation under Node with a Canvas API stub. The run reached wave 2 normally with a score of 1,500. Controlled encounters verified player-shot kills against Drifter, Dart, Shielder, Splitter, and Sniper.
- Three collisions consumed three lives and showed the final score. Pressing R restarted in the same input event. A separate core-loss check confirmed same-event restart by clicking the button.
- Controlled encounters at reduced boss HP exercised both boss kills and the wave 10 victory transition. Seeded states exposed the expected HUD, sweep warning, results, and title text through the Canvas API stub.

Run the simulation checks with `node --experimental-vm-modules scripts/smoke.mjs`. Pass a quoted query such as `'?shot=cover&seed=1'` to check a staged state.

## Browser and submission status

The execution sandbox denied the local HTTP bind and Chrome aborted before navigation on restricted socket calls. Browser play, visual review, and the four JPEGs remain pending. The actual packaging command stops at the missing screenshots. Two runs against a disposable packaging fixture produced byte-identical output, and every JavaScript module passed `node --check`.

The local capture helper reads `shots.json` and asks Chrome to capture each canvas at 1280×800. The optional flag also writes PNGs for visual inspection.

```sh
node scripts/capture-shots.mjs "$HOME/workspace/makefun/household-budget/.tools/chrome-linux64/chrome" --png
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```
