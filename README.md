# Personal Image Studio — Stage 4 iterative denoising pipeline test

Upload all files in this package to the root of the existing GitHub Pages repository, replacing files with matching names. This update retains Create, Edit, Library, Device Check, Stage 2 GPU capacity testing and Stage 3 local neural-network inference.

## New in Stage 4
- Runs a 64 × 64 generated noise field through WebGPU.
- Executes 24 iterative GPU refinement passes using two alternating buffers.
- Reads the result back, checks for finite values, and displays a small preview.
- Allows the preview to be saved as a PNG.
- No user photos, prompts, model downloads, or external inference services are involved.

## Important technical distinction
This is a sampler-pipeline mechanics test, not a trained diffusion model. Its refinement operation is a simple fixed neighbourhood-smoothing calculation, not a learned denoiser. The abstract output is not AI-generated artwork. Passing verifies repeated GPU compute, buffer alternation, readback and preview conversion only. It does not establish compatibility with a real diffusion model or production image generation.

## Update from iPhone
1. Download and extract the ZIP in the iPhone Files app.
2. Open the existing GitHub repository in Safari.
3. Choose Add file > Upload files.
4. Select all files inside the extracted `stage3` folder and upload them to the repository root, replacing files with matching names.
5. Commit the changes.
6. Reopen the existing GitHub Pages address. If the old build remains visible, close the tab, reopen the address and refresh.

## Run the test
Open Device check, scroll to Stage 4 · Iterative denoising pipeline, and tap Run denoising pipeline test. Keep Safari open until it completes. If successful, a 64 × 64 abstract preview appears and can be saved.

The service worker cache version is updated so the new app shell can replace the previous cached build.
