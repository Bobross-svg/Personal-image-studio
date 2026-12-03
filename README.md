# Personal Image Studio — Stage 3 local inference test

Upload all files in this package to the root of the existing GitHub Pages repository, replacing files with matching names. This update retains the Create, Edit, Library, Device Check, and Stage 2 GPU capacity test features.

## New in Stage 3
- A tiny neural-network model file (`tiny-model.json`) bundled with the site
- Fetches the model file from the same website origin
- Uploads the model weights to WebGPU storage and runs a two-layer dense neural-network forward pass with ReLU activation
- Runs the same calculation on the CPU and compares the outputs
- Reports local model loading, GPU execution and CPU/GPU agreement separately
- Service worker cache version updated and the tiny model included in the offline shell cache

## Update from iPhone
1. Download and extract the ZIP in the iPhone Files app.
2. Open the existing GitHub repository in Safari.
3. Choose Add file > Upload files.
4. Select all files extracted from this package and upload them to the repository root, replacing files with matching names.
5. Commit the changes.
6. Reopen the existing GitHub Pages address. If the old build remains visible, close the tab, reopen the address and refresh.

## Run the test
Open Device check, scroll to Stage 3 · Local model inference, and tap Run local inference test. Keep Safari open until it completes. A successful result means this tiny bundled model loaded and ran through WebGPU, and its output agreed with the CPU reference calculation.

## What this does and does not prove
This is a real but deliberately tiny neural-network inference test. It is not an image-generation model and does not create or edit images. Passing does not prove that a diffusion model, image encoder, or multi-gigabyte model will run in Safari. The model file is only a few hundred bytes. No photos or prompts are read or uploaded, and no external model provider is contacted. The model file is served from the same GitHub Pages site and is cached by the service worker for offline access after a successful visit.

## Device profile
Target: iPhone 17 Pro Max. Model storage target: up to 10 GB. Preferred quality profile: balanced.
