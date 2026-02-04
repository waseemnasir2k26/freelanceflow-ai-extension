// FreelanceFlow AI - Popup Script

let currentBackend = 'ollama';
let status = null;

document.addEventListener('DOMContentLoaded', async () => {
  // Set version
  const manifest = chrome.runtime.getManifest();
  document.getElementById('version').textContent = `v${manifest.version}`;

  // Load current status
  await refreshStatus();

  // Load profiles
  await loadProfiles();

  // Load platform toggles
  await loadPlatformToggles();

  // Setup event listeners
  setupEventListeners();
});

async function refreshStatus() {
  try {
    status = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
    currentBackend = status.backend || 'ollama';

    // Update backend buttons
    updateBackendUI();

    // Update status display
    updateStatusDisplay();

    // Show/hide appropriate sections
    updateSections();
  } catch (error) {
    console.error('Failed to get status:', error);
    showError('Failed to connect to extension');
  }
}

function updateBackendUI() {
  // Update backend button active states
  document.querySelectorAll('.backend-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.backend === currentBackend);
  });
}

function updateStatusDisplay() {
  const statusIndicator = document.getElementById('status-indicator');
  const statusText = statusIndicator.querySelector('.status-text');
  const modelInfo = document.getElementById('model-info');

  if (currentBackend === 'ollama') {
    if (status.ollama.isConnected) {
      statusIndicator.classList.remove('disconnected');
      statusIndicator.classList.add('connected');
      statusText.textContent = 'Ollama Connected';
      modelInfo.textContent = `Model: ${status.ollama.currentModel || 'None'}`;
    } else {
      statusIndicator.classList.remove('connected');
      statusIndicator.classList.add('disconnected');
      statusText.textContent = 'Ollama Not Running';
      modelInfo.textContent = '';
    }
  } else if (currentBackend === 'openai') {
    if (status.openai.isConfigured) {
      statusIndicator.classList.remove('disconnected');
      statusIndicator.classList.add('connected');
      statusText.textContent = 'OpenAI Connected';
      modelInfo.textContent = `Model: ${status.openai.currentModel || 'gpt-4o-mini'}`;
    } else {
      statusIndicator.classList.remove('connected');
      statusIndicator.classList.add('disconnected');
      statusText.textContent = 'API Key Required';
      modelInfo.textContent = '';
    }
  }
}

function updateSections() {
  const ollamaNotConnected = document.getElementById('ollama-not-connected');
  const openaiConfig = document.getElementById('openai-config');
  const connectedInfo = document.getElementById('connected-info');

  // Hide all first
  ollamaNotConnected.style.display = 'none';
  openaiConfig.style.display = 'none';
  connectedInfo.style.display = 'none';

  if (currentBackend === 'ollama') {
    if (status.ollama.isConnected) {
      connectedInfo.style.display = 'block';
    } else {
      ollamaNotConnected.style.display = 'block';
    }
  } else if (currentBackend === 'openai') {
    if (status.openai.isConfigured) {
      connectedInfo.style.display = 'block';
    } else {
      openaiConfig.style.display = 'block';
    }
  }
}

async function loadProfiles() {
  const select = document.getElementById('default-profile');

  try {
    const profiles = await chrome.runtime.sendMessage({ type: 'GET_PROFILES' });
    const activeProfile = await chrome.runtime.sendMessage({ type: 'GET_ACTIVE_PROFILE' });

    select.innerHTML = profiles.map(p =>
      `<option value="${p.id}" ${p.id === activeProfile?.id ? 'selected' : ''}>${p.name}</option>`
    ).join('');
  } catch (error) {
    console.error('Failed to load profiles:', error);
    select.innerHTML = '<option value="">Error</option>';
  }
}

// Load platform toggle states from storage
async function loadPlatformToggles() {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_PLATFORM_SETTINGS' });
    const platformSettings = response.platformSettings || {};

    document.querySelectorAll('.toggle-switch input[data-platform]').forEach(toggle => {
      const platform = toggle.dataset.platform;
      // Default to true (enabled) if not explicitly set
      const isEnabled = platformSettings[platform] !== false;
      toggle.checked = isEnabled;

      // Update visual state of parent item
      const item = toggle.closest('.platform-toggle-item');
      if (item) {
        item.classList.toggle('disabled', !isEnabled);
      }
    });
  } catch (error) {
    console.error('Failed to load platform settings:', error);
  }
}

function setupEventListeners() {
  // Backend buttons
  document.querySelectorAll('.backend-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const backend = btn.dataset.backend;
      if (backend !== currentBackend) {
        await switchBackend(backend);
      }
    });
  });

  // Retry Ollama connection
  document.getElementById('retry-btn').addEventListener('click', async () => {
    const btn = document.getElementById('retry-btn');
    btn.textContent = 'Checking...';
    btn.disabled = true;

    await chrome.runtime.sendMessage({ type: 'CHECK_CONNECTION' });
    await refreshStatus();

    btn.textContent = 'Retry Connection';
    btn.disabled = false;
  });

  // Toggle API key visibility
  document.getElementById('toggle-key').addEventListener('click', () => {
    const input = document.getElementById('api-key-input');
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  // Save API key
  document.getElementById('save-api-key').addEventListener('click', saveApiKey);

  // Profile select
  document.getElementById('default-profile').addEventListener('change', async (e) => {
    await chrome.runtime.sendMessage({
      type: 'SET_ACTIVE_PROFILE',
      profileId: e.target.value
    });
  });

  // Tone select
  document.getElementById('default-tone').addEventListener('change', async (e) => {
    await chrome.storage.local.set({ activeToneId: e.target.value });
  });

  // Platform toggles
  document.querySelectorAll('.toggle-switch input[data-platform]').forEach(toggle => {
    toggle.addEventListener('change', async (e) => {
      const platform = e.target.dataset.platform;
      const enabled = e.target.checked;

      // Update visual state
      const item = e.target.closest('.platform-toggle-item');
      if (item) {
        item.classList.toggle('disabled', !enabled);
      }

      // Save to storage via service worker
      await chrome.runtime.sendMessage({
        type: 'SET_PLATFORM_ENABLED',
        platform: platform,
        enabled: enabled
      });

      // Notify any active content scripts on matching tabs
      notifyContentScripts(platform, enabled);
    });
  });

  // Open settings
  document.getElementById('open-settings').addEventListener('click', async (e) => {
    e.preventDefault();
    if (chrome.sidePanel) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      chrome.sidePanel.open({ tabId: tab.id });
    }
    window.close();
  });
}

// Notify content scripts when a platform toggle changes
async function notifyContentScripts(platform, enabled) {
  const platformDomains = {
    fiverr: 'fiverr.com',
    upwork: 'upwork.com',
    linkedin: 'linkedin.com',
    gmail: 'mail.google.com'
  };

  const domain = platformDomains[platform];
  if (!domain) return;

  try {
    const tabs = await chrome.tabs.query({ url: `*://*.${domain}/*` });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, {
        type: 'PLATFORM_TOGGLED',
        platform: platform,
        enabled: enabled
      }).catch(() => {
        // Tab might not have content script loaded, that's ok
      });
    }
  } catch (error) {
    // Silently fail - tab might not exist
  }
}

async function switchBackend(backend) {
  try {
    await chrome.runtime.sendMessage({ type: 'SET_BACKEND', backend });
    currentBackend = backend;
    await refreshStatus();
  } catch (error) {
    console.error('Failed to switch backend:', error);
    alert('Failed to switch backend: ' + error.message);
  }
}

async function saveApiKey() {
  const input = document.getElementById('api-key-input');
  const btn = document.getElementById('save-api-key');
  const apiKey = input.value.trim();

  if (!apiKey) {
    alert('Please enter an API key');
    return;
  }

  if (!apiKey.startsWith('sk-')) {
    alert('Invalid API key format. OpenAI keys start with "sk-"');
    return;
  }

  btn.textContent = 'Validating...';
  btn.disabled = true;

  try {
    // Validate first
    const validation = await chrome.runtime.sendMessage({
      type: 'VALIDATE_OPENAI_API_KEY',
      apiKey
    });

    if (!validation.valid) {
      alert('Invalid API key: ' + validation.error);
      btn.textContent = 'Save API Key';
      btn.disabled = false;
      return;
    }

    // Save if valid
    const result = await chrome.runtime.sendMessage({
      type: 'SET_OPENAI_API_KEY',
      apiKey
    });

    if (result.success) {
      input.value = '';
      await refreshStatus();
    } else {
      alert('Failed to save: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  } finally {
    btn.textContent = 'Save API Key';
    btn.disabled = false;
  }
}

function showError(message) {
  const statusIndicator = document.getElementById('status-indicator');
  const statusText = statusIndicator.querySelector('.status-text');
  statusIndicator.classList.add('disconnected');
  statusText.textContent = message;
}

// Load saved tone preference
(async () => {
  const result = await chrome.storage.local.get('activeToneId');
  if (result.activeToneId) {
    const select = document.getElementById('default-tone');
    if (select) select.value = result.activeToneId;
  }
})();
