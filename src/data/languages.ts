import type { CefrLevel, LanguageId } from '../types';

export interface LanguageMeta {
  id: LanguageId;
  name: string;
  nativeName: string;
  brandBadge: string;
  speechLocale: string;
  speechLangPrefix: string;
  scriptName: string;
  usesNonLatinScript: boolean;
  examName: string;
  countryLabel: string;
  accentHex: string;
  sampleGreeting: string;
  sampleVoiceLine: string;
  defaultStoryTheme: string;
  defaultHintPrefix: string;
  defaultOpeningLine: string;
  defaultOpeningEnglish: string;
  placeholderTitleNative: string;
  placeholderOpeningNative: string;
  placeholderUserInput: string;
  micListeningLabel: string;
  maleTutorIds: string[];
  voiceHint: string;
}

export const LANGUAGE_LIST: LanguageMeta[] = [
  {
    id: 'hindi',
    name: 'Hindi',
    nativeName: 'हिंदी',
    brandBadge: 'ब',
    speechLocale: 'hi-IN',
    speechLangPrefix: 'hi',
    scriptName: 'Devanagari',
    usesNonLatinScript: true,
    examName: 'STAMP / CEFR',
    countryLabel: 'India',
    accentHex: '#4F46E5',
    sampleGreeting: 'नमस्ते!',
    sampleVoiceLine: 'नमस्ते! आज हम साथ में हिंदी बोलने का अभ्यास करेंगे।',
    defaultStoryTheme: 'A fun afternoon at a café and market in Delhi',
    defaultHintPrefix: 'मेरे हिसाब से ',
    defaultOpeningLine: 'नमस्ते! चलिए इस विषय पर हिंदी में बातचीत शुरू करते हैं।',
    defaultOpeningEnglish: 'Hello! Let us start practicing this topic in Hindi.',
    placeholderTitleNative: 'किराये का घर',
    placeholderOpeningNative: 'नमस्ते, आप किस तरह का फ़्लैट देख रहे हैं?',
    placeholderUserInput: 'Speak with the mic or type in Hindi / Hinglish, then click Send…',
    micListeningLabel: 'Listening in Hindi… click Send when ready',
    maleTutorIds: ['rohan'],
    voiceHint: 'Tip: Microsoft Edge includes natural neural Hindi voices (Swara & Madhur Online).',
  },
  {
    id: 'french',
    name: 'French',
    nativeName: 'Français',
    brandBadge: 'Fr',
    speechLocale: 'fr-FR',
    speechLangPrefix: 'fr',
    scriptName: 'Latin',
    usesNonLatinScript: false,
    examName: 'DELF / CEFR',
    countryLabel: 'France',
    accentHex: '#2563EB',
    sampleGreeting: 'Bonjour !',
    sampleVoiceLine: 'Bonjour ! Aujourd’hui nous allons pratiquer le français ensemble.',
    defaultStoryTheme: 'A sunny morning at a Parisian bakery and market',
    defaultHintPrefix: 'À mon avis, ',
    defaultOpeningLine: 'Bonjour ! Parlons de ce sujet ensemble en français.',
    defaultOpeningEnglish: 'Hello! Let us talk about this topic together in French.',
    placeholderTitleNative: 'Louer un appartement',
    placeholderOpeningNative: 'Bonjour, quel type d’appartement cherchez-vous ?',
    placeholderUserInput: 'Speak with the mic or type in French, then click Send…',
    micListeningLabel: 'Listening in French… click Send when ready',
    maleTutorIds: ['fr-lucas'],
    voiceHint: 'Tip: Choose a fr-FR Neural/Natural voice (Denise, Henri, or Google français) for smooth pronunciation.',
  },
  {
    id: 'spanish',
    name: 'Spanish',
    nativeName: 'Español',
    brandBadge: 'Es',
    speechLocale: 'es-ES',
    speechLangPrefix: 'es',
    scriptName: 'Latin',
    usesNonLatinScript: false,
    examName: 'DELE / CEFR',
    countryLabel: 'Spain & LatAm',
    accentHex: '#EA580C',
    sampleGreeting: '¡Hola!',
    sampleVoiceLine: '¡Hola! Hoy vamos a practicar español juntos paso a paso.',
    defaultStoryTheme: 'A lively evening tapas walk in Madrid',
    defaultHintPrefix: 'En mi opinión, ',
    defaultOpeningLine: '¡Hola! Hablemos de este tema juntos en español.',
    defaultOpeningEnglish: 'Hello! Let us talk about this topic together in Spanish.',
    placeholderTitleNative: 'Alquilar un apartamento',
    placeholderOpeningNative: '¡Hola! ¿Qué tipo de apartamento estás buscando?',
    placeholderUserInput: 'Speak with the mic or type in Spanish, then click Send…',
    micListeningLabel: 'Listening in Spanish… click Send when ready',
    maleTutorIds: ['es-mateo'],
    voiceHint: 'Tip: Choose an es-ES or es-MX Neural/Natural voice (Elvira, Álvaro, or Paulina) for clear audio.',
  },
  {
    id: 'german',
    name: 'German',
    nativeName: 'Deutsch',
    brandBadge: 'De',
    speechLocale: 'de-DE',
    speechLangPrefix: 'de',
    scriptName: 'Latin',
    usesNonLatinScript: false,
    examName: 'Goethe / CEFR',
    countryLabel: 'Germany',
    accentHex: '#0F766E',
    sampleGreeting: 'Hallo!',
    sampleVoiceLine: 'Hallo! Heute üben wir zusammen Schritt für Schritt Deutsch.',
    defaultStoryTheme: 'A cozy afternoon coffee break in Berlin',
    defaultHintPrefix: 'Meiner Meinung nach ',
    defaultOpeningLine: 'Hallo! Lass uns heute gemeinsam über dieses Thema auf Deutsch sprechen.',
    defaultOpeningEnglish: 'Hello! Let us talk about this topic together in German.',
    placeholderTitleNative: 'Eine Wohnung mieten',
    placeholderOpeningNative: 'Hallo, welche Art von Wohnung suchen Sie?',
    placeholderUserInput: 'Speak with the mic or type in German, then click Send…',
    micListeningLabel: 'Listening in German… click Send when ready',
    maleTutorIds: ['de-jonas'],
    voiceHint: 'Tip: Choose a de-DE Neural/Natural voice (Katja, Conrad, or Google Deutsch) for best clarity.',
  },
  {
    id: 'japanese',
    name: 'Japanese',
    nativeName: '日本語',
    brandBadge: 'あ',
    speechLocale: 'ja-JP',
    speechLangPrefix: 'ja',
    scriptName: 'Japanese',
    usesNonLatinScript: true,
    examName: 'JLPT / CEFR',
    countryLabel: 'Japan',
    accentHex: '#DB2777',
    sampleGreeting: 'こんにちは！',
    sampleVoiceLine: 'こんにちは！今日は一緒に日本語を話す練習をしましょう。',
    defaultStoryTheme: 'A weekend visit to a café and ramen shop in Tokyo',
    defaultHintPrefix: '私は ',
    defaultOpeningLine: 'こんにちは！今日はこのテーマについて日本語で話しましょう。',
    defaultOpeningEnglish: 'Hello! Let us talk about this topic in Japanese today.',
    placeholderTitleNative: '部屋を借りる',
    placeholderOpeningNative: 'こんにちは、どのようなお部屋をお探しですか？',
    placeholderUserInput: 'Speak with the mic or type in Japanese, then click Send…',
    micListeningLabel: 'Listening in Japanese… click Send when ready',
    maleTutorIds: ['ja-kenji'],
    voiceHint: 'Tip: Choose a ja-JP Neural/Natural voice (Nanami, Keita, or Google 日本語) for natural pitch.',
  },
  {
    id: 'italian',
    name: 'Italian',
    nativeName: 'Italiano',
    brandBadge: 'It',
    speechLocale: 'it-IT',
    speechLangPrefix: 'it',
    scriptName: 'Latin',
    usesNonLatinScript: false,
    examName: 'CILS / CEFR',
    countryLabel: 'Italy',
    accentHex: '#15803D',
    sampleGreeting: 'Ciao!',
    sampleVoiceLine: 'Ciao! Oggi pratichiamo l’italiano insieme passo dopo passo.',
    defaultStoryTheme: 'An afternoon espresso and stroll in Florence',
    defaultHintPrefix: 'Secondo me, ',
    defaultOpeningLine: 'Ciao! Parliamo insieme di questo argomento in italiano.',
    defaultOpeningEnglish: 'Hello! Let us talk about this topic together in Italian.',
    placeholderTitleNative: 'Affittare un appartamento',
    placeholderOpeningNative: 'Ciao! Che tipo di appartamento stai cercando?',
    placeholderUserInput: 'Speak with the mic or type in Italian, then click Send…',
    micListeningLabel: 'Listening in Italian… click Send when ready',
    maleTutorIds: ['it-marco'],
    voiceHint: 'Tip: Choose an it-IT Neural/Natural voice (Elsa, Diego, or Google italiano) for expressive audio.',
  },
  {
    id: 'russian',
    name: 'Russian',
    nativeName: 'Русский',
    brandBadge: 'Ру',
    speechLocale: 'ru-RU',
    speechLangPrefix: 'ru',
    scriptName: 'Cyrillic',
    usesNonLatinScript: true,
    examName: 'TORFL / CEFR',
    countryLabel: 'Russia & CIS',
    accentHex: '#1D4ED8',
    sampleGreeting: 'Привет!',
    sampleVoiceLine: 'Привет! Сегодня мы будем вместе практиковать русский язык.',
    defaultStoryTheme: 'An afternoon tea and metro ride across Moscow',
    defaultHintPrefix: 'По-моему, ',
    defaultOpeningLine: 'Привет! Давайте вместе поговорим на эту тему по-русски.',
    defaultOpeningEnglish: 'Hello! Let us talk about this topic together in Russian.',
    placeholderTitleNative: 'Аренда квартиры',
    placeholderOpeningNative: 'Здравствуйте! Какую квартиру вы ищете?',
    placeholderUserInput: 'Speak with the mic or type in Russian, then click Send…',
    micListeningLabel: 'Listening in Russian… click Send when ready',
    maleTutorIds: ['ru-maksim'],
    voiceHint: 'Tip: Choose a ru-RU Neural/Natural voice (Svetlana, Dmitry, or Google русский) for crisp pronunciation.',
  },
  {
    id: 'chinese',
    name: 'Mandarin',
    nativeName: '中文',
    brandBadge: '中',
    speechLocale: 'zh-CN',
    speechLangPrefix: 'zh',
    scriptName: 'Hanzi',
    usesNonLatinScript: true,
    examName: 'HSK / CEFR',
    countryLabel: 'China & Global',
    accentHex: '#DC2626',
    sampleGreeting: '你好！',
    sampleVoiceLine: '你好！今天我们一起练习说中文。',
    defaultStoryTheme: 'A weekend walk to a teahouse and night market in Beijing',
    defaultHintPrefix: '我觉得',
    defaultOpeningLine: '你好！今天我们用中文聊聊这个话题吧。',
    defaultOpeningEnglish: 'Hello! Let us chat about this topic in Mandarin today.',
    placeholderTitleNative: '租房子',
    placeholderOpeningNative: '你好！你想找什么样的房子？',
    placeholderUserInput: 'Speak with the mic or type in Mandarin / Pinyin, then click Send…',
    micListeningLabel: 'Listening in Mandarin… click Send when ready',
    maleTutorIds: ['zh-wei'],
    voiceHint: 'Tip: Choose a zh-CN Neural/Natural voice (Xiaoxiao, Yunxi, or Google 普通话) for accurate tones.',
  },
];

export const LANGUAGES_BY_ID: Record<LanguageId, LanguageMeta> = LANGUAGE_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<LanguageId, LanguageMeta>
);

export function getLanguageMeta(id?: LanguageId | string | null): LanguageMeta {
  if (id && id in LANGUAGES_BY_ID) {
    return LANGUAGES_BY_ID[id as LanguageId];
  }
  return LANGUAGES_BY_ID.hindi;
}

export interface CefrProfile {
  level: CefrLevel;
  label: string;
  shortLabel: string;
  description: string;
  badgeBg: string;
  badgeText: string;
  speechRateHint: number;
  maxSentences: number;
  aiDirective: string;
  momenHint: string;
}

export const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2'];

export const CEFR_PROFILES: Record<CefrLevel, CefrProfile> = {
  A1: {
    level: 'A1',
    label: 'A1 · Beginner',
    shortLabel: 'A1',
    description: 'Short, slow, simple everyday words & present tense. Ideal for brand-new learners.',
    badgeBg: '#ECFDF5',
    badgeText: '#047857',
    speechRateHint: 0.82,
    maxSentences: 2,
    aiDirective:
      'CEFR A1 (Beginner): Use VERY simple, high-frequency everyday words only, short 5–9 word sentences, mostly present tense, and avoid idioms or complex grammar. Ask ONE very easy, direct question the student can answer in one short phrase.',
    momenHint:
      'DIFFICULTY OVERRIDE — A1 BEGINNER: Keep replies to 1-2 VERY short, simple sentences using only basic beginner words and present tense. Avoid idioms, rare words, and complex clauses. Ask one easy question.',
  },
  A2: {
    level: 'A2',
    label: 'A2 · Elementary',
    shortLabel: 'A2',
    description: 'Simple daily conversations, basic past/future tenses, travel & routine phrasing.',
    badgeBg: '#EFF6FF',
    badgeText: '#1D4ED8',
    speechRateHint: 0.88,
    maxSentences: 2,
    aiDirective:
      'CEFR A2 (Elementary): Use 2 clear, simple sentences about familiar daily topics. You may use basic present, past, and simple future tenses plus simple connectors (and, but, because). Avoid abstract debates or heavy idioms.',
    momenHint:
      'DIFFICULTY OVERRIDE — A2 ELEMENTARY: Use 2 clear, straightforward sentences with everyday vocabulary and basic tenses (present, simple past, near future). Keep grammar accessible and ask one simple follow-up question.',
  },
  B1: {
    level: 'B1',
    label: 'B1 · Intermediate',
    shortLabel: 'B1',
    description: 'Connected speech with reasons, past stories, opinions, and practical roleplays.',
    badgeBg: '#EEF2FF',
    badgeText: '#4338CA',
    speechRateHint: 0.94,
    maxSentences: 2,
    aiDirective:
      'CEFR B1 (Intermediate): Speak naturally in 2 concise, connected sentences using everyday idioms lightly and connectors (because, therefore, although, in my opinion). Mix tenses naturally to encourage fuller answers and explain reasons.',
    momenHint:
      'DIFFICULTY OVERRIDE — B1 INTERMEDIATE: Use 2 natural connected sentences with varied tenses and connectors (because, so, although, however). Push the learner to explain opinions and details with one focused follow-up question.',
  },
  B2: {
    level: 'B2',
    label: 'B2 · Upper-Int.',
    shortLabel: 'B2',
    description: 'Fluent, nuanced discussions, formal registers, subjunctive/conditionals, and debates.',
    badgeBg: '#FDF2F8',
    badgeText: '#BE185D',
    speechRateHint: 1.0,
    maxSentences: 3,
    aiDirective:
      'CEFR B2 (Upper-Intermediate): Speak fluently and naturally in 2–3 nuanced sentences with richer vocabulary, subordinate clauses, conditionals, passive/formal register where appropriate, and subtle counterpoint reasoning.',
    momenHint:
      'DIFFICULTY OVERRIDE — B2 UPPER-INTERMEDIATE: Respond fluently in 2-3 nuanced sentences using natural native phrasing, richer vocabulary, subordinate/conditional clauses, and thoughtful counterpoints. Ask one challenging follow-up question.',
  },
};

export function inferLanguageFromId(id?: string | null): LanguageId {
  if (!id) return 'hindi';
  const clean = id.toLowerCase();
  if (/^(?:sess_|custom_|w_|story_)?fr(?:[-_]|\d)/.test(clean)) return 'french';
  if (/^(?:sess_|custom_|w_|story_)?es(?:[-_]|\d)|^st_sp_/.test(clean)) return 'spanish';
  if (/^(?:sess_|custom_|w_|story_)?ru(?:[-_]|\d)/.test(clean)) return 'russian';
  if (/^(?:sess_|custom_|w_|story_)?zh(?:[-_]|\d)|^st_ch_/.test(clean)) return 'chinese';
  if (/^(?:sess_|custom_|w_|story_)?de(?:[-_]|\d)|^st_ge_/.test(clean)) return 'german';
  if (/^(?:sess_|custom_|w_|story_)?ja(?:[-_]|\d)/.test(clean)) return 'japanese';
  if (/^(?:sess_|custom_|w_|story_)?it(?:[-_]|\d)/.test(clean)) return 'italian';
  return 'hindi';
}

export function getShortLangPrefix(lang: LanguageId): string {
  switch (lang) {
    case 'french':
      return 'fr';
    case 'spanish':
      return 'es';
    case 'russian':
      return 'ru';
    case 'chinese':
      return 'zh';
    case 'german':
      return 'de';
    case 'japanese':
      return 'ja';
    case 'italian':
      return 'it';
    default:
      return 'hi';
  }
}
