# Changelog

All notable changes to this project are documented in this file.

## [2026.09] - 2026-09-16

- Maintenance review of freelanceflow-ai-extension — "FreelanceFlow AI", a Chrome extension that rewrites and enhances freelancer messages in-page, running locally against Ollama (with an optional OpenAI path).
- Status: Manifest V3 extension at version 1.0.0 with a background service worker, a content script injected on Fiverr, Upwork, LinkedIn and Gmail, a popup and a side panel. Shared modules cover the Ollama and OpenAI clients, service profiles, tone presets and settings. Host permissions include `localhost:11434` for Ollama. MIT licensed.
- Reviewed September 2026: documentation refreshed, changelog started, and the repo versioned as v2026.09. No extension code, permissions or manifest entries were changed.
- Known gaps: no CHANGELOG before this release; no package.json, build step or bundler, so the extension is loaded unpacked and is not published to the Chrome Web Store; no tests or CI workflow; the README roadmap items (WebLLM, template library, analytics, more platform adapters, Firefox support) are all still unchecked.
- Version note: the only version field is in `manifest.json`, which is outside the release tooling's allowed file set, so the extension version stays at 1.0.0 and was not bumped this release.
