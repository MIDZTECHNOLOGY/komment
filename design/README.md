# Design handoff

The Canva reference was interpreted as 34 portrait artboards at 390 × 844. The first Canva page contains three map variants. The remaining pages cover creation, sign-in, verification, membership, voting and settings.

## Import into Figma

1. In Figma's file browser, choose **Create new → Import**.
2. Select `komment-for-figma.sketch` and complete the import.
3. Open the imported Design file and check the typography and artboard layout.

The file was generated locally, round-trip checked, and imported into [komment · Campus app screens](https://www.figma.com/design/6njbXzmls2FQRpSsFdp92n/komment-Campus-app-screens) in Figma.

## Figma Desktop alternative

The `figma-plugin` folder contains a local plugin that creates editable Figma frames, text and vectors. In Figma Desktop, open a design, then choose **Plugins → Development → Import new plugin from manifest** and select `figma-plugin/manifest.json`. Run **komment Canva handoff** from the Development menu.

If Figma requires an assigned plugin ID, create a new development plugin in Figma and replace its generated `code.js` with the provided one. Keep Figma's generated manifest.

## Regenerate

From the project root, run `npm.cmd run design:build`. The command rebuilds the Sketch file, individual SVGs, SVG board and plugin from `frames.js`. The source uses the same colour tokens as the app.
