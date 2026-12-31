import { useState, useRef, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import type { CefrLevel, LanguageId, TunnelConfig, VocabItem } from '../types';
import { lookupQuickHindi } from '../data/hindiDictionary';
import { ALL_BUILT_IN_TOPICS } from '../data/multilangCurriculum';

interface CachedDefinition {
  english: string;
  romanized?: string;
  pos?: string;
}

const CACHE_KEY = 'linguaspeak_a1b2_word_cache_v1';

// Pre-index all lesson keyVocab words from all languages for 0ms instant hover definitions
const curriculumVocabMap = new Map<string, CachedDefinition>();
for (const topic of ALL_BUILT_IN_TOPICS) {
  const lang = topic.language || 'hindi';
  for (const kv of topic.keyVocab || []) {
    const entry: CachedDefinition = {
      english: kv.english,
      romanized: kv.romanized,
    };
    const full = kv.hindi.replace(/[.,?!।—"'()[\]:;…。！？]/g, '').trim();
    if (full) {
      const k = `${lang}:${full.toLowerCase()}`;
      if (!curriculumVocabMap.has(k)) curriculumVocabMap.set(k, entry);
      if (!curriculumVocabMap.has(full)) curriculumVocabMap.set(full, entry);
    }
    const parts = full.split(/\s+/).filter((p) => p.length >= 2);
    if (parts.length === 1) {
      const k = `${lang}:${parts[0].toLowerCase()}`;
      if (!curriculumVocabMap.has(k)) curriculumVocabMap.set(k, entry);
    }
  }
}

// Persistent module + localStorage cache so every looked-up word is 0ms forever
const definitionCache = new Map<string, CachedDefinition>();
try {
  const saved = typeof window !== 'undefined' ? window.localStorage.getItem(CACHE_KEY) : null;
  if (saved) {
    const parsed = JSON.parse(saved) as Record<string, CachedDefinition>;
    for (const [k, v] of Object.entries(parsed)) {
      if (v?.english) definitionCache.set(k, v);
    }
  }
} catch {
  // ignore storage errors
}

function saveCacheEntry(word: string, entry: CachedDefinition) {
  definitionCache.set(word, entry);
  try {
    const obj: Record<string, CachedDefinition> = {};
    let count = 0;
    for (const [k, v] of definitionCache.entries()) {
      obj[k] = v;
      count++;
      if (count >= 800) break;
    }
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore storage quota errors
  }
}

interface HoverHindiTextProps {
  text: string;
  sourceLabel: string;
  tunnel: TunnelConfig;
  vocab?: VocabItem[];
  language?: LanguageId;
  level?: CefrLevel;
  onClickWord: (word: string, contextSentence: string, sourceLabel: string) => void;
  className?: string;
  hoverDelayMs?: number;
}

export function HoverHindiText({
  text,
  sourceLabel,
  tunnel,
  vocab = [],
  language = 'hindi',
  level = 'B1',
  onClickWord,
  className = 'font-hindi text-[16px] leading-[1.85] text-neutral-900',
  hoverDelayMs = 0,
}: HoverHindiTextProps) {
  const [armedIdx, setArmedIdx] = useState<number | null>(null);
  const [revealedIdx, setRevealedIdx] = useState<number | null>(null);
  const [definition, setDefinition] = useState<CachedDefinition | null>(null);
  const [loading, setLoading] = useState(false);

  const timerRef = useRef<number | null>(null);
  const activeWordRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const cancelInFlight = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimer();
      cancelInFlight();
    };
  }, []);

  const lookupDefinition = (word: string) => {
    cancelInFlight();

    // 1. Check saved user vocab first (0ms)
    const lowerWord = word.toLowerCase();
    const fromVocab = vocab.find(
      (v) =>
        (v.language || 'hindi') === language &&
        (v.hindi.trim().toLowerCase() === lowerWord ||
          v.hindi.toLowerCase().split(/\s+/).includes(lowerWord))
    );
    if (fromVocab) {
      setDefinition({
        english: fromVocab.english,
        romanized: fromVocab.romanized,
        pos: fromVocab.partOfSpeech,
      });
      setLoading(false);
      return;
    }

    // 2. Check expanded Hindi built-in dictionary (0ms)
    if (language === 'hindi') {
      const fromDict = lookupQuickHindi(word);
      if (fromDict) {
        setDefinition(fromDict);
        setLoading(false);
        return;
      }
    }

    // 3. Check all lessons' keyVocab index (0ms)
    const fromCurriculum =
      curriculumVocabMap.get(`${language}:${lowerWord}`) ||
      (language === 'hindi' ? curriculumVocabMap.get(word) : undefined);
    if (fromCurriculum) {
      setDefinition(fromCurriculum);
      setLoading(false);
      return;
    }

    // 4. Check persistent localStorage/in-memory cache (0ms)
    const cacheKey = `${language}:${lowerWord}`;
    const cached = definitionCache.get(cacheKey);
    if (cached) {
      setDefinition(cached);
      setLoading(false);
      return;
    }

    // 5. Fast lightweight quick-lookup on server (maxTokens=90, server-cached, abortable)
    setDefinition(null);
    setLoading(true);
    activeWordRef.current = word;
    const controller = new AbortController();
    abortRef.current = controller;

    fetch('/api/kaggle/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        tunnelUrl: tunnel.url,
        model: tunnel.model,
        apiFormat: tunnel.apiFormat,
        task: 'quick-lookup',
        text: word,
        language,
        level,
        context: text.slice(0, 180),
      }),
    })
      .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
      .then(({ ok, d }) => {
        if (activeWordRef.current !== word) return;
        if (ok && d?.data?.english) {
          const entry: CachedDefinition = {
            english: String(d.data.english),
            romanized: d.data.romanized ? String(d.data.romanized) : undefined,
            pos: d.data.partOfSpeech ? String(d.data.partOfSpeech) : undefined,
          };
          saveCacheEntry(cacheKey, entry);
          setDefinition(entry);
        } else {
          setDefinition({ english: 'Click word to save or look up' });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (activeWordRef.current === word) {
          setDefinition({ english: 'Click word to look up / save' });
        }
      })
      .finally(() => {
        if (activeWordRef.current === word) setLoading(false);
      });
  };

  const handleMouseEnter = (word: string, idx: number) => {
    clearTimer();
    if (hoverDelayMs <= 0) {
      setArmedIdx(null);
      setRevealedIdx(idx);
      lookupDefinition(word);
      return;
    }

    setArmedIdx(idx);
    setRevealedIdx(null);
    setDefinition(null);
    setLoading(false);

    timerRef.current = window.setTimeout(() => {
      setRevealedIdx(idx);
      lookupDefinition(word);
    }, hoverDelayMs);
  };

  const handleMouseLeave = () => {
    clearTimer();
    cancelInFlight();
    activeWordRef.current = null;
    setArmedIdx(null);
    setRevealedIdx(null);
    setDefinition(null);
    setLoading(false);
  };

  const tokens = text.split(/(\s+)/);

  return (
    <div className={className}>
      {tokens.map((tok, i) => {
        if (/^\s+$/.test(tok)) return tok;
        const cleanWord = tok.replace(/[.,?!।—"'()[\]:;…。！？¿¡«»]/g, '').trim();
        const isInteractive =
          language === 'hindi'
            ? /[\u0900-\u097F]/.test(cleanWord)
            : language === 'japanese'
              ? /[\u3040-\u30ff\u4e00-\u9faf]/.test(cleanWord)
              : cleanWord.length >= 2 && /\p{L}/u.test(cleanWord);
        if (!isInteractive) return <span key={i}>{tok}</span>;

        const isArmed = hoverDelayMs > 0 && armedIdx === i && revealedIdx !== i;
        const isRevealed = revealedIdx === i;

        return (
          <span
            key={i}
            className="relative inline-block"
            onMouseEnter={() => handleMouseEnter(cleanWord, i)}
            onMouseLeave={handleMouseLeave}
          >
            <button
              type="button"
              onClick={() => {
                handleMouseLeave();
                onClickWord(cleanWord, text, sourceLabel);
              }}
              className={`relative inline rounded px-0.5 -mx-0.5 transition-colors cursor-pointer ${
                isRevealed
                  ? 'bg-[#FFE8E5] text-[#9F1239]'
                  : 'hover:bg-neutral-100'
              }`}
              title=""
            >
              {tok}
              {isArmed && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 bottom-0 h-[2px] bg-[#4F46E5] origin-left rounded-full"
                  style={{
                    animation: `hoverFill ${hoverDelayMs}ms linear forwards`,
                  }}
                />
              )}
            </button>

            {isRevealed && (
              <span
                role="tooltip"
                className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-40 w-max max-w-[240px] rounded-xl bg-[#0F172A] text-white px-3 py-2 shadow-xl pointer-events-none text-left"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-sans text-neutral-200">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Looking up…
                  </span>
                ) : definition ? (
                  <span className="block font-sans leading-snug">
                    <span className="block text-xs font-semibold text-white">
                      {definition.english}
                    </span>
                    {(definition.romanized || definition.pos) && (
                      <span className="block text-[10px] text-neutral-300 mt-0.5">
                        {[definition.romanized, definition.pos].filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </span>
                ) : null}
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 -translate-x-1/2 top-full border-4 border-transparent border-t-[#0F172A]"
                />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
