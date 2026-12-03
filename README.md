# Personal Image Studio — iPhone PWA prototype

This is a mobile-first Progressive Web App shell designed to be opened in Safari and added to the iPhone Home Screen.

## Included
- Create / Edit / Library screens
- Prompt fields for generation and editing
- Local prompt history using browser localStorage
- Photo picker
- Basic brightness, contrast and saturation adjustment
- Export adjusted photo as PNG
- Service worker app-shell caching after first successful online load

## Honest status
This is not yet an AI image generator or AI prompt editor. Those buttons save prompts and explain that the on-device model is not integrated. The quick photo adjustments work locally in the browser.

## Install on iPhone
A PWA must be served from an HTTPS website for service workers and reliable Add to Home Screen installation. Upload these files to an HTTPS static host, open the site in Safari, tap Share, then Add to Home Screen. After the first successful load, the app shell can open offline; model inference is not included yet.

## 10 GB / balanced model plan
A 10 GB budget is a ceiling, not a promise that every model combination will fit. The eventual model selection should prioritize a compact quantized text-to-image model and a compatible inpainting model, then measure actual download size, RAM use, speed and heat on the specific iPhone. Browser-based local inference may be more constrained than a native Core ML app. Keep several GB free for iOS and working memory.

## Privacy
Prompts are stored in this browser on this device. Photo processing in this prototype is local. Once hosted, the static website host will receive ordinary page requests; no photos or prompts are sent to it by this prototype. Future model downloads will require a source and license review.
