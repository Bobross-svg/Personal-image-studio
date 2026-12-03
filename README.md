# Personal Image Studio — Stage 5 model readiness check

Upload all files in this package to the root of the existing GitHub Pages repository, replacing files with matching names. Keep the existing website URL.

## What Stage 5 does
- Keeps the previous Create, Edit, Library and Device Check features, including Stages 2–4.
- Checks access to public metadata for the candidate quantised Tiny SD ONNX repository.
- Checks browser-reported storage headroom against a 1 GB estimate.
- Checks the WebGPU maximum storage-buffer binding limit.
- Does not download model weights or upload photos/prompts.

The candidate is the quantised `tiny-sd-web-q4f16` variant listed at approximately 707 MB in the model repository. This is only a candidate: Safari/ONNX Runtime Web compatibility, actual peak memory and successful generation are not yet proven. Model licensing and use restrictions must be respected.

## Install from iPhone
1. Download and extract the ZIP in Files.
2. Open the existing GitHub repository.
3. Choose Add file → Upload files.
4. Open the extracted `stage3` folder and upload all files into the repository root, replacing files with matching names.
5. Commit the changes.
6. Reopen the same GitHub Pages URL. If the old version remains, close the Home Screen app, open the URL in Safari, refresh, then reopen the Home Screen app.

## Run
Open Device check → Stage 5 · Real model readiness check → Run model readiness check. Send a screenshot of all three results.
