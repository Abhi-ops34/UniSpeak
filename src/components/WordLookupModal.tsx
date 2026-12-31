import { useEffect, useState } from 'react';
import { Volume2, BookmarkPlus, Check, X, Loader2 } from 'lucide-react';
import type { CefrLevel, LanguageId, TunnelConfig, VocabItem } from '../types';
import { getLanguageMeta } from '../data/languages';
import { speakText } from '../utils/speech';

interface WordLookupModalProps {
  word: string | null;
  contextSentence: string;
  sourceLabel: string;
  tunnel: TunnelConfig;
  speechRate: number;
  language?: LanguageId;
  level?: CefrLevel;
  existingVocab: VocabItem[];
  onSaveWord: (item: Omit<VocabItem, 'id' | 'addedAt' | 'ease' | 'interval' | 'reps' | 'nextReview'>) => void;
  onClose: () => void;
}

interface LookupResult {
  hindi: string;
  romanized: string;
  english: string;
  partOfSpeech: string;
  exampleHindi: string;
  exampleEnglish: string;
}

export function WordLookupModal({
  word,
  contextSentence,
  sourceLabel,
  tunnel,
  speechRate,
  language = 'hindi',
  level = 'B1',
  existingVocab,
  onSaveWord,
  onClose,
}: WordLookupModalProps) {
  const langMeta = getLanguageMeta(language);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState('');
  const [customMeaning, setCustomMeaning] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!word) return;
    setSaved(
      existingVocab.some(
        (v) => v.hindi.trim() === word.trim()
      )
    );
    setError('');
    setCustomMeaning('');

    // Instant match from saved vocab first
    const matched = existingVocab.find(
      (v) =>
        v.hindi.trim() === word.trim() ||
        v.hindi.includes(word.trim())
    );
    if (matched) {
      setResult({
        hindi: word,
        romanized: matched.romanized,
        english: matched.english,
        partOfSpeech: matched.partOfSpeech,
        exampleHindi: matched.exampleHindi,
        exampleEnglish: matched.exampleEnglish,
      });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setResult(null);

    fetch('/api/kaggle/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tunnelUrl: tunnel.url,
        model: tunnel.model,
        apiFormat: tunnel.apiFormat,
        task: 'lookup',
        text: word,
        language,
        level,
        context: contextSentence,
      }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok || data.error) {
          setError(
            'Automatic dictionary lookup is unavailable right now—add your own note below to save this word to flashcards.'
          );
          setResult(null);
        } else if (data?.data) {
          setResult(data.data as LookupResult);
        } else {
          setError('Could not format dictionary entry, but you can still save it manually below.');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Automatic dictionary lookup is unavailable right now. You can still save this word manually.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [word, contextSentence, tunnel.url, tunnel.model, tunnel.apiFormat, existingVocab]);

  if (!word) return null;

  const handleSave = () => {
    onSaveWord({
      language,
      hindi: result?.hindi || word,
      romanized: result?.romanized || '',
      english: result?.english || customMeaning.trim() || 'Add meaning in Vocabulary',
      partOfSpeech: result?.partOfSpeech || 'Word',
      exampleHindi: result?.exampleHindi || contextSentence,
      exampleEnglish: result?.exampleEnglish || '',
      source: sourceLabel,
    });
    setSaved(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-[1px]">
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-start justify-between px-5 pt-5 pb-3 border-b border-neutral-100">
          <div>
            <div className={`text-2xl font-bold ${language === 'hindi' ? 'font-hindi' : ''} text-neutral-900`}>{word}</div>
            {result?.romanized && (
              <div className="text-xs text-neutral-500 mt-0.5">
                {result.romanized} · {result.partOfSpeech}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => speakText(word, { lang: langMeta.speechLocale, rate: Math.max(0.7, speechRate - 0.1) })}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-600 hover:text-[#4F46E5] hover:bg-neutral-100 transition-colors"
              aria-label="Pronounce word"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors"
              aria-label="Close dictionary lookup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-4 space-y-3">
          {loading ? (
            <div className="flex items-center gap-2.5 py-6 justify-center text-sm text-neutral-600">
              <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />
              Looking up {langMeta.name} meaning…
            </div>
          ) : result ? (
            <>
              <div className="text-base font-semibold text-neutral-900">{result.english}</div>
              {result.exampleHindi && (
                <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm ${language === 'hindi' ? 'font-hindi' : ''} text-neutral-900`}>
                      {result.exampleHindi}
                    </span>
                    <button
                      onClick={() => speakText(result.exampleHindi, { lang: langMeta.speechLocale, rate: speechRate })}
                      className="shrink-0 text-neutral-500 hover:text-[#4F46E5]"
                      aria-label="Play example sentence"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  {result.exampleEnglish && (
                    <div className="text-xs text-neutral-500">{result.exampleEnglish}</div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2.5">
              {error && <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl">{error}</p>}
              <input
                type="text"
                value={customMeaning}
                onChange={(e) => setCustomMeaning(e.target.value)}
                placeholder="Type English meaning to save…"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
          )}

          <div className="text-[11px] text-neutral-500">From: {sourceLabel}</div>
        </div>

        <div className="px-5 py-3.5 bg-neutral-50 border-t border-neutral-100 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 hover:bg-neutral-200/70 transition-colors"
          >
            Close
          </button>
          <button
            onClick={handleSave}
            disabled={saved}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              saved
                ? 'bg-emerald-600 text-white cursor-default'
                : 'bg-[#4F46E5] hover:bg-[#4338CA] text-white'
            }`}
          >
            {saved ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
            {saved ? 'Saved to Flashcards' : 'Save to Flashcards'}
          </button>
        </div>
      </div>
    </div>
  );
}
