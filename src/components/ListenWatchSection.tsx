import { useState, useRef, useEffect } from 'react';
import {
  Play,
  Square,
  Volume2,
  MessageSquare,
  Headphones,
  BookOpen,
} from 'lucide-react';
import type {
  LanguageId,
  LearnerProfile,
  ListeningEpisode,
  TopicItem,
  TunnelConfig,
  VocabItem,
} from '../types';
import { getLanguageMeta } from '../data/languages';
import { getEpisodesForLanguage } from '../data/multilangCurriculum';
import { speakText, stopSpeaking } from '../utils/speech';
import { HoverHindiText } from './HoverHindiText';

interface ListenWatchSectionProps {
  mode: 'audio' | 'transcripts';
  onChangeMode: (mode: 'audio' | 'transcripts') => void;
  profile: LearnerProfile;
  tunnel: TunnelConfig;
  vocab: VocabItem[];
  topics: TopicItem[];
  onStartTopic: (topic: TopicItem, mode: 'chat' | 'call' | 'teaching') => void;
  onLookupWord: (word: string, contextSentence: string, sourceLabel: string) => void;
}

export function ListenWatchSection({
  mode,
  onChangeMode,
  profile,
  tunnel,
  vocab,
  topics,
  onStartTopic,
  onLookupWord,
}: ListenWatchSectionProps) {
  const activeLanguage: LanguageId = profile.activeLanguage || 'hindi';
  const langMeta = getLanguageMeta(activeLanguage);
  const scriptFont = activeLanguage === 'hindi' ? 'font-hindi' : '';
  const episodes = getEpisodesForLanguage(activeLanguage);

  const [activeEpisodeId, setActiveEpisodeId] = useState<string>(episodes[0]?.id || '');
  const [playingLineIdx, setPlayingLineIdx] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(profile.speechRate);
  const [showEnglish, setShowEnglish] = useState(profile.showTranslationsUnderHindi);
  const [showRom, setShowRom] = useState(profile.showTransliteration);

  const cancelPlayAllRef = useRef(false);

  const activeEpisode: ListeningEpisode =
    episodes.find((e) => e.id === activeEpisodeId) || episodes[0];

  useEffect(() => {
    cancelPlayAllRef.current = true;
    stopSpeaking();
    setPlayingLineIdx(null);
    setIsPlayingAll(false);
    setActiveEpisodeId(episodes[0]?.id || '');
  }, [activeLanguage]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      cancelPlayAllRef.current = true;
      stopSpeaking();
    };
  }, []);

  const stopPlayback = () => {
    cancelPlayAllRef.current = true;
    stopSpeaking();
    setPlayingLineIdx(null);
    setIsPlayingAll(false);
  };

  const playFromIndex = (startIdx: number) => {
    cancelPlayAllRef.current = false;
    setIsPlayingAll(true);

    const playStep = (idx: number) => {
      if (cancelPlayAllRef.current || idx >= activeEpisode.lines.length) {
        setPlayingLineIdx(null);
        setIsPlayingAll(false);
        return;
      }
      const line = activeEpisode.lines[idx];
      setPlayingLineIdx(idx);
      const pitch = idx % 2 === 0 ? 1.04 : 0.92;
      speakText(line.hindi, {
        lang: langMeta.speechLocale,
        rate: playbackSpeed,
        pitch,
        onEnd: () => {
          setTimeout(() => playStep(idx + 1), 320);
        },
        onError: () => {
          setPlayingLineIdx(null);
          setIsPlayingAll(false);
        },
      });
    };

    playStep(startIdx);
  };

  const playSingleLine = (idx: number) => {
    if (playingLineIdx === idx && !isPlayingAll) {
      stopPlayback();
      return;
    }
    stopPlayback();
    setPlayingLineIdx(idx);
    speakText(activeEpisode.lines[idx].hindi, {
      lang: langMeta.speechLocale,
      rate: playbackSpeed,
      pitch: idx % 2 === 0 ? 1.04 : 0.92,
      onEnd: () => setPlayingLineIdx(null),
      onError: () => setPlayingLineIdx(null),
    });
  };

  const renderInteractiveWords = (sentence: string) => (
    <HoverHindiText
      text={sentence}
      sourceLabel={activeEpisode.title}
      tunnel={tunnel}
      vocab={vocab}
      language={activeLanguage}
      level={profile.level}
      onClickWord={onLookupWord}
      className={`${scriptFont} text-[17px] leading-[1.85] text-neutral-900`}
      hoverDelayMs={0}
    />
  );

  const linkedTopic =
    topics.find((t) => t.id === activeEpisode.linkedTopicId) || topics[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Listen &amp; Watch</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Hover any {langMeta.name} word for its definition, or click to save to flashcards
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-xl w-fit">
          <button
            onClick={() => onChangeMode('audio')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              mode === 'audio' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            Audio Dialogues
          </button>
          <button
            onClick={() => onChangeMode('transcripts')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              mode === 'transcripts' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Reading Focus
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
        {/* Episode List (swipeable strip on phone, 2-col on tablet, vertical sidebar on PC) */}
        <div className="flex overflow-x-auto no-scrollbar snap-x gap-2.5 -mx-4 px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:flex lg:flex-col lg:space-y-2.5 lg:gap-0">
          {episodes.map((ep) => {
            const active = ep.id === activeEpisode.id;
            return (
              <button
                key={ep.id}
                onClick={() => {
                  stopPlayback();
                  setActiveEpisodeId(ep.id);
                }}
                className={`shrink-0 w-[250px] sm:w-auto lg:w-full snap-start text-left p-3.5 rounded-2xl border transition-colors flex items-start gap-3 ${
                  active
                    ? 'bg-white border-[#4F46E5] shadow-sm'
                    : 'bg-white border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-neutral-100 flex items-center justify-center text-[#4F46E5]">
                  {ep.imageUrl ? (
                    <img
                      src={ep.imageUrl}
                      alt={ep.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Headphones className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-neutral-500">
                    {ep.category} · {ep.level} · {ep.durationLabel}
                  </div>
                  <div className="text-sm font-bold text-neutral-900 leading-snug mt-0.5">
                    {ep.title}
                  </div>
                  <div className={`text-xs ${scriptFont} text-neutral-500 truncate`}>
                    {ep.titleHindi}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Player & Interactive Transcript */}
        <div className="bg-white rounded-3xl border border-neutral-200 overflow-hidden">
          <div className="p-6 border-b border-neutral-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="text-xs text-neutral-500">
                  {activeEpisode.category} · {activeEpisode.level} · {activeEpisode.durationLabel}
                </div>
                <h2 className="text-xl font-bold text-neutral-900 mt-1">
                  {activeEpisode.title}
                </h2>
                <div className={`text-sm ${scriptFont} text-neutral-500`}>
                  {activeEpisode.titleHindi}
                </div>
                <p className="text-xs text-neutral-600 mt-2 max-w-xl">
                  {activeEpisode.summary}
                </p>
              </div>
              {linkedTopic && (
                <button
                  onClick={() => {
                    stopPlayback();
                    onStartTopic(linkedTopic, 'teaching');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Discuss with AI
                </button>
              )}
            </div>

            {/* Player Controls Bar */}
            {mode === 'audio' && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => (isPlayingAll ? stopPlayback() : playFromIndex(0))}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors"
                  >
                    {isPlayingAll ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        Stop Audio
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Play Full Dialogue
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-full text-[11px] font-semibold tabular-nums">
                    {[0.75, 0.9, 1.0, 1.15].map((sp) => (
                      <button
                        key={sp}
                        onClick={() => setPlaybackSpeed(sp)}
                        className={`px-2.5 py-1 rounded-full transition-colors ${
                          Math.abs(playbackSpeed - sp) < 0.03
                            ? 'bg-white text-neutral-900 shadow-sm'
                            : 'text-neutral-500 hover:text-neutral-800'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-medium text-neutral-600">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showRom}
                      onChange={(e) => setShowRom(e.target.checked)}
                      className="accent-[#4F46E5]"
                    />
                    Romanization
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showEnglish}
                      onChange={(e) => setShowEnglish(e.target.checked)}
                      className="accent-[#4F46E5]"
                    />
                    English
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Transcript Lines */}
          <div className="divide-y divide-neutral-100">
            {activeEpisode.lines.map((line, idx) => {
              const isActive = playingLineIdx === idx;
              return (
                <div
                  key={line.id}
                  className={`p-5 transition-colors ${
                    isActive ? 'bg-[#FFF5F4]' : 'hover:bg-neutral-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="text-[11px] font-semibold text-neutral-500">
                        {line.speaker}{' '}
                        <span className={`${scriptFont} font-normal text-neutral-400`}>
                          {line.speakerHindi}
                        </span>
                      </div>
                      <div className={`${scriptFont} text-[17px] leading-[1.85] text-neutral-900`}>
                        {renderInteractiveWords(line.hindi)}
                      </div>
                      {showRom && (
                        <div className="text-xs text-neutral-500 italic">{line.romanized}</div>
                      )}
                      {showEnglish && (
                        <div className="text-xs text-neutral-600 pt-0.5">{line.english}</div>
                      )}
                    </div>
                    <button
                      onClick={() => playSingleLine(idx)}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#4F46E5] text-white'
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                      aria-label={`Play line by ${line.speaker}`}
                    >
                      {isActive && !isPlayingAll ? (
                        <Square className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
