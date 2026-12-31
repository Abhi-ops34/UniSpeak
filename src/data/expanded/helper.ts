import type { CefrLevel, LanguageId, TopicCategory, TopicItem } from '../../types';

export interface MiniTopicInput {
  id: string;
  language: LanguageId;
  level: CefrLevel;
  category: TopicCategory;
  title: string;
  titleHindi: string;
  description: string;
  scenarioPrompt: string;
  openingMessageHindi: string;
  openingMessageEnglish: string;
  estimatedMinutes: number;
  iconName: string;
  keyVocab: Array<{ hindi: string; romanized: string; english: string }>;
  seq: number;
}

export function makeExpanded(t: MiniTopicInput): TopicItem & { _seq: number } {
  const palette: Record<CefrLevel, { ringBg: string; accentHex: string }> = {
    A1: { ringBg: '#ECFDF5', accentHex: '#059669' },
    A2: { ringBg: '#EFF6FF', accentHex: '#2563EB' },
    B1: { ringBg: '#EEF2FF', accentHex: '#4F46E5' },
    B2: { ringBg: '#FDF2F8', accentHex: '#BE185D' },
  };
  return {
    id: t.id,
    language: t.language,
    level: t.level,
    category: t.category,
    title: t.title,
    titleHindi: t.titleHindi,
    description: t.description,
    scenarioPrompt: t.scenarioPrompt,
    openingMessageHindi: t.openingMessageHindi,
    openingMessageEnglish: t.openingMessageEnglish,
    estimatedMinutes: t.estimatedMinutes,
    iconName: t.iconName,
    keyVocab: t.keyVocab,
    ringBg: palette[t.level].ringBg,
    accentHex: palette[t.level].accentHex,
    pathOrder: t.seq,
    _seq: t.seq,
  };
}
