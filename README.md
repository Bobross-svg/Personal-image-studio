# Personal Image Studio — Stage 7: first trained model component

Upload every file in this package's `stage3` folder to the root of the existing GitHub Pages repository, replacing matching files. Keep the same URL.

## What it does
- Retains the Create, Edit, Library and Device Check tabs and Stages 2–6.
- On explicit button press, downloads the Tiny SD q4f16 text encoder ONNX graph from Hugging Face (approximately 69.6 MB).
- Stores the downloaded bytes in IndexedDB on this browser origin.
- Loads ONNX Runtime Web 1.22.0 from jsDelivr if it is not already loaded.
- Attempts to create a real ONNX Runtime session using the WebGPU execution provider.
- Reports graph input names if available. It does not run text encoding or generate an image yet.

## Network and privacy
The model file is downloaded from Hugging Face and the runtime JavaScript/WASM may be fetched from jsDelivr. This means those providers receive normal network requests, including your IP address and requested file URLs. No photos, prompts, or personal files are uploaded. The model bytes are stored in this browser's IndexedDB. The test is not fully offline on first run.

## Safety
The download is limited to 100 MB and only starts after tapping the Stage 7 button. Keep the app open on Wi-Fi. If the model downloads but graph loading fails, the file remains cached locally; do not repeatedly download it.

## Install from iPhone
1. Download and extract this ZIP in Files.
2. Open your existing GitHub repository.
3. Choose Add file → Upload files.
4. Open the extracted `stage3` folder and upload all files into the repository root, replacing matching files.
5. Commit changes.
6. Open the same Home Screen app. If the new section is missing, close it, open the URL in Safari, refresh, then reopen the Home Screen app.

## Run
Device check → Stage 7 · First trained model component → Download and test text encoder. Send a screenshot of all five rows.

## Model source and licence
`cursedhelm/aderpy-deepdreamer-onnx`, `tiny-sd-web-q4f16/text_encoder/model.onnx`, based on `segmind/tiny-sd`. Model repository identifies the quantised variant as 4-bit weights with FP16 execution and approximately 707 MB total across all components; the text-encoder folder is approximately 69.6 MB. Licence: CreativeML Open RAIL-M. Review the licence and restrictions before use or redistribution.

## Interpretation
A successful session creation proves only that this text-encoder graph can be loaded into an ONNX Runtime WebGPU session. It does not prove successful text encoding, UNet denoising, VAE decoding, or complete text-to-image generation.
