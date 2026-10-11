# FreelanceFlow AI

**Free AI-powered message enhancement for freelancers** - runs 100% locally with Ollama. No API costs, no subscriptions, no cloud dependency.

## Status

Last reviewed: October 2026 · release v2026.10

## Features

- Real-time message enhancement on Fiverr, Upwork, LinkedIn, Facebook, and Gmail
- Custom service profiles with hooks, upsells, and qualifying questions
- 6 professional tone presets (Professional, Friendly, Business, Calm, Upselling, Curious)
- Keyboard shortcut (Ctrl+Shift+E) for instant enhancement
- Draggable floating overlay UI
- 100% local processing - your messages never leave your computer

## Prerequisites

### 1. Install Ollama

Download and install Ollama from [ollama.com](https://ollama.com/download/windows)

### 2. Pull a Model

Open a terminal/command prompt and run:

```bash
# Recommended (fast, good quality)
ollama pull phi3

# Alternative (larger, better quality)
ollama pull mistral
```

### 3. Verify Ollama is Running

```bash
ollama run phi3 "Hello"
```

You should see a response. Ollama runs as a background service on `localhost:11434`.

## Installation

### Load the Extension in Chrome

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `freelanceflow-extension` folder
5. The extension icon should appear in your toolbar

### Generate Icons (Optional)

The extension needs PNG icons at 16x16, 48x48, and 128x128 pixels. You can:

1. Use any image editor to create icons
2. Save them as:
   - `assets/icons/icon16.png`
   - `assets/icons/icon48.png`
   - `assets/icons/icon128.png`

Or use online tools like [favicon.io](https://favicon.io/) to generate them.

## Usage

### On Supported Platforms

1. Go to Fiverr, Upwork, LinkedIn, Facebook Messenger, or Gmail
2. Click on any message input field
3. The FreelanceFlow overlay will appear
4. Type your message
5. Click **Enhance** or press `Ctrl+Shift+E`
6. Review the enhanced message
7. Click **Use This** to apply it

### Customizing Your Profile

1. Click the extension icon in the toolbar
2. Click **Full Settings** to open the side panel
3. Create or edit service profiles with:
   - Your services and skills
   - Unique value propositions
   - Upsell opportunities
   - Qualifying questions
   - Value hooks

### Tone Presets

- **Professional**: Formal but approachable
- **Friendly & Warm**: Conversational and personable
- **Business Developer**: Results and ROI focused
- **Calm & Reassuring**: Patient and trust-building
- **Subtle Upselling**: Value-focused upgrade suggestions
- **Question-Focused**: Qualifying and discovery

## Troubleshooting

### "Ollama not running" error

1. Make sure Ollama is installed
2. Check if Ollama service is running:
   ```bash
   ollama list
   ```
3. If not running, restart Ollama or your computer

### No models found

Pull a model:
```bash
ollama pull phi3
```

### Extension not detecting input fields

- Make sure you're on a supported platform
- Try refreshing the page
- Some pages use custom editors that may not be detected

### Slow response times

- Phi3 is the fastest model
- First request is slower (model loading)
- Subsequent requests are faster

## Privacy

FreelanceFlow AI is designed with privacy first:

- **No cloud processing**: All AI runs locally on your computer
- **No data collection**: We don't collect or store any of your messages
- **No API keys needed**: Uses free, local Ollama
- **Open source**: Inspect the code yourself

## Development

### Project Structure

```
freelanceflow-extension/
├── manifest.json              # Extension manifest
├── src/
│   ├── background/            # Service worker (Ollama communication)
│   ├── content/               # Content scripts (page injection)
│   ├── popup/                 # Extension popup UI
│   ├── sidepanel/             # Settings panel
│   └── shared/                # Shared modules
├── assets/
│   ├── icons/                 # Extension icons
│   └── styles/                # CSS styles
└── README.md
```

### Local Development

1. Make changes to the code
2. Go to `chrome://extensions`
3. Click the refresh button on the extension card
4. Test your changes

## Roadmap

- [ ] WebLLM support (browser-native AI, no Ollama needed)
- [ ] Message templates library
- [ ] Analytics dashboard (local only)
- [ ] More platform adapters
- [ ] Firefox support

## License

MIT License - Free to use, modify, and distribute.

## Support

- Report issues on [GitHub](https://github.com/waseemnasir2k26/freelanceflow-ai-extension/issues)
- Join our community discussions

---

Built with love for freelancers everywhere. No API costs. No subscriptions. Just better messages.


## Work with SkynetLabs

Built by [Waseem Nasir](https://www.skynetjoe.com/?utm_source=github&utm_medium=readme&utm_campaign=freelanceflow-ai-extension) at SkynetLabs — n8n + AI automation for small businesses.

- Hire on Fiverr: https://www.fiverr.com/agencies/skynetjoellc
- Hire on Upwork: https://www.upwork.com/freelancers/muhammadwaseemnasir
- Book a free call: https://calendly.com/skynetlabs/schedule-a-free-consultation
