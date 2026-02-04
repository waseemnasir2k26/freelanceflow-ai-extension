// Service profile management
// Users can create custom profiles for their freelance services

export const DEFAULT_SERVICE_PROFILES = [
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
  },
  {
    id: 'custom',
    name: 'Custom Service',
    description: 'Configure your own service profile',
    skills: [],
    uniqueValue: '',
    typicalProjects: [],
    upsellServices: [],
    qualifyingQuestions: [],
    hooks: []
  }
];

// Storage functions
export async function saveProfiles(profiles) {
  await chrome.storage.local.set({ serviceProfiles: profiles });
}

export async function loadProfiles() {
  const result = await chrome.storage.local.get('serviceProfiles');
  return result.serviceProfiles || DEFAULT_SERVICE_PROFILES;
}

export async function getActiveProfile() {
  const result = await chrome.storage.local.get('activeProfileId');
  const profiles = await loadProfiles();
  const activeId = result.activeProfileId || 'web-dev';
  return profiles.find(p => p.id === activeId) || profiles[0];
}

export async function setActiveProfile(profileId) {
  await chrome.storage.local.set({ activeProfileId: profileId });
}

export async function saveCustomProfile(profile) {
  const profiles = await loadProfiles();
  const existingIndex = profiles.findIndex(p => p.id === profile.id);

  if (existingIndex >= 0) {
    profiles[existingIndex] = profile;
  } else {
    profiles.push(profile);
  }

  await saveProfiles(profiles);
  return profiles;
}

export async function deleteProfile(profileId) {
  const profiles = await loadProfiles();
  const filtered = profiles.filter(p => p.id !== profileId);
  await saveProfiles(filtered);
  return filtered;
}
