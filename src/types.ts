export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2';

export type LanguageId =
  | 'hindi'
  | 'spanish'
  | 'french'
  | 'russian'
  | 'japanese'
  | 'chinese'
  | 'german'
  | 'italian';

export type LearningGoal =
  | 'Travel'
  | 'Work / Career'
  | 'Exams / Study'
  | 'Fun / Personal Interest'
  | 'Living abroad / integration'
  | 'Family / Friends'
  | 'Other';

export type PracticeFrequency =
  | 'Daily (5-7 days/week)'
  | 'Every other day'
  | '1-2 times per week';

export type SessionLength = '5 mins' | '10 mins' | '15 mins' | '30 mins or more';

export type FlashcardOrder = 'due-first' | 'newest-first' | 'random';

export type CorrectionMode = 'instant' | 'teaching' | 'end-only' | 'off';

export type ApiFormat = 'auto' | 'ollama-chat' | 'ollama-generate' | 'openai' | 'custom';

export type NavSection =
  | 'speak'
  | 'history'
  | 'progress'
  | 'vocab-words'
  | 'vocab-flashcards'
  | 'vocab-stories'
  | 'listen-audio'
  | 'listen-transcripts'
  | 'help'
  | 'settings';

export type SpeakTab = 'path' | 'explore' | 'review';

export type TopicCategory =
  | 'My Interests'
  | 'Roleplay'
  | 'Exams & Study'
  | 'Grammar Practice'
  | 'Everyday Life'
  | 'Debates'
  | 'Travel & Culture'
  | 'Career & Tech';

export interface TutorPersona {
  id: string;
  language?: LanguageId;
  name: string;
  nameHindi: string;
  city: string;
  style: string;
  description: string;
  avatarUrl?: string;
  initials: string;
  accentColor: string;
  voicePitch: number;
  voiceRateOffset: number;
  personalityPrompt: string;
}

export interface TopicItem {
  id: string;
  language?: LanguageId;
  title: string;
  titleHindi: string;
  category: TopicCategory;
  description: string;
  scenarioPrompt: string;
  openingMessageHindi: string;
  openingMessageEnglish: string;
  level: CefrLevel;
  estimatedMinutes: number;
  keyVocab: Array<{ hindi: string; romanized: string; english: string }>;
  imageUrl?: string;
  iconName: string;
  pathOrder?: number;
  isCustom?: boolean;
  ringBg?: string;
  accentHex?: string;
}

export interface GrammarCorrection {
  hasError: boolean;
  corrected: string;
  romanized: string;
  englishMeaning: string;
  explanation: string;
  grammarTag: string;
  score?: number;
  verdict?: string;
  onTopic?: boolean;
  focusChecks?: Array<{
    original: string;
    better: string;
    reason: string;
  }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  translation?: string;
  thinking?: string;
  timestamp: string;
  correction?: GrammarCorrection | null;
  correctionLoading?: boolean;
  isHint?: boolean;
  latencyMs?: number;
  endpointUsed?: string;
}

export type CefrConfidence = 'low' | 'medium' | 'high';
export type CefrSublevel = 'Low' | 'Mid' | 'High';

export interface CefrDimensionScore {
  level: CefrLevel;
  note: string;
}

export interface CefrAssessment {
  level: CefrLevel;
  sublevel: CefrSublevel;
  confidence: CefrConfidence;
  recommendation: 'stay' | 'move-up' | 'move-down';
  recommendedLevel: CefrLevel;
  rationale: string;
  nextSteps: string[];
  dimensions: {
    grammar: CefrDimensionScore;
    vocabulary: CefrDimensionScore;
    fluency: CefrDimensionScore;
    comprehension: CefrDimensionScore;
  };
  basedOnTurns: number;
  basedOnWords: number;
  basedOnSessions: number;
  assessedAt: string;
}

export interface SessionReport {
  overallSummary: string;
  b1LevelCheck: string;
  assessedLevel?: CefrLevel;
  strengths: string[];
  focusAreas: string[];
  suggestedDrills: string[];
  keyMistakes: Array<{ original: string; better: string; why: string }>;
  generatedAt: string;
}

export interface ChatSession {
  id: string;
  language?: LanguageId;
  topicId: string;
  topicTitle: string;
  topicCategory: TopicCategory;
  tutorId: string;
  mode: 'chat' | 'call' | 'teaching';
  startedAt: string;
  updatedAt: string;
  durationSeconds: number;
  messages: ChatMessage[];
  completed?: boolean;
  report?: SessionReport | null;
  wordsPracticed: number;
}

export interface VocabItem {
  id: string;
  language?: LanguageId;
  hindi: string;
  romanized: string;
  english: string;
  partOfSpeech: string;
  exampleHindi: string;
  exampleEnglish: string;
  source: string;
  addedAt: string;
  ease: number;
  interval: number;
  reps: number;
  nextReview: string;
  mastered?: boolean;
}

export interface SavedStory {
  id: string;
  language?: LanguageId;
  titleHindi: string;
  titleEnglish: string;
  hindiStory: string;
  englishTranslation: string;
  comprehensionQuestion: string;
  wordsUsed: string[];
  createdAt: string;
}

export interface ListeningLine {
  id: string;
  speaker: string;
  speakerHindi: string;
  hindi: string;
  romanized: string;
  english: string;
}

export interface ListeningEpisode {
  id: string;
  language?: LanguageId;
  title: string;
  titleHindi: string;
  category: string;
  level: CefrLevel;
  durationLabel: string;
  summary: string;
  imageUrl?: string;
  linkedTopicId: string;
  lines: ListeningLine[];
}

export interface LearnerProfile {
  name: string;
  initials: string;
  activeLanguage?: LanguageId;
  languageLevels?: Partial<Record<LanguageId, CefrLevel>>;
  assessedCefrLevels?: Partial<Record<LanguageId, CefrAssessment>>;
  languageTutors?: Partial<Record<LanguageId, string>>;
  translationLanguage: string;
  level: CefrLevel;
  goal: LearningGoal;
  frequency: PracticeFrequency;
  sessionLength: SessionLength;
  flashcardOrder: FlashcardOrder;
  showTransliteration: boolean;
  showTranslationsUnderHindi: boolean;
  autoPlayAudio: boolean;
  handsFreeMode?: boolean;
  speechRate: number;
  preferredVoiceName?: string;
  correctionMode: CorrectionMode;
  showAiThinking: boolean;
  b1PromptBoost: boolean;
  customInstructions: string;
  onboardingCompleted?: boolean;
}

export interface TunnelConfig {
  url: string;
  model: string;
  apiFormat: ApiFormat;
  temperature: number;
  maxTokens: number;
}

export interface TunnelStatus {
  state: 'idle' | 'checking' | 'connected' | 'offline';
  backendLabel?: string;
  models?: string[];
  latencyMs?: number;
  error?: string;
  lastCheckedAt?: string;
}
