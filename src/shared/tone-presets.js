// Tone presets for message enhancement
export const TONE_PRESETS = {
  professional: {
    id: 'professional',
    name: 'Professional',
    emoji: '💼',
    description: `Formal but approachable. Clear, structured sentences. Confidence without arrogance. Focus on value delivery. Use "I will" statements.`,
    promptHints: 'Use formal but warm language. Be direct and confident. Focus on deliverables and timelines.'
  },

  friendly: {
    id: 'friendly',
    name: 'Friendly & Warm',
    emoji: '😊',
    description: `Conversational and personable. Use positive language. Show genuine interest. Light but professional. Build rapport quickly.`,
    promptHints: 'Be warm and personable. Use casual-professional language. Show enthusiasm. Ask engaging questions.'
  },

  business: {
    id: 'business',
    name: 'Business Developer',
    emoji: '📈',
    description: `Results-focused language. ROI and metrics mentions. Strategic thinking evident. Partnership mindset. Long-term value emphasis.`,
    promptHints: 'Emphasize ROI, results, and metrics. Think strategically. Position as a partner, not just a vendor.'
  },

  calm: {
    id: 'calm',
    name: 'Calm & Reassuring',
    emoji: '🧘',
    description: `Patient and understanding. Addresses concerns proactively. Emphasizes process clarity. Builds trust through transparency.`,
    promptHints: 'Be reassuring and patient. Address potential concerns. Explain your process clearly. Build trust.'
  },

  upselling: {
    id: 'upselling',
    name: 'Subtle Upselling',
    emoji: '💰',
    description: `Lead with value, not price. Mention premium options naturally. Show extended service benefits. Never pushy, always helpful.`,
    promptHints: 'Naturally mention additional services that add value. Focus on benefits. Never be pushy.'
  },

  curious: {
    id: 'curious',
    name: 'Question-Focused',
    emoji: '❓',
    description: `Ask insightful questions. Show genuine curiosity. Demonstrate expertise through questions. Encourage dialogue.`,
    promptHints: 'Ask thoughtful qualifying questions. Show curiosity about their project. Uncover real needs.'
  }
};

export function getTonePreset(id) {
  return TONE_PRESETS[id] || TONE_PRESETS.professional;
}

export function getAllTonePresets() {
  return Object.values(TONE_PRESETS);
}
