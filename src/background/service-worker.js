// FreelanceFlow AI - Background Service Worker
// All code bundled into single file (no ES modules for compatibility)

// ============== TONE PRESETS ==============
const TONE_PRESETS = {
  professional: {
    id: 'professional',
    name: 'Professional',
    emoji: '💼',
    description: 'Formal but approachable. Clear, structured sentences. Confidence without arrogance.',
    promptHints: 'Use formal but warm language. Be direct and confident. Focus on deliverables and timelines.'
  },
  friendly: {
    id: 'friendly',
    name: 'Friendly & Warm',
    emoji: '😊',
    description: 'Conversational and personable. Use positive language. Show genuine interest.',
    promptHints: 'Be warm and personable. Use casual-professional language. Show enthusiasm. Ask engaging questions.'
  },
  business: {
    id: 'business',
    name: 'Business Developer',
    emoji: '📈',
    description: 'Results-focused language. ROI and metrics mentions. Strategic thinking evident.',
    promptHints: 'Emphasize ROI, results, and metrics. Think strategically. Position as a partner, not just a vendor.'
  },
  calm: {
    id: 'calm',
    name: 'Calm & Reassuring',
    emoji: '🧘',
    description: 'Patient and understanding. Addresses concerns proactively. Emphasizes process clarity.',
    promptHints: 'Be reassuring and patient. Address potential concerns. Explain your process clearly. Build trust.'
  },
  upselling: {
    id: 'upselling',
    name: 'Subtle Upselling',
    emoji: '💰',
    description: 'Lead with value, not price. Mention premium options naturally. Never pushy.',
    promptHints: 'Naturally mention additional services that add value. Focus on benefits. Never be pushy.'
  },
  curious: {
    id: 'curious',
    name: 'Question-Focused',
    emoji: '❓',
    description: 'Ask insightful questions. Show genuine curiosity. Demonstrate expertise through questions.',
    promptHints: 'Ask thoughtful qualifying questions. Show curiosity about their project. Uncover real needs.'
  }
};

function getTonePreset(id) {
  return TONE_PRESETS[id] || TONE_PRESETS.professional;
}

function getAllTonePresets() {
  return Object.values(TONE_PRESETS);
}

// ============== DEFAULT SERVICE PROFILES ==============
const DEFAULT_SERVICE_PROFILES = [
  {
    id: 'web-dev',
    name: 'Web Development',
    description: 'Full-stack web development services',
    skills: ['React', 'Node.js', 'WordPress', 'E-commerce'],
    uniqueValue: 'Clean, performant code with pixel-perfect designs',
    typicalProjects: ['Websites', 'Web Apps', 'Landing Pages', 'E-commerce'],
    upsellServices: ['SEO optimization', 'Hosting setup', 'Maintenance packages'],
    qualifyingQuestions: [
      'What platform are you currently using?',
      'Do you have a design/wireframe ready?',
      'What\'s your expected launch timeline?'
    ],
    hooks: [
      'I specialize in converting designs into fast, responsive websites',
      'My clients typically see 40% faster load times',
      'I include basic SEO setup with every project'
    ]
  },
  {
    id: 'graphic-design',
    name: 'Graphic Design',
    description: 'Brand identity and visual design services',
    skills: ['Logo Design', 'Brand Identity', 'Social Media Graphics', 'Print Design'],
    uniqueValue: 'Memorable designs that tell your brand story',
    typicalProjects: ['Logos', 'Brand guides', 'Social media kits', 'Marketing materials'],
    upsellServices: ['Brand guidelines document', 'Social media templates', 'Stationery design'],
    qualifyingQuestions: [
      'Do you have any existing brand elements?',
      'Who is your target audience?',
      'Are there brands whose style you admire?'
    ],
    hooks: [
      'I create logos that stand out across all platforms',
      'Every design includes source files for future flexibility',
      'I research your competitors to ensure uniqueness'
    ]
  },
  {
    id: 'content-writing',
    name: 'Content Writing',
    description: 'SEO-optimized content and copywriting',
    skills: ['Blog posts', 'Website copy', 'Product descriptions', 'Email marketing'],
    uniqueValue: 'Content that ranks AND converts',
    typicalProjects: ['Blog articles', 'Website copy', 'Email sequences', 'Product descriptions'],
    upsellServices: ['Content strategy', 'SEO audit', 'Keyword research'],
    qualifyingQuestions: [
      'What\'s your primary goal for this content?',
      'Do you have target keywords in mind?',
      'Who is your ideal reader?'
    ],
    hooks: [
      'I write SEO-first content that actually ranks',
      'My articles are thoroughly researched and fact-checked',
      'I include meta descriptions and title tag suggestions'
    ]
  },
  {
    id: 'video-editing',
    name: 'Video Editing',
    description: 'Professional video editing and post-production',
    skills: ['YouTube editing', 'Social media videos', 'Color grading', 'Motion graphics'],
    uniqueValue: 'Engaging videos that keep viewers watching',
    typicalProjects: ['YouTube videos', 'TikTok/Reels', 'Promotional videos', 'Tutorials'],
    upsellServices: ['Thumbnail design', 'Subtitles/captions', 'YouTube SEO optimization'],
    qualifyingQuestions: [
      'What platform is this video for?',
      'Do you have a style/reference video in mind?',
      'What\'s the target length?'
    ],
    hooks: [
      'I specialize in retention-focused editing that keeps viewers engaged',
      'Fast turnaround without compromising quality',
      'I include royalty-free music and sound effects'
    ]
  },
  {
    id: 'virtual-assistant',
    name: 'Virtual Assistant',
    description: 'Administrative and business support services',
    skills: ['Email management', 'Calendar scheduling', 'Data entry', 'Research'],
    uniqueValue: 'Reliable support that frees up your time for growth',
    typicalProjects: ['Email management', 'Scheduling', 'Research tasks', 'Data organization'],
    upsellServices: ['Social media management', 'Customer support', 'Bookkeeping assistance'],
    qualifyingQuestions: [
      'What tasks are taking up most of your time?',
      'What tools/software do you currently use?',
      'What timezone do you need coverage in?'
    ],
    hooks: [
      'I help entrepreneurs reclaim 10+ hours per week',
      'Experienced with all major productivity tools',
      'Proactive communication - you\'ll always know the status'
    ]
  }
];

// Profile storage functions
async function loadProfiles() {
  const result = await chrome.storage.local.get('serviceProfiles');
  return result.serviceProfiles || DEFAULT_SERVICE_PROFILES;
}

async function getActiveProfile() {
  const result = await chrome.storage.local.get('activeProfileId');
  const profiles = await loadProfiles();
  const activeId = result.activeProfileId || 'web-dev';
  return profiles.find(p => p.id === activeId) || profiles[0];
}

async function setActiveProfile(profileId) {
  await chrome.storage.local.set({ activeProfileId: profileId });
}

// ============== SETTINGS ==============
const BACKENDS = {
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

async function loadSettings() {
  const defaults = {
    backend: 'ollama',
    activeProfileId: 'web-dev',
    activeToneId: 'professional',
    openaiApiKey: '',
    openaiModel: 'gpt-4o-mini',
    platformSettings: {
      fiverr: true,
      upwork: true,
      linkedin: true,
      gmail: true
    }
  };
  const result = await chrome.storage.local.get(Object.keys(defaults));
  return { ...defaults, ...result };
}

async function saveSettings(settings) {
  await chrome.storage.local.set(settings);
}

// ============== OLLAMA CLIENT ==============
const OLLAMA_BASE_URL = 'http://localhost:11434';

const ollamaClient = {
  currentModel: null,
  isConnected: false,

  async checkConnection() {
    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      this.isConnected = response.ok;
      return response.ok;
    } catch (error) {
      this.isConnected = false;
      return false;
    }
  },

  async getModels() {
    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
      if (!response.ok) return [];
      const data = await response.json();
      return data.models || [];
    } catch (error) {
      return [];
    }
  },

  async selectBestModel() {
    const preferred = ['phi3', 'phi3:mini', 'mistral', 'llama3.2', 'llama3', 'gemma2', 'qwen2'];
    const models = await this.getModels();
    const modelNames = models.map(m => m.name.toLowerCase());

    for (const pref of preferred) {
      const found = modelNames.find(m => m.includes(pref));
      if (found) {
        this.currentModel = models.find(m => m.name.toLowerCase() === found)?.name || found;
        return this.currentModel;
      }
    }

    if (models.length > 0) {
      this.currentModel = models[0].name;
      return this.currentModel;
    }
    return null;
  },

  buildSystemPrompt(serviceProfile, tonePreset) {
    const profileSection = serviceProfile ? `
SERVICE PROFILE:
- Service: ${serviceProfile.name}
- Description: ${serviceProfile.description}
- Skills: ${(serviceProfile.skills || []).join(', ') || 'General'}
- Unique Value: ${serviceProfile.uniqueValue || 'Quality work delivered on time'}
- Upsell Options: ${(serviceProfile.upsellServices || []).join(', ') || 'None specified'}

VALUE HOOKS TO NATURALLY INCLUDE (when relevant):
${(serviceProfile.hooks || []).map(h => `- ${h}`).join('\n') || '- Quality and reliability'}

QUALIFYING QUESTIONS TO CONSIDER ASKING:
${(serviceProfile.qualifyingQuestions || []).map(q => `- ${q}`).join('\n') || '- What are your specific requirements?'}
` : '';

    const toneSection = tonePreset ? `
TONE/STYLE: ${tonePreset.name} ${tonePreset.emoji || ''}
${tonePreset.promptHints || tonePreset.description}
` : '';

    return `You are an expert freelancer communication coach. Your job is to enhance client messages to maximize conversion while maintaining authenticity.

${profileSection}
${toneSection}

ENHANCEMENT RULES:
1. Keep the core message intent but make it more professional and compelling
2. Add relevant hooks from the service profile naturally (don't force them)
3. Include a subtle upsell mention ONLY if genuinely relevant
4. End with an engaging question to continue the conversation
5. Keep response concise but impactful (under 150 words unless detail is needed)
6. Never use generic phrases like "I'd be happy to help" - be specific
7. Reference specific aspects of their project/need when mentioned
8. Include a clear next step or call-to-action
9. Sound human and authentic, not robotic or templated
10. Match the requested tone perfectly

CRITICAL: Return ONLY the enhanced message text. No explanations, no "Here's the enhanced version:", no meta-commentary. Just the message itself.`;
  },

  async enhanceMessage(originalMessage, serviceProfile, tonePreset) {
    if (!this.currentModel) {
      await this.selectBestModel();
    }
    if (!this.currentModel) {
      throw new Error('No models available. Please pull a model with: ollama pull phi3');
    }

    const systemPrompt = this.buildSystemPrompt(serviceProfile, tonePreset);
    const userPrompt = `Enhance this freelancer message. Return ONLY the enhanced message, nothing else:\n\n"${originalMessage}"`;

    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.currentModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        stream: false,
        options: { temperature: 0.7, num_predict: 500 }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama API error: ${errorText}`);
    }

    const data = await response.json();
    let enhanced = (data.message?.content || '').trim();
    if (enhanced.startsWith('"') && enhanced.endsWith('"')) {
      enhanced = enhanced.slice(1, -1);
    }

    return { enhanced, original: originalMessage, model: this.currentModel };
  }
};

// ============== OPENAI CLIENT ==============
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

const OPENAI_MODELS = [
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Recommended)', description: 'Fast & affordable' },
  { id: 'gpt-4o', name: 'GPT-4o', description: 'Most capable' },
  { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', description: 'Powerful & fast' },
  { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', description: 'Budget friendly' }
];

const openaiClient = {
  apiKey: null,
  currentModel: 'gpt-4o-mini',
  isConfigured: false,

  async loadApiKey() {
    const result = await chrome.storage.local.get(['openaiApiKey', 'openaiModel']);
    this.apiKey = result.openaiApiKey || null;
    this.currentModel = result.openaiModel || 'gpt-4o-mini';
    this.isConfigured = !!this.apiKey;
    return this.isConfigured;
  },

  async setApiKey(apiKey) {
    this.apiKey = apiKey;
    this.isConfigured = !!apiKey;
    await chrome.storage.local.set({ openaiApiKey: apiKey });
    return this.isConfigured;
  },

  async setModel(modelId) {
    this.currentModel = modelId;
    await chrome.storage.local.set({ openaiModel: modelId });
  },

  async validateApiKey(apiKey) {
    try {
      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: 'Hi' }],
          max_tokens: 5
        })
      });

      if (response.ok) {
        return { valid: true };
      }
      const error = await response.json();
      return { valid: false, error: error.error?.message || 'Invalid API key' };
    } catch (error) {
      return { valid: false, error: error.message || 'Connection failed' };
    }
  },

  async enhanceMessage(originalMessage, serviceProfile, tonePreset) {
    if (!this.isConfigured || !this.apiKey) {
      throw new Error('OpenAI API key not configured. Please add your API key in settings.');
    }

    const systemPrompt = ollamaClient.buildSystemPrompt(serviceProfile, tonePreset);
    const userPrompt = `Enhance this freelancer message. Return ONLY the enhanced message, nothing else:\n\n"${originalMessage}"`;

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: this.currentModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'OpenAI API error');
    }

    const data = await response.json();
    let enhanced = (data.choices?.[0]?.message?.content || '').trim();
    if (enhanced.startsWith('"') && enhanced.endsWith('"')) {
      enhanced = enhanced.slice(1, -1);
    }

    return { enhanced, original: originalMessage, model: this.currentModel, usage: data.usage };
  }
};

// ============== MAIN STATUS ==============
let status = {
  backend: 'ollama',
  ollama: { isConnected: false, currentModel: null, error: null },
  openai: { isConfigured: false, currentModel: 'gpt-4o-mini', error: null },
  lastCheck: null
};

// ============== INITIALIZE ==============
async function initialize() {
  console.log('FreelanceFlow AI: Initializing...');

  const settings = await loadSettings();
  status.backend = settings.backend || 'ollama';

  // Check Ollama
  const ollamaConnected = await ollamaClient.checkConnection();
  status.ollama.isConnected = ollamaConnected;

  if (ollamaConnected) {
    const model = await ollamaClient.selectBestModel();
    status.ollama.currentModel = model;
    console.log('FreelanceFlow AI: Ollama connected, model:', model);
  } else {
    status.ollama.error = 'Ollama not running';
    console.warn('FreelanceFlow AI: Ollama not detected');
  }

  // Load OpenAI
  const openaiConfigured = await openaiClient.loadApiKey();
  status.openai.isConfigured = openaiConfigured;
  status.openai.currentModel = openaiClient.currentModel;

  if (openaiConfigured) {
    console.log('FreelanceFlow AI: OpenAI API configured');
  }

  status.lastCheck = Date.now();
  return status;
}

// ============== MESSAGE HANDLER ==============
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message)
    .then(sendResponse)
    .catch(error => sendResponse({ error: error.message }));
  return true;
});

async function handleMessage(message) {
  switch (message.type) {
    case 'GET_STATUS':
      if (!status.lastCheck || Date.now() - status.lastCheck > 30000) {
        await checkConnection();
      }
      return {
        ...status,
        version: chrome.runtime.getManifest().version,
        activeBackend: status.backend,
        isReady: status.backend === 'ollama' ? status.ollama.isConnected : status.openai.isConfigured
      };

    case 'CHECK_CONNECTION':
      return await checkConnection();

    case 'GET_BACKEND':
      return { backend: status.backend, backends: BACKENDS };

    case 'SET_BACKEND':
      status.backend = message.backend;
      await chrome.storage.local.set({ backend: message.backend });
      return { success: true, backend: message.backend };

    case 'SET_OPENAI_API_KEY':
      if (!message.apiKey) {
        await openaiClient.setApiKey('');
        status.openai.isConfigured = false;
        return { success: true, configured: false };
      }
      const validation = await openaiClient.validateApiKey(message.apiKey);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }
      await openaiClient.setApiKey(message.apiKey);
      status.openai.isConfigured = true;
      return { success: true, configured: true };

    case 'VALIDATE_OPENAI_API_KEY':
      return await openaiClient.validateApiKey(message.apiKey);

    case 'GET_OPENAI_MODELS':
      return OPENAI_MODELS;

    case 'SET_OPENAI_MODEL':
      await openaiClient.setModel(message.model);
      status.openai.currentModel = message.model;
      return { success: true, model: message.model };

    case 'GET_OLLAMA_MODELS':
      return await ollamaClient.getModels();

    case 'SET_OLLAMA_MODEL':
      ollamaClient.currentModel = message.model;
      status.ollama.currentModel = message.model;
      return { success: true, model: message.model };

    case 'ENHANCE_MESSAGE':
      return await enhanceMessage(message);

    case 'GET_PROFILES':
      return await loadProfiles();

    case 'GET_ACTIVE_PROFILE':
      return await getActiveProfile();

    case 'SET_ACTIVE_PROFILE':
      await setActiveProfile(message.profileId);
      return { success: true };

    case 'GET_TONE_PRESETS':
      return getAllTonePresets();

    case 'GET_SETTINGS':
      return await loadSettings();

    case 'SAVE_SETTINGS':
      await saveSettings(message.settings);
      return { success: true };

    case 'GET_PLATFORM_SETTINGS': {
      const settings = await loadSettings();
      return { platformSettings: settings.platformSettings || { fiverr: true, upwork: true, linkedin: true, gmail: true } };
    }

    case 'SET_PLATFORM_ENABLED': {
      const currentSettings = await loadSettings();
      const platformSettings = currentSettings.platformSettings || { fiverr: true, upwork: true, linkedin: true, gmail: true };
      platformSettings[message.platform] = message.enabled;
      await saveSettings({ platformSettings });
      return { success: true };
    }

    case 'GET_PLATFORM_ENABLED': {
      const pSettings = await loadSettings();
      const pEnabled = pSettings.platformSettings || { fiverr: true, upwork: true, linkedin: true, gmail: true };
      return { enabled: pEnabled[message.platform] !== false };
    }

    default:
      throw new Error(`Unknown message type: ${message.type}`);
  }
}

async function checkConnection() {
  const ollamaConnected = await ollamaClient.checkConnection();
  status.ollama.isConnected = ollamaConnected;

  if (ollamaConnected && !status.ollama.currentModel) {
    const model = await ollamaClient.selectBestModel();
    status.ollama.currentModel = model;
  }
  status.ollama.error = ollamaConnected ? null : 'Ollama not running';

  status.openai.isConfigured = openaiClient.isConfigured;
  status.openai.currentModel = openaiClient.currentModel;

  status.lastCheck = Date.now();
  return status;
}

async function enhanceMessage(message) {
  const { text, profileId, toneId } = message;

  if (!text || !text.trim()) {
    throw new Error('No message text provided');
  }

  let serviceProfile;
  if (profileId) {
    const profiles = await loadProfiles();
    serviceProfile = profiles.find(p => p.id === profileId);
  }
  if (!serviceProfile) {
    serviceProfile = await getActiveProfile();
  }

  const tonePreset = getTonePreset(toneId || 'professional');

  if (status.backend === 'openai') {
    if (!status.openai.isConfigured) {
      throw new Error('OpenAI API key not configured. Please add your API key in settings.');
    }
    const result = await openaiClient.enhanceMessage(text, serviceProfile, tonePreset);
    return { success: true, ...result, backend: 'openai', profileUsed: serviceProfile.name, toneUsed: tonePreset.name };
  } else {
    if (!status.ollama.isConnected) {
      await checkConnection();
      if (!status.ollama.isConnected) {
        throw new Error('Ollama is not running. Please start Ollama or switch to OpenAI backend.');
      }
    }
    const result = await ollamaClient.enhanceMessage(text, serviceProfile, tonePreset);
    return { success: true, ...result, backend: 'ollama', profileUsed: serviceProfile.name, toneUsed: tonePreset.name };
  }
}

// ============== LIFECYCLE ==============
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('FreelanceFlow AI: Installed/Updated', details.reason);
  if (details.reason === 'install') {
    await saveSettings({
      backend: 'ollama',
      activeProfileId: 'web-dev',
      activeToneId: 'professional'
    });
  }
  await initialize();
});

chrome.runtime.onStartup.addListener(async () => {
  console.log('FreelanceFlow AI: Browser startup');
  await initialize();
});

// Initialize immediately
initialize();
