import { useState, useMemo, useEffect } from 'react';
import {
  Settings,
  ChevronDown,
  Play,
  Check,
  Search,
  Plus,
  Phone,
  GraduationCap,
  MessageSquare,
  RotateCcw,
  X,
  Clock,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import type {
  CefrLevel,
  ChatSession,
  LanguageId,
  SpeakTab,
  TopicCategory,
  TopicItem,
  TutorPersona,
} from '../types';
import { LanguageFlag, TutorAvatar } from './Icons';
import {
  CEFR_ORDER,
  CEFR_PROFILES,
  LANGUAGE_LIST,
  getLanguageMeta,
} from '../data/languages';
import { getRoadmapSections } from '../data/multilangCurriculum';

const ROADMAP_NODE_IMAGES = {
  debates: '/src/assets/images/photo_debates_1798734098008.jpg',
  grammar: '/src/assets/images/photo_grammar_1798734100299.jpg',
  exams: '/src/assets/images/photo_exams_1798734099509.jpg',
  airport: '/src/assets/images/photo_airport_1798734098152.jpg',
  career: '/src/assets/images/photo_career_1798734099414.jpg',
  everyday: '/src/assets/images/photo_everyday_1798734099220.jpg',
  animal: '/src/assets/images/topic_animal_rescue_1798137131528.jpg',
  cafe: '/src/assets/images/topic_cafe_roleplay_1798137131991.jpg',
  market: '/src/assets/images/topic_delhi_market_1798137131110.jpg',
  train: '/src/assets/images/topic_train_travel_1798137132535.jpg',
} as const;

function getTopicNodeImage(topic: TopicItem): string {
  if (topic.imageUrl) return topic.imageUrl;
  const hay = `${topic.title} ${topic.description} ${topic.id}`.toLowerCase();
  if (/(exam|stamp|quiz|test|review|checkpoint)/.test(hay)) {
    return ROADMAP_NODE_IMAGES.exams;
  }
  if (/(debate|ban|vs\.|helpful or harmful|replace|reduce|climate|pollution|smartphones)/.test(hay)) {
    return ROADMAP_NODE_IMAGES.debates;
  }
  if (/(train|rail|jaipur|fort|history)/.test(hay)) {
    return ROADMAP_NODE_IMAGES.train;
  }
  if (/(airport|flight|luggage|airline|rebook|hotel|trip|travel|journey)/.test(hay)) {
    return hay.includes('train') || hay.includes('ticket')
      ? ROADMAP_NODE_IMAGES.train
      : ROADMAP_NODE_IMAGES.airport;
  }
  if (/(animal|rescue|adopt|pet|dog|cat)/.test(hay)) {
    return ROADMAP_NODE_IMAGES.animal;
  }
  if (/(market|baoli|shopping|street food|food|bazaar)/.test(hay)) {
    return ROADMAP_NODE_IMAGES.market;
  }
  if (/(café|cafe|coffee|restaurant|drink|chai)/.test(hay)) {
    return hay.includes('chai') ? ROADMAP_NODE_IMAGES.everyday : ROADMAP_NODE_IMAGES.cafe;
  }
  if (/(job|interview|internship|career|tech|project|teamwork|office|negotiating|radio|podcast|news)/.test(hay)) {
    return ROADMAP_NODE_IMAGES.career;
  }
  if (/(grammar|gender|ergative|oblique|postposition|subjunctive|clause|conditional|causative|compound|participle|connector|formal hindi|drill)/.test(hay)) {
    return ROADMAP_NODE_IMAGES.grammar;
  }
  const byCategory: Record<TopicCategory, string> = {
    Roleplay: ROADMAP_NODE_IMAGES.cafe,
    'Exams & Study': ROADMAP_NODE_IMAGES.exams,
    'Grammar Practice': ROADMAP_NODE_IMAGES.grammar,
    'My Interests': ROADMAP_NODE_IMAGES.animal,
    Debates: ROADMAP_NODE_IMAGES.debates,
    'Travel & Culture': ROADMAP_NODE_IMAGES.train,
    'Everyday Life': ROADMAP_NODE_IMAGES.everyday,
    'Career & Tech': ROADMAP_NODE_IMAGES.career,
  };
  return byCategory[topic.category] || ROADMAP_NODE_IMAGES.everyday;
}

interface SpeakHubProps {
  activeLanguage: LanguageId;
  activeLevel: CefrLevel;
  onSelectLanguage: (lang: LanguageId) => void;
  onSelectLevel: (lvl: CefrLevel) => void;
  tutors: TutorPersona[];
  selectedTutor: TutorPersona;
  onSelectTutor: (tutorId: string) => void;
  topics: TopicItem[];
  completedTopicIds: string[];
  sessions: ChatSession[];
  onStartTopic: (topic: TopicItem, mode: 'chat' | 'call' | 'teaching') => void;
  onToggleTopicCompleted: (topicId: string) => void;
  onCreateCustomTopic: (topic: Omit<TopicItem, 'id'>) => void;
  onOpenChatSettings: () => void;
  onOpenSession: (session: ChatSession) => void;
}

const CATEGORIES: Array<'All' | TopicCategory> = [
  'All',
  'Roleplay',
  'Exams & Study',
  'Grammar Practice',
  'My Interests',
  'Debates',
  'Travel & Culture',
  'Everyday Life',
  'Career & Tech',
];

const CATEGORY_COLORS: Record<TopicCategory, { bg: string; text: string }> = {
  'My Interests': { bg: '#F3E8FF', text: '#6D28D9' },
  Roleplay: { bg: '#FEF3C7', text: '#B45309' },
  'Exams & Study': { bg: '#E0E7FF', text: '#3730A3' },
  'Grammar Practice': { bg: '#FCE7F3', text: '#BE185D' },
  'Everyday Life': { bg: '#CFFAFE', text: '#0E7490' },
  Debates: { bg: '#FFE4E6', text: '#BE123C' },
  'Travel & Culture': { bg: '#D1FAE5', text: '#047857' },
  'Career & Tech': { bg: '#DBEAFE', text: '#1D4ED8' },
};

export function SpeakHub({
  activeLanguage,
  activeLevel,
  onSelectLanguage,
  onSelectLevel,
  tutors,
  selectedTutor,
  onSelectTutor,
  topics,
  completedTopicIds,
  sessions,
  onStartTopic,
  onToggleTopicCompleted,
  onCreateCustomTopic,
  onOpenChatSettings,
  onOpenSession,
}: SpeakHubProps) {
  const [tab, setTab] = useState<SpeakTab>('path');
  const [tutorMenuOpen, setTutorMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'All' | TopicCategory>('All');
  const [levelFilter, setLevelFilter] = useState<'All' | CefrLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const langMeta = getLanguageMeta(activeLanguage);
  const scriptFont = activeLanguage === 'hindi' ? 'font-hindi' : '';
  const roadmapSections = useMemo(
    () => getRoadmapSections(activeLanguage),
    [activeLanguage]
  );

  const pathTopics = useMemo(
    () =>
      topics
        .filter((t) => typeof t.pathOrder === 'number')
        .sort((a, b) => (a.pathOrder ?? 99) - (b.pathOrder ?? 99)),
    [topics]
  );

  const stepNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    pathTopics.forEach((t, idx) => map.set(t.id, idx + 1));
    return map;
  }, [pathTopics]);

  const getDisplayStepNum = (topic: TopicItem): number | null => {
    if (stepNumberMap.has(topic.id)) return stepNumberMap.get(topic.id)!;
    return typeof topic.pathOrder === 'number' ? topic.pathOrder : null;
  };

  const defaultSelectedTopic = useMemo(() => {
    return (
      pathTopics.find((t) => t.level === activeLevel && !completedTopicIds.includes(t.id)) ||
      pathTopics.find((t) => !completedTopicIds.includes(t.id)) ||
      pathTopics[0] ||
      topics[0]
    );
  }, [pathTopics, completedTopicIds, topics, activeLevel]);

  const [focusedTopicId, setFocusedTopicId] = useState<string>(defaultSelectedTopic.id);

  useEffect(() => {
    setFocusedTopicId(defaultSelectedTopic.id);
    setCategoryFilter('All');
    setLevelFilter('All');
    setSearchQuery('');
  }, [activeLanguage, activeLevel]);

  const activeTopic =
    topics.find((t) => t.id === focusedTopicId) || defaultSelectedTopic;
  const activeStepNum = getDisplayStepNum(activeTopic);
  const defaultStepNum = getDisplayStepNum(defaultSelectedTopic) ?? 1;

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topics.filter((t) => {
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (levelFilter !== 'All' && t.level !== levelFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.titleHindi.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [topics, categoryFilter, levelFilter, searchQuery]);

  const reviewCorrections = useMemo(() => {
    const items: Array<{
      id: string;
      topicTitle: string;
      original: string;
      corrected: string;
      explanation: string;
      grammarTag: string;
      sessionId: string;
    }> = [];
    for (const s of sessions) {
      for (const m of s.messages) {
        if (m.role === 'user' && m.correction && m.correction.hasError) {
          items.push({
            id: `${s.id}_${m.id}`,
            topicTitle: s.topicTitle,
            original: m.content,
            corrected: m.correction.corrected,
            explanation: m.correction.explanation,
            grammarTag: m.correction.grammarTag,
            sessionId: s.id,
          });
        }
      }
    }
    return items;
  }, [sessions]);

  const completedOnPath = pathTopics.filter((t) => completedTopicIds.includes(t.id)).length;
  const sectionCounts = roadmapSections.map((sec) => {
    const items = pathTopics.filter(
      (t) => (t.pathOrder ?? -999) >= sec.range[0] && (t.pathOrder ?? -999) <= sec.range[1]
    );
    const done = items.filter((t) => completedTopicIds.includes(t.id)).length;
    return { total: items.length, done };
  });

  const activeCompleted = completedTopicIds.includes(activeTopic.id);
  const activeCatStyle = CATEGORY_COLORS[activeTopic.category] || { bg: '#EEF0F4', text: '#3F4B66' };

  const overallPct = pathTopics.length > 0 ? Math.round((completedOnPath / pathTopics.length) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-5 sm:py-7 space-y-5">
      {/* Compact Journey Header Card with Language & A1-B2 Difficulty Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] px-4 sm:px-6 py-4 flex flex-col gap-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {/* Circular progress badge */}
            <div className="relative w-12 h-12 rounded-2xl bg-[#EEF2FF] flex items-center justify-center shrink-0">
              <span className="text-[13px] font-extrabold text-[#4F46E5] tabular-nums">
                {overallPct}%
              </span>
              <span
                className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-white flex items-center justify-center shadow-xs"
                aria-hidden="true"
              >
                <LanguageFlag language={activeLanguage} className="w-3 h-2" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[17px] sm:text-[18px] font-extrabold tracking-tight text-[#0F172A] leading-tight">
                  Your {langMeta.name} Journey
                </h1>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#3730A3] tabular-nums">
                  {completedOnPath}/{pathTopics.length} done
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="w-32 sm:w-44 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>
                <span className="text-[12px] text-slate-500 truncate">
                  Next: <strong className="text-slate-700 font-semibold">{defaultSelectedTopic.title}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 flex-wrap">
            {/* Language switcher */}
            <div className="relative">
              <button
                onClick={() => setLangMenuOpen((o) => !o)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition-colors"
                aria-label="Switch language"
              >
                <LanguageFlag language={activeLanguage} className="w-4 h-3 rounded-[2px]" />
                <span className="text-[12.5px] font-semibold text-[#0F172A]">{langMeta.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {langMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setLangMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 z-30 space-y-0.5">
                    {LANGUAGE_LIST.map((lang) => {
                      const active = lang.id === activeLanguage;
                      return (
                        <button
                          key={lang.id}
                          onClick={() => {
                            onSelectLanguage(lang.id);
                            setLangMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-colors ${
                            active ? 'bg-[#EEF2FF] text-[#3730A3]' : 'hover:bg-[#F7F8FC] text-slate-800'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <LanguageFlag language={lang.id} className="w-5 h-3.5 rounded-[2px] shrink-0" />
                            <span className="min-w-0">
                              <span className="block text-[13px] font-semibold leading-tight">{lang.name}</span>
                              <span className="block text-[10.5px] text-slate-500">{lang.nativeName} · A1–B2</span>
                            </span>
                          </span>
                          {active && <Check className="w-4 h-4 text-[#4F46E5] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Tutor switcher */}
            <div className="relative">
              <button
                onClick={() => setTutorMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition-colors"
              >
                <TutorAvatar tutor={selectedTutor} size="sm" />
                <div className="text-left leading-tight">
                  <div className="text-[12.5px] font-semibold text-[#0F172A] flex items-center gap-1">
                    {selectedTutor.name}
                    <span className={`${scriptFont} text-[11px] font-normal text-slate-500 hidden sm:inline`}>
                      {selectedTutor.nameHindi}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-slate-500">{selectedTutor.city}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {tutorMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setTutorMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-30 space-y-1">
                    {tutors.map((t) => {
                      const active = t.id === selectedTutor.id;
                      return (
                        <button
                          key={t.id}
                          onClick={() => {
                            onSelectTutor(t.id);
                            setTutorMenuOpen(false);
                          }}
                          className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-colors ${
                            active ? 'bg-[#EEF2FF]' : 'hover:bg-[#F7F8FC]'
                          }`}
                        >
                          <TutorAvatar tutor={t} size="md" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13.5px] font-semibold text-[#0F172A]">
                                {t.name}{' '}
                                <span className={`${scriptFont} font-normal text-slate-500`}>
                                  {t.nameHindi}
                                </span>
                              </span>
                              {active && <Check className="w-4 h-4 text-[#4F46E5] shrink-0" />}
                            </div>
                            <div className="text-[11px] font-medium text-[#4F46E5]">{t.style}</div>
                            <p className="text-[11.5px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                              {t.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <button
              onClick={onOpenChatSettings}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors shrink-0"
              title="Chat & Voice Settings"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={() => onStartTopic(defaultSelectedTopic, 'teaching')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[12.5px] font-semibold shadow-xs transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume Step {defaultStepNum}</span>
            </button>
          </div>
        </div>

        {/* Active AI Difficulty Mode Switcher (A1 -> B2) */}
        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
              AI Difficulty
            </span>
            <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl">
              {CEFR_ORDER.map((lvl) => {
                const active = activeLevel === lvl;
                const meta = CEFR_PROFILES[lvl];
                return (
                  <button
                    key={lvl}
                    onClick={() => onSelectLevel(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold transition-all ${
                      active
                        ? 'bg-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    style={active ? { color: meta.badgeText } : undefined}
                    title={meta.description}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>
          <span className="text-[12px] text-slate-500 truncate">
            <strong className="font-semibold" style={{ color: CEFR_PROFILES[activeLevel].badgeText }}>
              {CEFR_PROFILES[activeLevel].label}:
            </strong>{' '}
            {CEFR_PROFILES[activeLevel].description}
          </span>
        </div>
      </div>

      {/* Segmented Pill Switcher + Custom Topic button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center p-1 rounded-2xl bg-slate-200/65 max-w-full overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Speaking tabs"
        >
          {[
            { id: 'path' as SpeakTab, label: 'Roadmap', count: pathTopics.length },
            { id: 'explore' as SpeakTab, label: 'Explore', count: topics.length },
            { id: 'review' as SpeakTab, label: 'Review Fixes', count: reviewCorrections.length },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-xl text-[13px] whitespace-nowrap transition-all ${
                  active
                    ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                    : 'text-slate-600 font-medium hover:text-[#0F172A]'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                    active ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'bg-slate-300/60 text-slate-600'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setCustomModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold text-[#4F46E5] bg-white border border-indigo-200 hover:bg-[#EEF2FF] transition-colors whitespace-nowrap shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Custom Topic</span>
        </button>
      </div>

      {/* TAB 1: Vertical Circular Roadmap */}
      {tab === 'path' && (
        <div className="space-y-6 pb-20 lg:pb-0">
          {/* Compact Section Progress & Quick-Jump Bar */}
          <div
            className={`flex overflow-x-auto no-scrollbar snap-x gap-2.5 -mx-4 px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:grid ${
              roadmapSections.length === 4
                ? 'sm:grid-cols-4'
                : roadmapSections.length === 6
                  ? 'sm:grid-cols-3 lg:grid-cols-6'
                  : 'sm:grid-cols-5'
            }`}
          >
            {roadmapSections.map((sec, sIdx) => {
              const counts = sectionCounts[sIdx];
              const pct = counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0;
              const isDone = counts.done === counts.total && counts.total > 0;
              return (
                <button
                  key={sec.id}
                  onClick={() =>
                    document
                      .getElementById(sec.id)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="shrink-0 w-[132px] sm:w-auto snap-start text-left p-3 rounded-xl bg-white border border-neutral-200 hover:border-[#4F46E5]/50 active:scale-[0.98] transition-all group"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold text-neutral-500 tabular-nums">
                      Section {sec.num}
                    </span>
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        isDone ? 'text-emerald-700' : 'text-[#4F46E5]'
                      }`}
                    >
                      {counts.done}/{counts.total}
                    </span>
                  </div>
                  <div className="text-[13px] font-semibold text-neutral-900 group-hover:text-[#4F46E5] truncate">
                    {sec.short}
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isDone ? 'bg-emerald-600' : 'bg-[#4F46E5]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* 2-Column Roadmap + Sticky Preview Card (centered column on tablet, 2-col on PC) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start max-w-3xl mx-auto lg:max-w-none">
            {/* Left: Winding Curved S-Road with Circular Image Medallions */}
            <div className="lg:col-span-7 space-y-8">
              {roadmapSections.map((sec, sIdx) => {
                const secItems = pathTopics.filter(
                  (t) => (t.pathOrder ?? -999) >= sec.range[0] && (t.pathOrder ?? -999) <= sec.range[1]
                );
                if (secItems.length === 0) return null;

                const ROW_HEIGHT = 104;
                const LANE_WIDTH = 104;
                const points = secItems.map((_, i) => ({
                  x: (sIdx + i) % 2 === 0 ? 26 : 78,
                  y: i * ROW_HEIGHT + ROW_HEIGHT / 2,
                }));
                const totalHeight = secItems.length * ROW_HEIGHT;

                const buildFullPath = () => {
                  if (points.length === 1) {
                    return `M ${points[0].x} ${points[0].y - 1} L ${points[0].x} ${points[0].y + 1}`;
                  }
                  return points
                    .map((p, i) => {
                      if (i === 0) return `M ${p.x} ${p.y}`;
                      const prev = points[i - 1];
                      const ctrlOffset = 52;
                      return `C ${prev.x} ${prev.y + ctrlOffset}, ${p.x} ${p.y - ctrlOffset}, ${p.x} ${p.y}`;
                    })
                    .join(' ');
                };

                const fullRoadPath = buildFullPath();
                const segments = secItems.slice(0, -1).map((topic, i) => {
                  const p1 = points[i];
                  const p2 = points[i + 1];
                  const ctrlOffset = 52;
                  return {
                    id: `${topic.id}_seg`,
                    d: `M ${p1.x} ${p1.y} C ${p1.x} ${p1.y + ctrlOffset}, ${p2.x} ${p2.y - ctrlOffset}, ${p2.x} ${p2.y}`,
                    completed: completedTopicIds.includes(topic.id),
                  };
                });

                const firstCompleted = completedTopicIds.includes(secItems[0].id);
                const lastCompleted = completedTopicIds.includes(secItems[secItems.length - 1].id);

                return (
                  <section key={sec.id} id={sec.id} className="scroll-mt-6">
                    {/* Section header card */}
                    <div className="rounded-2xl bg-white border border-neutral-200 px-5 py-4 mb-3">
                      <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[#4F46E5] mb-1">
                        <span>{sec.badge}</span>
                        <span className="tabular-nums text-neutral-500">
                          {sectionCounts[sIdx]?.done ?? 0}/
                          {sectionCounts[sIdx]?.total ?? 10} done
                        </span>
                      </div>
                      <h2 className="text-[17px] font-bold text-neutral-900 leading-snug">
                        {sec.title}
                      </h2>
                      <p className="text-[12.5px] text-neutral-500 mt-1 leading-relaxed">
                        {sec.subtitle}
                      </p>
                    </div>

                    {/* Curved road SVG + alternating step rows */}
                    <div className="relative">
                      <svg
                        width={LANE_WIDTH}
                        height={totalHeight}
                        viewBox={`0 0 ${LANE_WIDTH} ${totalHeight}`}
                        className="absolute left-0 top-0 pointer-events-none overflow-visible"
                        aria-hidden="true"
                      >
                        {/* Grounded ambient road shadow */}
                        <path
                          d={fullRoadPath}
                          fill="none"
                          stroke="rgba(15, 23, 42, 0.14)"
                          strokeWidth={38}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          transform="translate(0, 4)"
                        />
                        {/* Outer shoulder / curb */}
                        <path
                          d={fullRoadPath}
                          fill="none"
                          stroke="#CBD5E1"
                          strokeWidth={34}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {/* Painted white highway edge stripe */}
                        <path
                          d={fullRoadPath}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={29}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {/* Dark slate asphalt tarmac */}
                        <path
                          d={fullRoadPath}
                          fill="none"
                          stroke="#1E2430"
                          strokeWidth={24}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {/* Subtle center sheen for depth */}
                        <path
                          d={fullRoadPath}
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.06)"
                          strokeWidth={14}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {/* Dashed warm-gold center highway markings */}
                        <path
                          d={fullRoadPath}
                          fill="none"
                          stroke="#FBBF24"
                          strokeWidth={2.5}
                          strokeDasharray="7 9"
                          strokeLinecap="round"
                        />

                        {/* Completed emerald highway overlay segments */}
                        {segments
                          .filter((seg) => seg.completed)
                          .map((seg) => (
                            <g key={seg.id}>
                              <path
                                d={seg.d}
                                fill="none"
                                stroke="#10B981"
                                strokeWidth={34}
                                strokeLinecap="round"
                              />
                              <path
                                d={seg.d}
                                fill="none"
                                stroke="#ECFDF5"
                                strokeWidth={29}
                                strokeLinecap="round"
                              />
                              <path
                                d={seg.d}
                                fill="none"
                                stroke="#112E28"
                                strokeWidth={24}
                                strokeLinecap="round"
                              />
                              <path
                                d={seg.d}
                                fill="none"
                                stroke="rgba(255, 255, 255, 0.07)"
                                strokeWidth={14}
                                strokeLinecap="round"
                              />
                              <path
                                d={seg.d}
                                fill="none"
                                stroke="#34D399"
                                strokeWidth={2.5}
                                strokeDasharray="7 9"
                                strokeLinecap="round"
                              />
                            </g>
                          ))}

                        {/* Start / Finish cul-de-sac rings beneath first & last stops */}
                        <circle
                          cx={points[0].x}
                          cy={points[0].y}
                          r={20}
                          fill={firstCompleted ? '#112E28' : '#1E2430'}
                          stroke={firstCompleted ? '#10B981' : '#CBD5E1'}
                          strokeWidth={3}
                        />
                        {points.length > 1 && (
                          <circle
                            cx={points[points.length - 1].x}
                            cy={points[points.length - 1].y}
                            r={20}
                            fill={lastCompleted ? '#112E28' : '#1E2430'}
                            stroke={lastCompleted ? '#10B981' : '#CBD5E1'}
                            strokeWidth={3}
                          />
                        )}
                      </svg>

                      {/* Step rows */}
                      <div>
                        {secItems.map((topic, i) => {
                          const completed = completedTopicIds.includes(topic.id);
                          const isSelected = activeTopic.id === topic.id;
                          const catStyle =
                            CATEGORY_COLORS[topic.category] || { bg: '#EEF0F4', text: '#3F4B66' };
                          const nodeImage = getTopicNodeImage(topic);
                          const pt = points[i];

                          return (
                            <div
                              key={topic.id}
                              className="relative flex items-center gap-3 sm:gap-4"
                              style={{ height: ROW_HEIGHT }}
                            >
                              {/* Fixed winding road lane holding the circular image medallion */}
                              <div
                                className="relative shrink-0 h-full"
                                style={{ width: LANE_WIDTH }}
                              >
                                <button
                                  onClick={() => {
                                    setFocusedTopicId(topic.id);
                                    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                      setMobileSheetOpen(true);
                                    }
                                  }}
                                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full transition-all duration-200 ${
                                    isSelected
                                      ? 'ring-[4px] ring-[#4F46E5] ring-offset-2 ring-offset-[#F7F8FC] shadow-lg scale-105'
                                      : completed
                                        ? 'ring-[3px] ring-emerald-500 ring-offset-2 ring-offset-[#F7F8FC] shadow-md hover:scale-105'
                                        : 'ring-[3px] ring-white shadow-md hover:scale-105'
                                  }`}
                                  style={{
                                    left: pt.x,
                                    ...(!completed && !isSelected
                                      ? { backgroundColor: topic.ringBg || catStyle.bg }
                                      : undefined),
                                  }}
                                  aria-label={`Select step ${getDisplayStepNum(topic) ?? i + 1}: ${topic.title}`}
                                >
                                  <div className="w-full h-full rounded-full overflow-hidden">
                                    <img
                                      src={nodeImage}
                                      alt={topic.title}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <span
                                    className={`absolute -top-1 -left-1 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums border border-white shadow-xs ${
                                      completed
                                        ? 'bg-emerald-600 text-white'
                                        : isSelected
                                          ? 'bg-[#4F46E5] text-white'
                                          : 'bg-white text-neutral-700'
                                    }`}
                                  >
                                    {getDisplayStepNum(topic) ?? i + 1}
                                  </span>
                                  {completed && (
                                    <span
                                      className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-white shadow-xs"
                                      aria-label="Completed"
                                    >
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    </span>
                                  )}
                                </button>
                              </div>

                              {/* Clickable roadmap step card */}
                              <button
                                onClick={() => {
                                  setFocusedTopicId(topic.id);
                                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                    setMobileSheetOpen(true);
                                  }
                                }}
                                className={`flex-1 min-w-0 text-left px-4 py-3 rounded-2xl border transition-all ${
                                  isSelected
                                    ? 'bg-white border-[#4F46E5] shadow-sm'
                                    : 'bg-white/95 border-neutral-200 hover:bg-white hover:border-[#B6C0BA] hover:shadow-xs'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className={`${scriptFont} text-[13px] text-neutral-500 leading-snug truncate`}>
                                      {topic.titleHindi}
                                    </div>
                                    <div className="text-[14.5px] font-semibold text-neutral-900 leading-snug truncate">
                                      {topic.title}
                                    </div>
                                  </div>
                                  <span
                                    className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                                    style={{ backgroundColor: catStyle.bg, color: catStyle.text }}
                                  >
                                    {topic.level}
                                  </span>
                                </div>
                                <div className="mt-1 flex items-center gap-2 text-[11.5px] text-neutral-500">
                                  <span>{topic.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">{topic.estimatedMinutes} min</span>
                                  {completed && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-emerald-700 font-semibold">Done</span>
                                    </>
                                  )}
                                </div>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Right: Sticky Step Preview & Launch Card (PC desktop) */}
            <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-6">
              <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-[0_14px_40px_rgba(15,23,42,0.08)]">
                <div className="h-1.5 w-full bg-gradient-to-r from-[#4F46E5] via-indigo-400 to-emerald-400" aria-hidden="true" />
                {activeTopic.imageUrl ? (
                  <div className="aspect-[16/9] bg-[#E6EAE6] overflow-hidden">
                    <img
                      src={activeTopic.imageUrl}
                      alt={activeTopic.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="px-6 pt-5 flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-neutral-200 shadow-xs">
                      <img
                        src={getTopicNodeImage(activeTopic)}
                        alt={activeTopic.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold text-[#4F46E5] tabular-nums">
                        {activeStepNum
                          ? `Step ${activeStepNum} of ${pathTopics.length}`
                          : activeTopic.category}
                      </div>
                      <div className="text-[13px] text-neutral-500 truncate">
                        {activeTopic.category} · {activeTopic.level} · {activeTopic.estimatedMinutes} min
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-6 space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                        {activeStepNum && (
                          <span className="font-semibold text-[#4F46E5] tabular-nums">
                            Step {activeStepNum} of {pathTopics.length}
                          </span>
                        )}
                        <span aria-hidden="true" className="text-[#C0C7C2]">·</span>
                        <span
                          className="font-semibold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: activeCatStyle.bg, color: activeCatStyle.text }}
                        >
                          {activeTopic.category}
                        </span>
                        <span className="text-neutral-500 tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {activeTopic.estimatedMinutes} min
                        </span>
                      </div>
                      <h2 className="text-[20px] font-bold text-neutral-900 leading-snug">
                        {activeTopic.title}
                      </h2>
                      <div className={`${scriptFont} text-[15px] text-neutral-600`}>
                        {activeTopic.titleHindi}
                      </div>
                    </div>

                    <button
                      onClick={() => onToggleTopicCompleted(activeTopic.id)}
                      className={`p-2 rounded-xl border transition-colors shrink-0 ${
                        activeCompleted
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-[#F7F8FC] border-neutral-200 text-neutral-500 hover:text-neutral-900'
                      }`}
                      title={activeCompleted ? 'Mark incomplete' : 'Mark step done'}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                  </div>

                  <p className="text-[13.5px] leading-relaxed text-neutral-600">
                    {activeTopic.description}
                  </p>

                  {activeTopic.keyVocab && activeTopic.keyVocab.length > 0 && (
                    <div>
                      <div className="text-[11.5px] font-semibold text-neutral-500 mb-2">
                        Key vocabulary
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeTopic.keyVocab.slice(0, 6).map((v) => (
                          <span
                            key={v.hindi}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-neutral-100 text-[12px]"
                          >
                            <span className={`${scriptFont} font-medium text-neutral-900`}>
                              {v.hindi}
                            </span>
                            <span className="text-neutral-500">{v.english}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Launch Actions */}
                  <div className="space-y-2 pt-1">
                    <button
                      onClick={() => onStartTopic(activeTopic, 'teaching')}
                      className="w-full py-3 px-4 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>Start Teaching Mode</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => onStartTopic(activeTopic, 'call')}
                        className="py-2.5 px-3 rounded-xl bg-white border border-neutral-200 hover:bg-[#F7F8FC] text-[13px] font-semibold text-neutral-900 flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#4F46E5]" />
                        <span>Call Mode</span>
                      </button>
                      <button
                        onClick={() => onStartTopic(activeTopic, 'chat')}
                        className="py-2.5 px-3 rounded-xl bg-white border border-neutral-200 hover:bg-[#F7F8FC] text-[13px] font-semibold text-neutral-900 flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-neutral-600" />
                        <span>Free Chat</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>

          {/* Phone & Tablet floating quick-launch pill (sits cleanly above bottom tab bar) */}
          <div className="lg:hidden fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom))] inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[460px] z-20">
            <div className="bg-white/95 backdrop-blur-md border border-neutral-200 rounded-2xl shadow-[0_8px_30px_rgba(15,23,42,0.12)] px-3 py-2.5 flex items-center gap-3">
              <button
                onClick={() => setMobileSheetOpen(true)}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
              >
                <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 ring-2 ring-[#4F46E5]/30">
                  <img
                    src={getTopicNodeImage(activeTopic)}
                    alt={activeTopic.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-bold text-[#4F46E5] tabular-nums">
                    {activeStepNum ? `Step ${activeStepNum} · Tap for details` : activeTopic.category}
                  </div>
                  <div className="text-[13px] font-semibold text-neutral-900 truncate">
                    {activeTopic.title}
                  </div>
                </div>
              </button>
              <button
                onClick={() => onStartTopic(activeTopic, 'teaching')}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4F46E5] active:bg-[#4338CA] text-white text-[13px] font-semibold shadow-xs"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start</span>
              </button>
            </div>
          </div>

          {/* Phone & Tablet Slide-Up Step Preview Sheet */}
          {mobileSheetOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex items-end sm:items-center justify-center">
              <div
                className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
                onClick={() => setMobileSheetOpen(false)}
                aria-hidden="true"
              />
              <div className="relative z-10 w-full sm:max-w-lg max-h-[88dvh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                {/* Drag handle bar */}
                <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm flex items-center justify-between px-5 pt-3 pb-2 border-b border-neutral-100">
                  <div className="w-8" />
                  <div className="w-10 h-1 rounded-full bg-neutral-300" aria-hidden="true" />
                  <button
                    onClick={() => setMobileSheetOpen(false)}
                    className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center"
                    aria-label="Close step details"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {activeTopic.imageUrl ? (
                  <div className="aspect-[16/9] bg-[#E6EAE6] overflow-hidden">
                    <img
                      src={activeTopic.imageUrl}
                      alt={activeTopic.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="px-5 pt-4 flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-neutral-200 shadow-xs">
                      <img
                        src={getTopicNodeImage(activeTopic)}
                        alt={activeTopic.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold text-[#4F46E5] tabular-nums">
                        {activeStepNum
                          ? `Step ${activeStepNum} of ${pathTopics.length}`
                          : activeTopic.category}
                      </div>
                      <div className="text-[13px] text-neutral-500 truncate">
                        {activeTopic.category} · {activeTopic.level} · {activeTopic.estimatedMinutes} min
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                        {activeStepNum && (
                          <span className="font-semibold text-[#4F46E5] tabular-nums">
                            Step {activeStepNum} of {pathTopics.length}
                          </span>
                        )}
                        <span
                          className="font-semibold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: activeCatStyle.bg, color: activeCatStyle.text }}
                        >
                          {activeTopic.category}
                        </span>
                        <span className="text-neutral-500 tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {activeTopic.estimatedMinutes} min
                        </span>
                      </div>
                      <h2 className="text-[19px] font-bold text-neutral-900 leading-snug">
                        {activeTopic.title}
                      </h2>
                      <div className={`${scriptFont} text-[15px] text-neutral-600`}>
                        {activeTopic.titleHindi}
                      </div>
                    </div>
                    <button
                      onClick={() => onToggleTopicCompleted(activeTopic.id)}
                      className={`p-2.5 rounded-xl border transition-colors shrink-0 ${
                        activeCompleted
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-[#F7F8FC] border-neutral-200 text-neutral-500'
                      }`}
                      title={activeCompleted ? 'Mark incomplete' : 'Mark step done'}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                  </div>

                  <p className="text-[13.5px] leading-relaxed text-neutral-600">
                    {activeTopic.description}
                  </p>

                  {activeTopic.keyVocab && activeTopic.keyVocab.length > 0 && (
                    <div>
                      <div className="text-[11.5px] font-semibold text-neutral-500 mb-2">
                        Key vocabulary
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeTopic.keyVocab.slice(0, 6).map((v) => (
                          <span
                            key={v.hindi}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-neutral-100 text-[12px]"
                          >
                            <span className={`${scriptFont} font-medium text-neutral-900`}>
                              {v.hindi}
                            </span>
                            <span className="text-neutral-500">{v.english}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5 pt-1">
                    <button
                      onClick={() => {
                        setMobileSheetOpen(false);
                        onStartTopic(activeTopic, 'teaching');
                      }}
                      className="w-full py-3.5 px-4 rounded-xl bg-[#4F46E5] active:bg-[#4338CA] text-white text-[14.5px] font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>Start Teaching Mode</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        onClick={() => {
                          setMobileSheetOpen(false);
                          onStartTopic(activeTopic, 'call');
                        }}
                        className="py-3 px-3 rounded-xl bg-white border border-neutral-200 active:bg-neutral-50 text-[13.5px] font-semibold text-neutral-900 flex items-center justify-center gap-1.5"
                      >
                        <Phone className="w-4 h-4 text-[#4F46E5]" />
                        <span>Call Mode</span>
                      </button>
                      <button
                        onClick={() => {
                          setMobileSheetOpen(false);
                          onStartTopic(activeTopic, 'chat');
                        }}
                        className="py-3 px-3 rounded-xl bg-white border border-neutral-200 active:bg-neutral-50 text-[13.5px] font-semibold text-neutral-900 flex items-center justify-center gap-1.5"
                      >
                        <MessageSquare className="w-4 h-4 text-neutral-600" />
                        <span>Free Chat</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Explore Topics */}
      {tab === 'explore' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {CATEGORIES.map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#4F46E5] text-white'
                          : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div className="relative w-full lg:w-72 shrink-0">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search topics in English or ${langMeta.name}…`}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-neutral-200 text-[13px] text-neutral-900 placeholder:text-[#869094] focus:outline-none focus:border-[#4F46E5]"
                />
              </div>
            </div>
            {/* CEFR Level Filter Pills (A1 - B2) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                Level
              </span>
              {(['All', ...CEFR_ORDER] as const).map((lvl) => {
                const active = levelFilter === lvl;
                return (
                  <button
                    key={lvl}
                    onClick={() => setLevelFilter(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-[12px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F172A] text-white'
                        : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredTopics.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-2xl border border-neutral-200 text-[14px] text-neutral-500">
              No matching topics found. Try clearing your filter or create a custom topic.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTopics.map((topic) => {
                const completed = completedTopicIds.includes(topic.id);
                const catStyle = CATEGORY_COLORS[topic.category] || { bg: '#EEF0F4', text: '#3F4B66' };
                return (
                  <article
                    key={topic.id}
                    className="flex flex-col bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:border-[#B6C0BA] transition-colors"
                  >
                    {topic.imageUrl && (
                      <div className="aspect-[16/9] bg-[#E6EAE6] overflow-hidden">
                        <img
                          src={topic.imageUrl}
                          alt={topic.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: catStyle.bg, color: catStyle.text }}
                        >
                          {topic.category}
                        </span>
                        <span className="text-[11.5px] text-neutral-500 tabular-nums">
                          {topic.level} · {topic.estimatedMinutes}m
                          {completed ? ' · Done' : ''}
                        </span>
                      </div>
                      <div className={`${scriptFont} text-[13.5px] text-neutral-500`}>
                        {topic.titleHindi}
                      </div>
                      <h3 className="text-[15.5px] font-bold text-neutral-900 leading-snug mt-0.5">
                        {topic.title}
                      </h3>
                      <p className="text-[12.5px] text-neutral-500 leading-relaxed mt-1.5 line-clamp-2 flex-1">
                        {topic.description}
                      </p>
                      <div className="mt-4 pt-3 border-t border-[#ECEFED] flex items-center gap-2">
                        <button
                          onClick={() => onStartTopic(topic, 'teaching')}
                          className="flex-1 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[12px] font-semibold flex items-center justify-center gap-1 transition-colors"
                        >
                          <Play className="w-3 h-3" />
                          <span>Teaching</span>
                        </button>
                        <button
                          onClick={() => onStartTopic(topic, 'call')}
                          className="px-3 py-2 rounded-lg border border-neutral-200 hover:bg-[#F7F8FC] text-[12px] font-medium text-neutral-900"
                        >
                          Call
                        </button>
                        <button
                          onClick={() => onStartTopic(topic, 'chat')}
                          className="px-3 py-2 rounded-lg border border-neutral-200 hover:bg-[#F7F8FC] text-[12px] font-medium text-neutral-600"
                        >
                          Chat
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Review Fixes */}
      {tab === 'review' && (
        <div>
          {reviewCorrections.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 py-16 px-6 text-center max-w-lg mx-auto">
              <div className="flex justify-center mb-3">
                <TutorAvatar tutor={selectedTutor} size="lg" />
              </div>
              <h3 className="text-[17px] font-bold text-neutral-900">No saved fixes yet</h3>
              <p className="text-[13.5px] text-neutral-500 mt-1.5 leading-relaxed">
                Practice in Teaching Mode or a structured quiz and your grammar corrections will show up right here to review.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviewCorrections.map((item) => {
                const parent = sessions.find((s) => s.id === item.sessionId);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-neutral-200 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="text-[11.5px] font-semibold text-neutral-500">
                        {item.topicTitle} · {item.grammarTag}
                      </div>
                      <div className={`${scriptFont} text-[14.5px] text-[#7D878B] line-through`}>
                        {item.original}
                      </div>
                      <div className={`${scriptFont} text-[15.5px] font-semibold text-[#4F46E5]`}>
                        {item.corrected}
                      </div>
                      <p className="text-[13px] text-neutral-600">{item.explanation}</p>
                    </div>
                    {parent && (
                      <button
                        onClick={() => onOpenSession(parent)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-[12px] font-semibold hover:bg-[#E0E7FF] shrink-0 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Open Chat</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create Custom Topic Modal */}
      {customModalOpen && (
        <CustomTopicModal
          language={activeLanguage}
          defaultLevel={activeLevel}
          onClose={() => setCustomModalOpen(false)}
          onCreate={(data) => {
            onCreateCustomTopic(data);
            setCustomModalOpen(false);
            setTab('explore');
          }}
        />
      )}
    </div>
  );
}

function CustomTopicModal({
  language,
  defaultLevel,
  onClose,
  onCreate,
}: {
  language: LanguageId;
  defaultLevel: CefrLevel;
  onClose: () => void;
  onCreate: (topic: Omit<TopicItem, 'id'>) => void;
}) {
  const langMeta = getLanguageMeta(language);
  const scriptFont = language === 'hindi' ? 'font-hindi' : '';
  const [title, setTitle] = useState('');
  const [titleHindi, setTitleHindi] = useState('');
  const [category, setCategory] = useState<TopicCategory>('Roleplay');
  const [level, setLevel] = useState<CefrLevel>(defaultLevel);
  const [scenarioPrompt, setScenarioPrompt] = useState('');
  const [openingMessageHindi, setOpeningMessageHindi] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !scenarioPrompt.trim()) return;
    onCreate({
      language,
      title: title.trim(),
      titleHindi: titleHindi.trim() || title.trim(),
      category,
      level,
      description: scenarioPrompt.trim(),
      scenarioPrompt: scenarioPrompt.trim(),
      openingMessageHindi: openingMessageHindi.trim() || langMeta.defaultOpeningLine,
      openingMessageEnglish: langMeta.defaultOpeningEnglish,
      estimatedMinutes: 8,
      keyVocab: [],
      iconName: 'MessageCircle',
      isCustom: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]">
      <div className="bg-white rounded-2xl border border-neutral-200 w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100">
          <h2 className="text-[17px] font-bold text-neutral-900">
            Create Custom {langMeta.name} Topic
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-[#F7F8FC]"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-neutral-600">Title (English)</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Renting an apartment"
                className="w-full px-3 py-2 text-[13.5px] border border-neutral-200 rounded-xl focus:outline-none focus:border-[#4F46E5]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-neutral-600">
                Title ({langMeta.name})
              </span>
              <input
                type="text"
                value={titleHindi}
                onChange={(e) => setTitleHindi(e.target.value)}
                placeholder={langMeta.placeholderTitleNative}
                className={`w-full px-3 py-2 text-[13.5px] ${scriptFont} border border-neutral-200 rounded-xl focus:outline-none focus:border-[#4F46E5]`}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-neutral-600">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TopicCategory)}
                className="w-full px-3 py-2 text-[13.5px] border border-neutral-200 rounded-xl focus:outline-none focus:border-[#4F46E5]"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-neutral-600">Level (A1–B2)</span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as CefrLevel)}
                className="w-full px-3 py-2 text-[13.5px] border border-neutral-200 rounded-xl focus:outline-none focus:border-[#4F46E5]"
              >
                {CEFR_ORDER.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {CEFR_PROFILES[lvl].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[12px] font-semibold text-neutral-600">Roleplay Prompt</span>
            <textarea
              required
              rows={3}
              value={scenarioPrompt}
              onChange={(e) => setScenarioPrompt(e.target.value)}
              placeholder={`You are a polite landlord explaining rent, deposit, and house rules in ${langMeta.name}.`}
              className="w-full px-3 py-2 text-[13.5px] border border-neutral-200 rounded-xl focus:outline-none focus:border-[#4F46E5]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-semibold text-neutral-600">
              Opening {langMeta.name} Line (optional)
            </span>
            <input
              type="text"
              value={openingMessageHindi}
              onChange={(e) => setOpeningMessageHindi(e.target.value)}
              placeholder={langMeta.placeholderOpeningNative}
              className={`w-full px-3 py-2 text-[13.5px] ${scriptFont} border border-neutral-200 rounded-xl focus:outline-none focus:border-[#4F46E5]`}
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-[13px] font-medium text-neutral-600 hover:text-neutral-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold rounded-xl bg-[#4F46E5] text-white hover:bg-[#4338CA] transition-colors"
            >
              Create Topic
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
