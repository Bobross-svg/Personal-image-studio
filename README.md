# Personal Image Studio — iPhone diagnostic build

Upload these files to the root of the existing GitHub Pages repository, replacing the old files.

## New in this build
- Stage 2 GPU capacity test: sequential 8 / 16 / 32 / 64 MB buffer allocation, clear and readback checks
- Reports GPU buffer limits and per-stage timings
- Device Check tab
- WebGPU API availability test
- GPU adapter request
- Small WebGPU compute shader and buffer readback test
- IndexedDB test
- Storage quota / usage estimate
- Persistent storage request
- Previous Create, Edit, prompt-history and basic photo adjustment screens retained

## How to update GitHub Pages from iPhone
In your repository, choose Add file > Upload files. Select all files from this package, upload them to the repository root, and commit the changes. GitHub will replace files with matching names. Then reopen the website in Safari and refresh. If an old version remains cached, close the tab, reopen the site and refresh; the new service worker cache is versioned.

## Limits
This is a diagnostic build, not an AI model runtime. Stage 2 tests GPU buffer allocation and readback at up to 64 MB per stage; it does not measure total RAM, load neural-network weights, or establish that a multi-gigabyte diffusion model will fit in Safari's process memory or run efficiently. Storage quota is browser-reported and may be subject to eviction. The diagnostic does not download model weights or send photos/prompts to a server.

## Device profile
Target: iPhone 17 Pro Max. Model storage target: up to 10 GB. Quality preference: balanced.
