// OpenAI API client for cloud-based LLM inference
// Requires user to provide their own API key

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

// Available models
export const OPENAI_MODELS = [
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Recommended)', description: 'Fast & affordable' },
  { id: 'gpt-4o', name: 'GPT-4o', description: 'Most capable' },
  { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', description: 'Powerful & fast' },
  { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', description: 'Budget friendly' }
];

export class OpenAIClient {
  constructor() {
    this.apiKey = null;
    this.currentModel = 'gpt-4o-mini';
    this.isConfigured = false;
  }

  // Set API key
  async setApiKey(apiKey) {
    this.apiKey = apiKey;
    this.isConfigured = !!apiKey;

    // Save to storage
    await chrome.storage.local.set({ openaiApiKey: apiKey });

    return this.isConfigured;
  }

  // Load API key from storage
  async loadApiKey() {
    const result = await chrome.storage.local.get(['openaiApiKey', 'openaiModel']);
    this.apiKey = result.openaiApiKey || null;
    this.currentModel = result.openaiModel || 'gpt-4o-mini';
    this.isConfigured = !!this.apiKey;
    return this.isConfigured;
  }

  // Set model
  async setModel(modelId) {
    this.currentModel = modelId;
    await chrome.storage.local.set({ openaiModel: modelId });
  }

  // Validate API key by making a test request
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
      return {
        valid: false,
        error: error.error?.message || 'Invalid API key'
      };
    } catch (error) {
      return {
        valid: false,
        error: error.message || 'Connection failed'
      };
    }
  }

  // Generate enhanced message
  async enhanceMessage(originalMessage, serviceProfile, tonePreset) {
    if (!this.isConfigured || !this.apiKey) {
      throw new Error('OpenAI API key not configured. Please add your API key in settings.');
    }

    const systemPrompt = this.buildSystemPrompt(serviceProfile, tonePreset);
    const userPrompt = `Enhance this freelancer message. Return ONLY the enhanced message, nothing else:\n\n"${originalMessage}"`;

    try {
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
      let enhanced = data.choices?.[0]?.message?.content || '';

      // Clean up the response
      enhanced = enhanced.trim();
      if (enhanced.startsWith('"') && enhanced.endsWith('"')) {
        enhanced = enhanced.slice(1, -1);
      }

      return {
        enhanced,
        original: originalMessage,
        model: this.currentModel,
        usage: data.usage
      };
    } catch (error) {
      console.error('OpenAI enhancement error:', error);
      throw error;
    }
  }

  // Build the system prompt
  buildSystemPrompt(serviceProfile, tonePreset) {
    const profileSection = serviceProfile ? `
SERVICE PROFILE:
- Service: ${serviceProfile.name}
- Description: ${serviceProfile.description}
- Skills: ${serviceProfile.skills?.join(', ') || 'General'}
- Unique Value: ${serviceProfile.uniqueValue || 'Quality work delivered on time'}
- Upsell Options: ${serviceProfile.upsellServices?.join(', ') || 'None specified'}

VALUE HOOKS TO NATURALLY INCLUDE (when relevant):
${serviceProfile.hooks?.map(h => `- ${h}`).join('\n') || '- Quality and reliability'}

QUALIFYING QUESTIONS TO CONSIDER ASKING:
${serviceProfile.qualifyingQuestions?.map(q => `- ${q}`).join('\n') || '- What are your specific requirements?'}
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
  }

  // Stream response (for real-time display)
  async enhanceMessageStream(originalMessage, serviceProfile, tonePreset, onChunk) {
    if (!this.isConfigured || !this.apiKey) {
      throw new Error('OpenAI API key not configured');
    }

    const systemPrompt = this.buildSystemPrompt(serviceProfile, tonePreset);
    const userPrompt = `Enhance this freelancer message. Return ONLY the enhanced message:\n\n"${originalMessage}"`;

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
        max_tokens: 500,
        stream: true
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'OpenAI API error');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(line => line.trim().startsWith('data:'));

      for (const line of lines) {
        const data = line.replace('data: ', '').trim();
        if (data === '[DONE]') continue;

        try {
          const json = JSON.parse(data);
          const content = json.choices?.[0]?.delta?.content;
          if (content) {
            fullResponse += content;
            onChunk(content, fullResponse);
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
    }

    return {
      enhanced: fullResponse.trim(),
      original: originalMessage,
      model: this.currentModel
    };
  }
}

// Singleton instance
export const openaiClient = new OpenAIClient();
