// FreelanceFlow AI - Settings Management

// Backend options
export const BACKENDS = {
  ollama: {
    id: 'ollama',
    name: 'Ollama (Local)',
    description: 'Free, runs locally on your computer',
    requiresApiKey: false
  },
  openai: {
    id: 'openai',
    name: 'OpenAI API',
    description: 'Cloud-based, requires API key',
    requiresApiKey: true
  }
};

// Default settings
export const DEFAULT_SETTINGS = {
  backend: 'ollama',
  activeProfileId: 'web-dev',
  activeToneId: 'professional',
  showOverlay: true,
  autoEnhance: false,
  openaiApiKey: '',
  openaiModel: 'gpt-4o-mini',
  ollamaModel: null
};

// Load all settings
export async function loadSettings() {
  const result = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  return { ...DEFAULT_SETTINGS, ...result };
}

// Save settings
export async function saveSettings(settings) {
  await chrome.storage.local.set(settings);
}

// Get current backend
export async function getCurrentBackend() {
  const { backend } = await chrome.storage.local.get('backend');
  return backend || 'ollama';
}

// Set current backend
export async function setCurrentBackend(backendId) {
  await chrome.storage.local.set({ backend: backendId });
}

// Mask API key for display
export function maskApiKey(apiKey) {
  if (!apiKey || apiKey.length < 10) return '••••••••';
  return apiKey.substring(0, 7) + '••••••••' + apiKey.substring(apiKey.length - 4);
}
