# Personal Image Studio — Stage 6 ONNX Runtime compatibility test

Upload all files in this package to the root of the existing GitHub Pages repository, replacing files with matching names. Keep the same website URL.

## What Stage 6 does
- Keeps the existing Create, Edit, Library, Device Check and Stages 2–5.
- Adds a tiny ONNX model (`tiny-add.onnx`) hosted with the app.
- Loads ONNX Runtime Web 1.22.0 from jsDelivr only after the user taps Run.
- Attempts the same tiny model with WebGPU, WebGL and WebAssembly CPU providers.
- Checks whether input 2.0 produces output 4.0.
- Does not download any diffusion model or access photos/prompts.

## Network/privacy note
The browser requests the ONNX Runtime JavaScript/WASM library from jsDelivr when the test starts. That contacts the CDN. The tiny ONNX test model is served by the user's GitHub Pages site. No photo, prompt or personal file is uploaded; inference runs in the browser. This stage is not fully offline on first run.

## Install from iPhone
1. Download and extract this ZIP in Files.
2. Open the existing GitHub repository.
3. Choose Add file → Upload files.
4. Open the extracted `stage3` folder and upload all files into the repository root, replacing matching files.
5. Commit the changes.
6. Open the same GitHub Pages URL. If the old version appears, close the Home Screen app, open the URL in Safari, refresh, then reopen the Home Screen app.

## Run
Open Device check → Stage 6 · ONNX Runtime compatibility → Run ONNX Runtime test. Send a screenshot of all five results.

## Interpretation
A passing provider confirms only that this tiny ONNX Add model can run through that provider. It does not establish that a large diffusion model will fit, that all required operators are supported, or that the iOS browser runtime is suitable for production.
