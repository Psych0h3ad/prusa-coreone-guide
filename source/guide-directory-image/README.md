# CORE One+ directory image

`dist/assets/guide-directory/core-one-plus.webp` shows the assembled Classic CORE One+ from the front right. The directory can display it on its warm off-white background using the image's transparent edges. Intrinsic width and height are both 720 pixels.

## Editable source

`capture.mjs` contains the camera, framing, background passes, output dimensions and WebP encoding settings. `SCENE.json` identifies the page, viewer state, camera position and target, visible component groups and SHA-256 values of the files requested during the capture. The preferred model and renderer inputs are the editable project sources and display assets at release250 commit `5a99f7fd7e693cc5797d82df76116d5ae4cd0438`. The guide’s component notices accompany those files. [Release250 source tree](https://github.com/Psych0h3ad/prusa-coreone-guide/tree/5a99f7fd7e693cc5797d82df76116d5ae4cd0438) · [Image and component notices](NOTICES.md)

Run the recipe with Node.js, Git, Playwright Core 1.65.0 and a Chromium executable with WebGL support. The checkout must contain the release250 Git objects. Install `playwright-core` next to the script, or set `PLAYWRIGHT_CORE_PATH` to an existing installation. The last argument selects the output folder.

```sh
node capture.mjs /path/to/prusa-coreone-guide /path/to/chrome-headless-shell /path/to/output
```

1. Open the normal release250 Plus kit entry with the screw-fixed door and completed-model view. Step 983329 supplies the entry point. Select the model pane and wait for the viewer to finish assembling the full scene. The script serves the page and its dependencies from the pinned Git tree.
2. Keep the printer mounted, with the door closed, the scene lighting and part materials intact. Turn off the hotspots, operation arrows, floor and grid. Export the model canvas directly. The orange pillars and physical markings come from the displayed model. [Scene entry](https://psych0h3ad.github.io/prusa-coreone-guide/index.html?flow=build&step=983329&variant=screw&explore=1&view=model&lang=en)
3. Use a 29-degree perspective camera looking from the front right, slightly above the machine. Fit the camera against the drawn vertices of the visible printer meshes, with space for the feet, display and spool holder. The recipe records the final eye and look-at positions.
4. Render at 1440 × 1440 and downsample to 720 × 720. Render the same scene over warm white (`#f5f5f1`) and black, derive alpha coverage from the two passes, then encode WebP at quality 0.93. The output folder also receives a warm-white PNG reference and a scene receipt. Encoded bytes can vary across graphics implementations and encoder versions.
