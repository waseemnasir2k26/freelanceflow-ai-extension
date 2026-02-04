// FreelanceFlow AI - Side Panel Script

let profiles = [];
let activeProfileId = null;
let currentBackend = 'ollama';
let status = null;

document.addEventListener('DOMContentLoaded', async () => {
  // Set version
  const manifest = chrome.runtime.getManifest();
  document.getElementById('sp-version').textContent = manifest.version;

  // Load initial data
  await refreshStatus();
  await loadProfiles();

  // Setup event listeners
  setupEventListeners();
});

// Refresh status and update UI
async function refreshStatus() {
  try {
    status = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
    currentBackend = status.backend || 'ollama';

    updateBackendUI();
    await loadOllamaModels();
    updateOpenAIModel();
  } catch (error) {
    console.error('Failed to get status:', error);
  }
}

// Update backend cards UI
function updateBackendUI() {
  // Update card active states
  document.querySelectorAll('.backend-card').forEach(card => {
    card.classList.toggle('active', card.dataset.backend === currentBackend);
  });

  // Update Ollama status
  const ollamaBadge = document.getElementById('ollama-status-badge');
  if (status.ollama.isConnected) {
    ollamaBadge.textContent = 'Connected';
    ollamaBadge.className = 'status-badge connected';
  } else {
    ollamaBadge.textContent = 'Not Running';
    ollamaBadge.className = 'status-badge disconnected';
  }

  // Update OpenAI status
  const openaiBadge = document.getElementById('openai-status-badge');
  if (status.openai.isConfigured) {
    openaiBadge.textContent = 'Configured';
    openaiBadge.className = 'status-badge connected';
  } else {
    openaiBadge.textContent = 'Not Configured';
    openaiBadge.className = 'status-badge pending';
  }
}

// Load Ollama models
async function loadOllamaModels() {
  const select = document.getElementById('ollama-model-select');

  if (!status.ollama.isConnected) {
    select.innerHTML = '<option value="">Ollama not running</option>';
    return;
  }

  try {
    const models = await chrome.runtime.sendMessage({ type: 'GET_OLLAMA_MODELS' });

    if (models && models.length > 0) {
      select.innerHTML = models.map(m =>
        `<option value="${m.name}" ${m.name === status.ollama.currentModel ? 'selected' : ''}>${m.name}</option>`
      ).join('');
    } else {
      select.innerHTML = '<option value="">No models - run: ollama pull phi3</option>';
    }
  } catch (error) {
    select.innerHTML = '<option value="">Error loading models</option>';
  }
}

// Update OpenAI model selection
function updateOpenAIModel() {
  const select = document.getElementById('openai-model-select');
  if (status.openai.currentModel) {
    select.value = status.openai.currentModel;
  }
}

// Load profiles
async function loadProfiles() {
  try {
    profiles = await chrome.runtime.sendMessage({ type: 'GET_PROFILES' });
    const activeProfile = await chrome.runtime.sendMessage({ type: 'GET_ACTIVE_PROFILE' });
    activeProfileId = activeProfile?.id;

    renderProfiles();
    updateTestProfileSelect();
  } catch (error) {
    console.error('Failed to load profiles:', error);
  }
}

// Render profile list
function renderProfiles() {
  const container = document.getElementById('profile-list');

  container.innerHTML = profiles.map(p => `
    <div class="profile-item ${p.id === activeProfileId ? 'active' : ''}" data-id="${p.id}">
      <div class="profile-info">
        <div class="profile-name">${escapeHtml(p.name)}</div>
        <div class="profile-description">${escapeHtml(p.description || 'No description')}</div>
      </div>
      <div class="profile-actions">
        <button class="profile-btn edit" data-id="${p.id}" title="Edit">Edit</button>
        <button class="profile-btn delete" data-id="${p.id}" title="Delete">Del</button>
      </div>
    </div>
  `).join('');

  // Add click handlers
  container.querySelectorAll('.profile-item').forEach(item => {
    item.addEventListener('click', async (e) => {
      if (e.target.classList.contains('profile-btn')) return;

      const id = item.dataset.id;
      await chrome.runtime.sendMessage({ type: 'SET_ACTIVE_PROFILE', profileId: id });
      activeProfileId = id;
      renderProfiles();
    });
  });

  // Edit buttons
  container.querySelectorAll('.profile-btn.edit').forEach(btn => {
    btn.addEventListener('click', () => openProfileEditor(btn.dataset.id));
  });

  // Delete buttons
  container.querySelectorAll('.profile-btn.delete').forEach(btn => {
    btn.addEventListener('click', () => deleteProfile(btn.dataset.id));
  });
}

// Update test profile select
function updateTestProfileSelect() {
  const select = document.getElementById('test-profile');
  select.innerHTML = profiles.map(p =>
    `<option value="${p.id}" ${p.id === activeProfileId ? 'selected' : ''}>${p.name}</option>`
  ).join('');
}

// Open profile editor
function openProfileEditor(profileId = null) {
  const modal = document.getElementById('profile-modal');
  const form = document.getElementById('profile-form');
  const title = document.getElementById('modal-title');

  form.reset();
  document.getElementById('profile-id').value = '';

  if (profileId) {
    const profile = profiles.find(p => p.id === profileId);
    if (profile) {
      title.textContent = 'Edit Profile';
      document.getElementById('profile-id').value = profile.id;
      document.getElementById('profile-name').value = profile.name || '';
      document.getElementById('profile-description').value = profile.description || '';
      document.getElementById('profile-skills').value = (profile.skills || []).join(', ');
      document.getElementById('profile-value').value = profile.uniqueValue || '';
      document.getElementById('profile-upsells').value = (profile.upsellServices || []).join(', ');
      document.getElementById('profile-questions').value = (profile.qualifyingQuestions || []).join('\n');
      document.getElementById('profile-hooks').value = (profile.hooks || []).join('\n');
    }
  } else {
    title.textContent = 'New Profile';
  }

  modal.style.display = 'flex';
}

// Close profile editor
function closeProfileEditor() {
  document.getElementById('profile-modal').style.display = 'none';
}

// Save profile
async function saveProfile(e) {
  e.preventDefault();

  const id = document.getElementById('profile-id').value || `custom-${Date.now()}`;
  const name = document.getElementById('profile-name').value.trim();

  if (!name) {
    alert('Please enter a service name');
    return;
  }

  const profile = {
    id,
    name,
    description: document.getElementById('profile-description').value.trim(),
    skills: document.getElementById('profile-skills').value.split(',').map(s => s.trim()).filter(Boolean),
    uniqueValue: document.getElementById('profile-value').value.trim(),
    typicalProjects: [],
    upsellServices: document.getElementById('profile-upsells').value.split(',').map(s => s.trim()).filter(Boolean),
    qualifyingQuestions: document.getElementById('profile-questions').value.split('\n').map(s => s.trim()).filter(Boolean),
    hooks: document.getElementById('profile-hooks').value.split('\n').map(s => s.trim()).filter(Boolean)
  };

  const existingIndex = profiles.findIndex(p => p.id === id);
  if (existingIndex >= 0) {
    profiles[existingIndex] = profile;
  } else {
    profiles.push(profile);
  }

  await chrome.storage.local.set({ serviceProfiles: profiles });

  closeProfileEditor();
  renderProfiles();
  updateTestProfileSelect();
}

// Delete profile
async function deleteProfile(profileId) {
  if (!confirm('Are you sure you want to delete this profile?')) return;

  profiles = profiles.filter(p => p.id !== profileId);
  await chrome.storage.local.set({ serviceProfiles: profiles });

  if (activeProfileId === profileId) {
    activeProfileId = profiles[0]?.id;
    await chrome.runtime.sendMessage({ type: 'SET_ACTIVE_PROFILE', profileId: activeProfileId });
  }

  renderProfiles();
  updateTestProfileSelect();
}

// Test enhancement
async function testEnhancement() {
  const input = document.getElementById('test-input').value.trim();
  const profileId = document.getElementById('test-profile').value;
  const toneId = document.getElementById('test-tone').value;
  const outputGroup = document.getElementById('test-output-group');
  const output = document.getElementById('test-output');
  const outputMeta = document.getElementById('output-meta');
  const btn = document.getElementById('test-enhance');

  if (!input) {
    alert('Please enter a message to enhance');
    return;
  }

  btn.textContent = 'Enhancing...';
  btn.disabled = true;
  output.textContent = '';
  outputMeta.textContent = '';
  outputGroup.style.display = 'none';

  try {
    const result = await chrome.runtime.sendMessage({
      type: 'ENHANCE_MESSAGE',
      text: input,
      profileId,
      toneId
    });

    if (result.error) {
      output.textContent = 'Error: ' + result.error;
      output.style.borderColor = 'rgba(239, 68, 68, 0.3)';
      output.style.background = 'rgba(239, 68, 68, 0.1)';
      outputMeta.textContent = '';
    } else {
      output.textContent = result.enhanced;
      output.style.borderColor = 'rgba(74, 144, 226, 0.25)';
      output.style.background = 'rgba(74, 144, 226, 0.1)';
      outputMeta.textContent = `(${result.backend} / ${result.model})`;
    }
    outputGroup.style.display = 'block';
  } catch (error) {
    output.textContent = 'Error: ' + error.message;
    output.style.borderColor = 'rgba(239, 68, 68, 0.3)';
    outputGroup.style.display = 'block';
  } finally {
    btn.textContent = 'Test Enhancement';
    btn.disabled = false;
  }
}

// Setup event listeners
function setupEventListeners() {
  // Backend card selection
  document.querySelectorAll('.backend-card').forEach(card => {
    card.querySelector('.backend-card-header').addEventListener('click', async () => {
      const backend = card.dataset.backend;
      if (backend !== currentBackend) {
        await chrome.runtime.sendMessage({ type: 'SET_BACKEND', backend });
        currentBackend = backend;
        updateBackendUI();
      }
    });
  });

  // Refresh Ollama
  document.getElementById('refresh-ollama').addEventListener('click', async () => {
    const btn = document.getElementById('refresh-ollama');
    btn.textContent = 'Checking...';
    btn.disabled = true;

    await chrome.runtime.sendMessage({ type: 'CHECK_CONNECTION' });
    await refreshStatus();

    btn.textContent = 'Refresh Connection';
    btn.disabled = false;
  });

  // Ollama model selection
  document.getElementById('ollama-model-select').addEventListener('change', async (e) => {
    if (e.target.value) {
      await chrome.runtime.sendMessage({ type: 'SET_OLLAMA_MODEL', model: e.target.value });
    }
  });

  // Toggle API key visibility
  document.getElementById('toggle-api-key').addEventListener('click', () => {
    const input = document.getElementById('openai-api-key');
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  // Save OpenAI API key
  document.getElementById('save-openai-key').addEventListener('click', async () => {
    const input = document.getElementById('openai-api-key');
    const btn = document.getElementById('save-openai-key');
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
      const validation = await chrome.runtime.sendMessage({
        type: 'VALIDATE_OPENAI_API_KEY',
        apiKey
      });

      if (!validation.valid) {
        alert('Invalid API key: ' + validation.error);
        return;
      }

      const result = await chrome.runtime.sendMessage({
        type: 'SET_OPENAI_API_KEY',
        apiKey
      });

      if (result.success) {
        input.value = '';
        alert('API key saved successfully!');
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
  });

  // OpenAI model selection
  document.getElementById('openai-model-select').addEventListener('change', async (e) => {
    await chrome.runtime.sendMessage({ type: 'SET_OPENAI_MODEL', model: e.target.value });
  });

  // Add profile
  document.getElementById('add-profile-btn').addEventListener('click', () => openProfileEditor());

  // Modal close
  document.getElementById('modal-close').addEventListener('click', closeProfileEditor);
  document.getElementById('cancel-profile').addEventListener('click', closeProfileEditor);

  // Profile form submit
  document.getElementById('profile-form').addEventListener('submit', saveProfile);

  // Test enhancement
  document.getElementById('test-enhance').addEventListener('click', testEnhancement);

  // Close modal on background click
  document.getElementById('profile-modal').addEventListener('click', (e) => {
    if (e.target.id === 'profile-modal') closeProfileEditor();
  });
}

// Escape HTML helper
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
