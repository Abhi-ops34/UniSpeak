import { useState, useMemo } from 'react';
import {
  Volume2,
  Trash2,
  Plus,
  Search,
  RotateCcw,
  BookOpen,
  Sparkles,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import type { LanguageId, LearnerProfile, SavedStory, TunnelConfig, VocabItem } from '../types';
import { getLanguageMeta, getShortLangPrefix } from '../data/languages';
import { speakText } from '../utils/speech';
import { HoverHindiText } from './HoverHindiText';

interface VocabularySectionProps {
  mode: 'words' | 'flashcards' | 'stories';
  onChangeMode: (mode: 'words' | 'flashcards' | 'stories') => void;
  vocab: VocabItem[];
  onAddWord: (item: Omit<VocabItem, 'id' | 'addedAt' | 'ease' | 'interval' | 'reps' | 'nextReview'>) => void;
  onDeleteWord: (id: string) => void;
  onReviewCard: (id: string, quality: 'again' | 'hard' | 'good' | 'easy') => void;
  stories: SavedStory[];
  onAddStory: (story: SavedStory) => void;
  profile: LearnerProfile;
  tunnel: TunnelConfig;
  onLookupWord: (word: string, contextSentence: string, sourceLabel: string) => void;
}

export function VocabularySection({
  mode,
  onChangeMode,
  vocab,
  onAddWord,
  onDeleteWord,
  onReviewCard,
  stories,
  onAddStory,
  profile,
  tunnel,
  onLookupWord,
}: VocabularySectionProps) {
  const activeLanguage: LanguageId = profile.activeLanguage || 'hindi';
  const langMeta = getLanguageMeta(activeLanguage);
  const scriptFont = activeLanguage === 'hindi' ? 'font-hindi' : '';

  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newHindi, setNewHindi] = useState('');
  const [newRom, setNewRom] = useState('');
  const [newEng, setNewEng] = useState('');
  const [newPos, setNewPos] = useState('Noun');
  const [newExHi, setNewExHi] = useState('');

  // Flashcard state
  const [flipped, setFlipped] = useState(false);
  const [showHintRom, setShowHintRom] = useState(profile.showTransliteration);
  const [cardIndex, setCardIndex] = useState(0);
  const [reviewedToday, setReviewedToday] = useState(0);

  // AI Story state
  const [storyTheme, setStoryTheme] = useState(`A lively afternoon conversation in ${langMeta.name}`);
  const [storyLoading, setStoryLoading] = useState(false);
  const [storyError, setStoryError] = useState('');
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>(() =>
    vocab.slice(0, 4).map((v) => v.id)
  );
  const [showStoryTranslation, setShowStoryTranslation] = useState<Record<string, boolean>>({});

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vocab;
    return vocab.filter(
      (v) =>
        v.hindi.includes(q) ||
        v.english.toLowerCase().includes(q) ||
        v.romanized.toLowerCase().includes(q) ||
        v.source.toLowerCase().includes(q)
    );
  }, [vocab, search]);

  const orderedDeck = useMemo(() => {
    const list = [...vocab];
    if (profile.flashcardOrder === 'due-first') {
      list.sort((a, b) => new Date(a.nextReview).getTime() - new Date(b.nextReview).getTime());
    } else if (profile.flashcardOrder === 'newest-first') {
      list.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
    } else {
      list.sort((a, b) => a.id.localeCompare(b.id));
    }
    return list;
  }, [vocab, profile.flashcardOrder]);

  const activeCard = orderedDeck[cardIndex % Math.max(1, orderedDeck.length)];

  const dueCount = useMemo(
    () => vocab.filter((v) => new Date(v.nextReview).getTime() <= Date.now()).length,
    [vocab]
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHindi.trim() || !newEng.trim()) return;
    onAddWord({
      language: activeLanguage,
      hindi: newHindi.trim(),
      romanized: newRom.trim(),
      english: newEng.trim(),
      partOfSpeech: newPos,
      exampleHindi: newExHi.trim(),
      exampleEnglish: '',
      source: 'Added manually',
    });
    setNewHindi('');
    setNewRom('');
    setNewEng('');
    setNewExHi('');
    setShowAddForm(false);
  };

  const handleRate = (quality: 'again' | 'hard' | 'good' | 'easy') => {
    if (!activeCard) return;
    onReviewCard(activeCard.id, quality);
    setFlipped(false);
    setReviewedToday((c) => c + 1);
    setCardIndex((i) => (i + 1) % Math.max(1, orderedDeck.length));
  };

  const handleGenerateStory = async () => {
    const targetWords = vocab
      .filter((v) => selectedWordIds.includes(v.id))
      .map((v) => `${v.hindi} (${v.english})`);
    const wordsToUse = targetWords.length > 0 ? targetWords : vocab.slice(0, 4).map((v) => v.hindi);

    setStoryLoading(true);
    setStoryError('');
    try {
      const res = await fetch('/api/kaggle/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tunnelUrl: tunnel.url,
          model: tunnel.model,
          apiFormat: tunnel.apiFormat,
          task: 'story',
          language: activeLanguage,
          level: profile.level,
          text: wordsToUse.join(', '),
          context: storyTheme,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.data?.hindiStory) {
        const created: SavedStory = {
          id: `story_${getShortLangPrefix(activeLanguage)}_${Date.now()}`,
          language: activeLanguage,
          titleHindi: String(data.data.titleHindi || `${langMeta.name} Story`),
          titleEnglish: String(data.data.titleEnglish || storyTheme),
          hindiStory: String(data.data.hindiStory),
          englishTranslation: String(data.data.englishTranslation || ''),
          comprehensionQuestion: String(data.data.comprehensionQuestion || ''),
          wordsUsed: wordsToUse,
          createdAt: new Date().toISOString(),
        };
        onAddStory(created);
      } else {
        setStoryError(
          'Custom story generation is unavailable right now. Try reading a dialogue in Immersion or practicing a roleplay!'
        );
      }
    } catch {
      setStoryError('Custom story generation is unavailable right now. Please try again later.');
    } finally {
      setStoryLoading(false);
    }
  };

  const renderClickableStory = (text: string, source: string) => (
    <HoverHindiText
      text={text}
      sourceLabel={source}
      tunnel={tunnel}
      vocab={vocab}
      language={activeLanguage}
      level={profile.level}
      onClickWord={onLookupWord}
      className={`${scriptFont} text-[17px] leading-[1.95] text-neutral-900`}
      hoverDelayMs={0}
    />
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Vocabulary &amp; Memory</h1>
          <p className="text-sm text-neutral-500 mt-0.5 tabular-nums">
            {vocab.length} saved words · {dueCount} flashcards due for review · {stories.length} stories
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-xl w-fit">
          {(
            [
              ['words', 'Saved Words'],
              ['flashcards', 'Flashcards'],
              ['stories', 'Custom Stories'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => onChangeMode(val)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === val
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* SAVED WORDS */}
      {mode === 'words' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${langMeta.name}, pronunciation, or English…`}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
            <button
              onClick={() => setShowAddForm((o) => !o)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Word
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddSubmit}
              className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3"
            >
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={newHindi}
                  onChange={(e) => setNewHindi(e.target.value)}
                  placeholder={`${langMeta.name} word or phrase`}
                  className={`px-3.5 py-2 rounded-xl border border-neutral-300 text-sm ${scriptFont} focus:outline-none focus:ring-2 focus:ring-[#4F46E5]`}
                />
                <input
                  required
                  value={newEng}
                  onChange={(e) => setNewEng(e.target.value)}
                  placeholder="English meaning (e.g., suggestion)"
                  className="px-3.5 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />
                <input
                  value={newRom}
                  onChange={(e) => setNewRom(e.target.value)}
                  placeholder="Romanization (e.g., sujhaav)"
                  className="px-3.5 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />
                <select
                  value={newPos}
                  onChange={(e) => setNewPos(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                >
                  <option>Noun (m.)</option>
                  <option>Noun (f.)</option>
                  <option>Verb</option>
                  <option>Verb phrase</option>
                  <option>Adjective</option>
                  <option>Conjunction</option>
                  <option>Expression</option>
                </select>
              </div>
              <input
                value={newExHi}
                onChange={(e) => setNewExHi(e.target.value)}
                placeholder={`Optional example ${langMeta.name} sentence`}
                className={`w-full px-3.5 py-2 rounded-xl border border-neutral-300 text-sm ${scriptFont} focus:outline-none focus:ring-2 focus:ring-[#4F46E5]`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-semibold"
                >
                  Save Word
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100 overflow-hidden">
            {filteredWords.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500">
                No saved words match your filter.
              </div>
            ) : (
              filteredWords.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-neutral-50/70 transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-baseline flex-wrap gap-2">
                      <span className={`text-lg font-bold ${scriptFont} text-neutral-900`}>
                        {item.hindi}
                      </span>
                      {item.romanized && (
                        <span className="text-xs text-neutral-500">{item.romanized}</span>
                      )}
                      <span className="text-[11px] text-neutral-400">· {item.partOfSpeech}</span>
                    </div>
                    <div className="text-sm font-medium text-neutral-800">{item.english}</div>
                    {item.exampleHindi && (
                      <div className={`text-xs ${scriptFont} text-neutral-500 mt-1`}>
                        {item.exampleHindi}
                        {item.exampleEnglish && (
                          <span className="font-sans text-neutral-400"> — {item.exampleEnglish}</span>
                        )}
                      </div>
                    )}
                    <div className="text-[11px] text-neutral-400 pt-0.5">
                      {item.source} · {item.mastered ? 'Mastered' : `Interval ${item.interval < 1 ? 'Due' : `${item.interval}d`}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => speakText(item.exampleHindi || item.hindi, { lang: langMeta.speechLocale, rate: profile.speechRate })}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-600 hover:text-[#4F46E5] hover:bg-neutral-100"
                      aria-label={`Play ${item.hindi}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteWord(item.id)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-400 hover:text-red-600 hover:bg-red-50"
                      aria-label={`Delete ${item.hindi}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* FLASHCARDS (SM-2 Spaced Repetition) */}
      {mode === 'flashcards' && (
        <div className="max-w-xl mx-auto space-y-5 pt-2">
          <div className="flex items-center justify-between text-xs text-neutral-500 tabular-nums">
            <span>
              Card {(cardIndex % Math.max(1, orderedDeck.length)) + 1} of {orderedDeck.length} · Reviewed this session: {reviewedToday}
            </span>
            <button
              onClick={() => setShowHintRom((h) => !h)}
              className="inline-flex items-center gap-1 font-medium text-neutral-600 hover:text-neutral-900"
            >
              {showHintRom ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              Romanization
            </button>
          </div>

          {activeCard ? (
            <>
              <div
                onClick={() => setFlipped((f) => !f)}
                className="min-h-[260px] sm:min-h-[300px] bg-white rounded-3xl border border-neutral-200 shadow-[0_8px_30px_rgba(0,0,0,0.05)] p-5 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-transform active:scale-[0.99] select-none"
              >
                <div className="text-xs text-neutral-400 mb-3">
                  {activeCard.partOfSpeech} · {activeCard.source}
                </div>
                <div className={`text-4xl font-bold ${scriptFont} text-neutral-900`}>
                  {activeCard.hindi}
                </div>
                {showHintRom && activeCard.romanized && (
                  <div className="text-sm text-neutral-500 mt-2">{activeCard.romanized}</div>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(activeCard.hindi, { lang: langMeta.speechLocale, rate: Math.max(0.7, profile.speechRate - 0.08) });
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-700"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Listen
                </button>

                {flipped ? (
                  <div className="mt-6 pt-6 border-t border-neutral-100 w-full space-y-2">
                    <div className="text-xl font-bold text-[#4F46E5]">{activeCard.english}</div>
                    {activeCard.exampleHindi && (
                      <div className={`text-sm ${scriptFont} text-neutral-800`}>
                        {activeCard.exampleHindi}
                      </div>
                    )}
                    {activeCard.exampleEnglish && (
                      <div className="text-xs text-neutral-500">{activeCard.exampleEnglish}</div>
                    )}
                  </div>
                ) : (
                  <div className="mt-8 text-xs text-neutral-400">
                    Tap card to reveal English meaning &amp; example
                  </div>
                )}
              </div>

              {flipped ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    onClick={() => handleRate('again')}
                    className="py-3 rounded-2xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold transition-colors"
                  >
                    Again
                    <span className="block font-normal opacity-80 mt-0.5">Soon</span>
                  </button>
                  <button
                    onClick={() => handleRate('hard')}
                    className="py-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold transition-colors"
                  >
                    Hard
                    <span className="block font-normal opacity-80 mt-0.5">1 day</span>
                  </button>
                  <button
                    onClick={() => handleRate('good')}
                    className="py-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition-colors"
                  >
                    Good
                    <span className="block font-normal opacity-80 mt-0.5">
                      {Math.max(1, Math.round(activeCard.interval * activeCard.ease))}d
                    </span>
                  </button>
                  <button
                    onClick={() => handleRate('easy')}
                    className="py-3 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold transition-colors"
                  >
                    Easy
                    <span className="block font-normal opacity-80 mt-0.5">
                      {Math.max(4, Math.round(activeCard.interval * activeCard.ease * 1.3))}d
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setFlipped(true)}
                  className="w-full py-3.5 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
                >
                  Show Answer
                </button>
              )}
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center">
              <RotateCcw className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
              <p className="text-sm text-neutral-600">Add words from chats or Saved Words to start flashcards.</p>
            </div>
          )}
        </div>
      )}

      {/* AI STORIES */}
      {mode === 'stories' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-neutral-900">
                Generate a Custom {profile.level} {langMeta.name} Story
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Pick saved words from your notebook and {tunnel.model} weaves them into a readable {langMeta.name} short story.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-2">
                Select words to include ({selectedWordIds.length} chosen)
              </label>
              <div className="flex flex-wrap gap-2">
                {vocab.slice(0, 14).map((v) => {
                  const active = selectedWordIds.includes(v.id);
                  return (
                    <button
                      key={v.id}
                      onClick={() =>
                        setSelectedWordIds((prev) =>
                          active ? prev.filter((id) => id !== v.id) : [...prev, v.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#4F46E5] text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      <span className={scriptFont}>{v.hindi}</span> ({v.english.split(' ')[0]})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={storyTheme}
                onChange={(e) => setStoryTheme(e.target.value)}
                placeholder={`Story theme (e.g., ${langMeta.defaultStoryTheme})`}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
              <button
                onClick={handleGenerateStory}
                disabled={storyLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap"
              >
                {storyLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {storyLoading ? 'Writing Story…' : 'Write Story with AI'}
              </button>
            </div>

            {storyError && (
              <div className="flex items-center gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{storyError}</span>
              </div>
            )}
          </div>

          {stories.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center">
              <BookOpen className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
              <p className="text-sm text-neutral-600">
                No custom stories yet. Pick a few saved words above and generate your first story!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {stories.map((st) => (
                <article
                  key={st.id}
                  className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className={`text-lg font-bold ${scriptFont} text-neutral-900`}>
                        {st.titleHindi}
                      </h3>
                      <div className="text-xs text-neutral-500">{st.titleEnglish}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => speakText(st.hindiStory, { lang: langMeta.speechLocale, rate: profile.speechRate })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-700"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Listen
                      </button>
                      <button
                        onClick={() =>
                          setShowStoryTranslation((p) => ({ ...p, [st.id]: !p[st.id] }))
                        }
                        className="px-3 py-1.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      >
                        {showStoryTranslation[st.id] ? 'Hide English' : 'Show English'}
                      </button>
                    </div>
                  </div>
                  <div className={`${scriptFont} text-[17px] leading-[1.95] text-neutral-900`}>
                    {renderClickableStory(st.hindiStory, st.titleEnglish)}
                  </div>
                  {showStoryTranslation[st.id] && st.englishTranslation && (
                    <div className="text-sm text-neutral-600 bg-neutral-50 rounded-xl p-3.5 border border-neutral-200">
                      {st.englishTranslation}
                    </div>
                  )}
                  {st.comprehensionQuestion && (
                    <div className="flex items-start gap-2 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                      <div>
                        <span className="font-semibold">Comprehension check: </span>
                        <span className={scriptFont}>{st.comprehensionQuestion}</span>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
