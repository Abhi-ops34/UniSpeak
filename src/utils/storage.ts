import type {
  LanguageId,
  LearnerProfile,
  TunnelConfig,
  VocabItem,
  ChatSession,
  TopicItem,
  SavedStory,
} from '../types';
import { ALL_INITIAL_VOCAB, getTopicsForLanguage } from '../data/multilangCurriculum';

const KEYS = {
  profile: 'linguaspeak_a1b2_profile_v1',
  tunnel: 'linguaspeak_a1b2_tunnel_v1',
  vocab: 'linguaspeak_a1b2_vocab_v1',
  sessions: 'linguaspeak_a1b2_sessions_v1',
  customTopics: 'linguaspeak_a1b2_custom_topics_v1',
  completedTopicIds: 'linguaspeak_a1b2_completed_topics_v1',
  stories: 'linguaspeak_a1b2_stories_v1',
  selectedTutorId: 'linguaspeak_a1b2_tutor_v1',
  streak: 'linguaspeak_a1b2_streak_v1',
  onboardingDone: 'linguaspeak_a1b2_onboarding_done_v1',
  owner: 'unispeak_storage_owner_v1',
};

export const DEFAULT_TUNNEL_URL = 'https://louis-stopping-lou-returns.trycloudflare.com';

export const DEFAULT_LANGUAGE_LEVELS: Partial<Record<LanguageId, LearnerProfile['level']>> = {
  hindi: 'B1',
  spanish: 'A1',
  french: 'A1',
  russian: 'A1',
  japanese: 'A1',
  chinese: 'A1',
  german: 'A1',
  italian: 'A1',
};

export const DEFAULT_PROFILE: LearnerProfile = {
  name: '',
  initials: '',
  translationLanguage: 'English (American)',
  activeLanguage: 'hindi',
  level: 'A1',
  languageLevels: { ...DEFAULT_LANGUAGE_LEVELS },
  languageTutors: { hindi: 'ananya' },
  goal: 'Travel',
  frequency: 'Every other day',
  sessionLength: '15 mins',
  flashcardOrder: 'due-first',
  showTransliteration: true,
  showTranslationsUnderHindi: false,
  autoPlayAudio: true,
  handsFreeMode: false,
  speechRate: 0.94,
  correctionMode: 'teaching',
  showAiThinking: false,
  b1PromptBoost: true,
  customInstructions: '',
};

export const DEFAULT_TUNNEL: TunnelConfig = {
  url: DEFAULT_TUNNEL_URL,
  model: 'gemma2:9b',
  apiFormat: 'auto',
  temperature: 0.25,
  maxTokens: 520,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export const storage = {
  loadProfile: (): LearnerProfile => {
    const saved = readJson<Partial<LearnerProfile>>(KEYS.profile, {});
    const safeName = typeof saved.name === 'string' ? saved.name : '';
    const safeInitials = typeof saved.initials === 'string' ? saved.initials : '';
    const merged: LearnerProfile = {
      ...DEFAULT_PROFILE,
      ...saved,
      name: safeName,
      initials: safeInitials,
      activeLanguage: saved.activeLanguage || 'hindi',
      languageLevels: {
        ...DEFAULT_LANGUAGE_LEVELS,
        ...(saved.languageLevels || {}),
      },
      languageTutors: {
        ...DEFAULT_PROFILE.languageTutors,
        ...(saved.languageTutors || {}),
      },
    };
    if (!localStorage.getItem('linguaspeak_a1b2_autoplay_v1')) {
      merged.autoPlayAudio = true;
      try {
        localStorage.setItem('linguaspeak_a1b2_autoplay_v1', '1');
      } catch {
        // Ignore storage write errors
      }
    }
    if (!localStorage.getItem('linguaspeak_a1b2_manual_send_v1')) {
      merged.handsFreeMode = false;
      try {
        localStorage.setItem('linguaspeak_a1b2_manual_send_v1', '1');
      } catch {
        // Ignore storage write errors
      }
    }
    return merged;
  },
  saveProfile: (profile: LearnerProfile) => writeJson(KEYS.profile, profile),

  loadTunnel: (): TunnelConfig => {
    const saved = readJson<Partial<TunnelConfig>>(KEYS.tunnel, {});
    const merged = { ...DEFAULT_TUNNEL, ...saved };
    if (merged.model === 'deepseek-r1:7b') {
      merged.model = 'gemma2:9b';
    }
    if (!localStorage.getItem('linguaspeak_a1b2_topic_lock_v1')) {
      if (merged.temperature === 0.55) {
        merged.temperature = 0.35;
      }
      try {
        localStorage.setItem('linguaspeak_a1b2_topic_lock_v1', '1');
      } catch {
        // Ignore storage write errors
      }
    }
    return merged;
  },
  saveTunnel: (tunnel: TunnelConfig) => writeJson(KEYS.tunnel, tunnel),

  loadVocab: (): VocabItem[] => readJson<VocabItem[]>(KEYS.vocab, ALL_INITIAL_VOCAB),
  saveVocab: (vocab: VocabItem[]) => writeJson(KEYS.vocab, vocab),

  loadSessions: (): ChatSession[] => readJson<ChatSession[]>(KEYS.sessions, []),
  saveSessions: (sessions: ChatSession[]) => writeJson(KEYS.sessions, sessions),

  loadCustomTopics: (): TopicItem[] => readJson<TopicItem[]>(KEYS.customTopics, []),
  saveCustomTopics: (topics: TopicItem[]) => writeJson(KEYS.customTopics, topics),

  loadCompletedTopicIds: (): string[] => readJson<string[]>(KEYS.completedTopicIds, []),
  saveCompletedTopicIds: (ids: string[]) => writeJson(KEYS.completedTopicIds, ids),

  loadStories: (): SavedStory[] => readJson<SavedStory[]>(KEYS.stories, []),
  saveStories: (stories: SavedStory[]) => writeJson(KEYS.stories, stories),

  loadTutorId: (): string => readJson<string>(KEYS.selectedTutorId, 'ananya'),
  saveTutorId: (id: string) => writeJson(KEYS.selectedTutorId, id),

  getStorageOwner: (): string | null => {
    try {
      return localStorage.getItem(KEYS.owner);
    } catch {
      return null;
    }
  },
  setStorageOwner: (owner: string): void => {
    try {
      localStorage.setItem(KEYS.owner, owner);
    } catch {
      // Ignore storage errors
    }
  },

  isOnboardingDone: (): boolean => {
    try {
      return localStorage.getItem(KEYS.onboardingDone) === '1';
    } catch {
      return false;
    }
  },
  markOnboardingDone: (): void => {
    try {
      localStorage.setItem(KEYS.onboardingDone, '1');
    } catch {
      // Ignore storage errors
    }
  },
  clearAllData: (): void => {
    try {
      Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
      localStorage.removeItem('linguaspeak_a1b2_autoplay_v1');
      localStorage.removeItem('linguaspeak_a1b2_manual_send_v1');
      localStorage.removeItem('linguaspeak_a1b2_topic_lock_v1');
      localStorage.removeItem('linguaspeak_a1b2_momen_conv_ids_v1');
    } catch {
      // Ignore storage clear errors
    }
  },

  getAllTopics: (customTopics: TopicItem[], language: LanguageId = 'hindi'): TopicItem[] => {
    const base = getTopicsForLanguage(language);
    const matchingCustom = customTopics.filter((t) => (t.language || 'hindi') === language);
    return [...base, ...matchingCustom];
  },

  reviewVocabCard: (item: VocabItem, quality: 'again' | 'hard' | 'good' | 'easy'): VocabItem => {
    let ease = item.ease || 2.5;
    let interval = item.interval || 1;
    let reps = item.reps || 0;
    let mastered = item.mastered || false;

    if (quality === 'again') {
      reps = 0;
      interval = 0.01; // review again very soon (~15 min)
      ease = Math.max(1.3, ease - 0.2);
      mastered = false;
    } else if (quality === 'hard') {
      reps = Math.max(1, reps);
      interval = Math.max(1, Math.round(interval * 1.2));
      ease = Math.max(1.3, ease - 0.15);
    } else if (quality === 'good') {
      reps += 1;
      interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease);
      mastered = interval >= 14;
    } else {
      reps += 1;
      interval = reps === 1 ? 4 : Math.round(interval * ease * 1.3);
      ease += 0.15;
      mastered = interval >= 10;
    }

    const nextDate = new Date(Date.now() + interval * 86400000);
    return {
      ...item,
      ease: Number(ease.toFixed(2)),
      interval,
      reps,
      mastered,
      nextReview: nextDate.toISOString(),
    };
  },
};
