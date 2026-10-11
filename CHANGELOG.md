# Changelog

All notable changes to this project are documented in this file.

## [2026.10] - 2026-10-12

- freelanceflow-ai-extension is a public MIT-licensed Manifest V3 Chrome extension (v1.0.0) that rewrites freelancer messages on Fiverr, Upwork, LinkedIn and Gmail using local Ollama, with an optional OpenAI path.
- State: no commits since the 2026.09 release (2026-09-16); last functional change was the MIT license commit on 2026-07-26. Extension code and manifest were not touched.
- Reviewed October 2026: README, commit history and external links. The Support section linked to https://github.com/freelanceflow-ai/extension/issues, which returns 404; it now points to this repo's issues page. ollama.com and favicon.io links return 200.
- Known gaps: not on the Chrome Web Store (loaded unpacked); no build step, tests or CI; README roadmap items are still unchecked; manifest.json version stays 1.0.0 because it is outside the doc-only release file set.

## [2026.09] - 2026-09-16

- Maintenance review of freelanceflow-ai-extension — "FreelanceFlow AI", a Chrome extension that rewrites and enhances freelancer messages in-page, running locally against Ollama (with an optional OpenAI path).
- Status: Manifest V3 extension at version 1.0.0 with a background service worker, a content script injected on Fiverr, Upwork, LinkedIn and Gmail, a popup and a side panel. Shared modules cover the Ollama and OpenAI clients, service profiles, tone presets and settings. Host permissions include `localhost:11434` for Ollama. MIT licensed.
- Reviewed September 2026: documentation refreshed, changelog started, and the repo versioned as v2026.09. No extension code, permissions or manifest entries were changed.
- Known gaps: no CHANGELOG before this release; no package.json, build step or bundler, so the extension is loaded unpacked and is not published to the Chrome Web Store; no tests or CI workflow; the README roadmap items (WebLLM, template library, analytics, more platform adapters, Firefox support) are all still unchecked.
- Version note: the only version field is in `manifest.json`, which is outside the release tooling's allowed file set, so the extension version stays at 1.0.0 and was not bumped this release.
