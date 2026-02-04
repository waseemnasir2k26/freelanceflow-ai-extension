// Ollama API client for local LLM inference
// Connects to Ollama running at localhost:11434

const OLLAMA_BASE_URL = 'http://localhost:11434';

// Preferred models in order of preference
const PREFERRED_MODELS = [
  'phi3',
  'phi3:mini',
  'mistral',
  'llama3.2',
  'llama3',
  'gemma2',
  'qwen2'
];

export class OllamaClient {
  constructor(baseUrl = OLLAMA_BASE_URL) {
    this.baseUrl = baseUrl;
    this.currentModel = null;
    this.isConnected = false;
  }

  // Check if Ollama is running
  async checkConnection() {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        this.isConnected = true;
        return true;
      }
      this.isConnected = false;
      return false;
    } catch (error) {
      this.isConnected = false;
      return false;
    }
  }

  // Get list of available models
  async getModels() {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) throw new Error('Failed to fetch models');

      const data = await response.json();
      return data.models || [];
    } catch (error) {
      console.error('Error fetching models:', error);
      return [];
    }
  }

  // Find best available model
  async selectBestModel() {
    const models = await this.getModels();
    const modelNames = models.map(m => m.name.toLowerCase());

    for (const preferred of PREFERRED_MODELS) {
      const found = modelNames.find(m => m.includes(preferred));
      if (found) {
        this.currentModel = models.find(m => m.name.toLowerCase() === found)?.name || found;
        return this.currentModel;
      }
    }

    // Fall back to first available model
    if (models.length > 0) {
      this.currentModel = models[0].name;
      return this.currentModel;
    }

    return null;
  }

  // Generate enhanced message
  async enhanceMessage(originalMessage, serviceProfile, tonePreset) {
    if (!this.currentModel) {
      await this.selectBestModel();
    }

    if (!this.currentModel) {
      throw new Error('No models available. Please pull a model with: ollama pull phi3');
    }

    const systemPrompt = this.buildSystemPrompt(serviceProfile, tonePreset);
    const userPrompt = `Enhance this freelancer message. Return ONLY the enhanced message, nothing else:\n\n"${originalMessage}"`;

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.currentModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          stream: false,
          options: {
            temperature: 0.7,
            num_predict: 500
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama API error: ${errorText}`);
      }

      const data = await response.json();
      let enhanced = data.message?.content || '';

      // Clean up the response (remove quotes if the model wrapped it)
      enhanced = enhanced.trim();
      if (enhanced.startsWith('"') && enhanced.endsWith('"')) {
        enhanced = enhanced.slice(1, -1);
      }

      return {
        enhanced,
        original: originalMessage,
        model: this.currentModel
      };
    } catch (error) {
      console.error('Enhancement error:', error);
      throw error;
    }
  }

  // Build the system prompt based on service profile and tone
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
    if (!this.currentModel) {
      await this.selectBestModel();
    }

    if (!this.currentModel) {
      throw new Error('No models available');
    }

    const systemPrompt = this.buildSystemPrompt(serviceProfile, tonePreset);
    const userPrompt = `Enhance this freelancer message. Return ONLY the enhanced message:\n\n"${originalMessage}"`;

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.currentModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        stream: true,
        options: {
          temperature: 0.7,
          num_predict: 500
        }
      })
    });

    if (!response.ok) {
      throw new Error('Ollama API error');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(line => line.trim());

      for (const line of lines) {
        try {
          const json = JSON.parse(line);
          if (json.message?.content) {
            fullResponse += json.message.content;
            onChunk(json.message.content, fullResponse);
          }
        } catch (e) {
          // Ignore parse errors for incomplete chunks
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
export const ollamaClient = new OllamaClient();
