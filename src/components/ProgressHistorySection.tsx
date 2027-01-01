import { useState, useMemo } from 'react';
import {
  Trash2,
  MessageSquare,
  CheckCircle2,
  Clock,
  Award,
  AlertTriangle,
  Loader2,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Target,
  Sparkles,
} from 'lucide-react';
import type {
  CefrAssessment,
  CefrLevel,
  ChatSession,
  LanguageId,
  LearnerProfile,
  TopicItem,
  TutorPersona,
  VocabItem,
} from '../types';
import { CEFR_ORDER, CEFR_PROFILES, getLanguageMeta } from '../data/languages';
import { TutorAvatar } from './Icons';

interface HistorySectionProps {
  sessions: ChatSession[];
  tutors: TutorPersona[];
  profile?: LearnerProfile;
  onOpenSession: (session: ChatSession) => void;
  onDeleteSession: (id: string) => void;
}

export function HistorySection({
  sessions,
  tutors,
  profile,
  onOpenSession,
  onDeleteSession,
}: HistorySectionProps) {
  const langMeta = getLanguageMeta(profile?.activeLanguage || 'hindi');
  const activeLevel = profile?.level || 'A1';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-7 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Conversation History</h1>
        <p className="text-sm text-neutral-500 mt-0.5 tabular-nums">
          {sessions.length} saved {langMeta.name} conversations — reopen any chat to review feedback or continue speaking
        </p>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center">
          <MessageSquare className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-neutral-800">No {langMeta.name} conversations yet</p>
          <p className="text-xs text-neutral-500 mt-1">
            Head to Speak and start a {langMeta.name} {activeLevel} roleplay or lesson!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const tutor = tutors.find((t) => t.id === s.tutorId) || tutors[0];
            const dateStr = new Date(s.updatedAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            const assessed = s.report?.assessedLevel;
            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-neutral-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-neutral-300 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <TutorAvatar tutor={tutor} size="md" />
                  <div className="min-w-0">
                    <div className="text-xs text-neutral-500 tabular-nums">
                      {dateStr} · {s.topicCategory} · {s.mode} · {Math.max(1, Math.round(s.durationSeconds / 60))} min
                    </div>
                    <h3 className="text-[15px] font-bold text-neutral-900 mt-0.5 truncate">
                      {s.topicTitle}
                    </h3>
                    <div className="text-xs text-neutral-600 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span>
                        {s.messages.length} turns · {s.wordsPracticed} words spoken
                      </span>
                      {s.report && <span>· Report: {s.report.b1LevelCheck}</span>}
                      {assessed && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                          style={{
                            backgroundColor: CEFR_PROFILES[assessed].badgeBg,
                            color: CEFR_PROFILES[assessed].badgeText,
                          }}
                        >
                          Assessed {assessed}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onOpenSession(s)}
                    className="px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Open Chat
                  </button>
                  <button
                    onClick={() => onDeleteSession(s.id)}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-400 hover:text-red-600 hover:bg-red-50"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface ProgressSectionProps {
  sessions: ChatSession[];
  vocab: VocabItem[];
  topics: TopicItem[];
  completedTopicIds: string[];
  profile: LearnerProfile;
  onOpenSession?: (session: ChatSession) => void;
  onSaveAssessment?: (lang: LanguageId, assessment: CefrAssessment) => void;
  onSelectLevel?: (level: CefrLevel) => void;
  onGoToSpeak?: () => void;
}

function normalizeTextForDedup(s: string): string {
  return s.trim().toLowerCase().replace(/[\s.,!?;:।"'“”‘’]+/g, ' ');
}

function isSameDayLocal(iso: string, refDate: Date): boolean {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return false;
  return (
    parsed.getFullYear() === refDate.getFullYear() &&
    parsed.getMonth() === refDate.getMonth() &&
    parsed.getDate() === refDate.getDate()
  );
}

export function ProgressSection({
  sessions,
  vocab,
  topics,
  completedTopicIds,
  profile,
  onOpenSession,
  onSaveAssessment,
  onSelectLevel,
  onGoToSpeak,
}: ProgressSectionProps) {
  const [highlightMistakes, setHighlightMistakes] = useState(true);
  const [showDimensionDetails, setShowDimensionDetails] = useState(false);
  const [assessLoading, setAssessLoading] = useState(false);
  const [assessError, setAssessError] = useState('');

  const activeLanguage: LanguageId = profile.activeLanguage || 'hindi';
  const langMeta = getLanguageMeta(activeLanguage);
  const assessment = profile.assessedCefrLevels?.[activeLanguage] || null;

  const topicLevelMap = useMemo(() => {
    const map = new Map<string, CefrLevel>();
    for (const t of topics) map.set(t.id, t.level);
    return map;
  }, [topics]);

  const totalUserTurns = useMemo(
    () =>
      sessions.reduce(
        (sum, s) =>
          sum +
          s.messages.filter((m) => m.role === 'user' && m.content.trim().length > 0).length,
        0
      ),
    [sessions]
  );

  const totalUserWords = useMemo(
    () =>
      sessions.reduce(
        (sum, s) =>
          sum +
          s.messages
            .filter((m) => m.role === 'user')
            .reduce(
              (acc, m) => acc + m.content.trim().split(/\s+/).filter(Boolean).length,
              0
            ),
        0
      ),
    [sessions]
  );

  const totalMinutes = Math.round(
    sessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60
  );
  const todayMinutes = useMemo(() => {
    const now = new Date();
    const secs = sessions
      .filter((s) => isSameDayLocal(s.updatedAt || s.startedAt, now))
      .reduce((sum, s) => sum + s.durationSeconds, 0);
    return Math.round(secs / 60);
  }, [sessions]);

  const completedInLang = useMemo(
    () => topics.filter((t) => completedTopicIds.includes(t.id)).length,
    [topics, completedTopicIds]
  );
  const masteredVocab = vocab.filter((v) => v.mastered).length;

  const targetMinutes =
    profile.sessionLength === '5 mins'
      ? 5
      : profile.sessionLength === '10 mins'
        ? 10
        : profile.sessionLength === '15 mins'
          ? 15
          : 30;
  const goalPct = Math.min(100, Math.round((todayMinutes / targetMinutes) * 100));

  const { mistakeCount, naturalTurnsCount, topGrammarTag } = useMemo(() => {
    let mistakes = 0;
    let natural = 0;
    const tagCounts = new Map<string, number>();

    for (const s of sessions) {
      const reportMistakeNorms = (s.report?.keyMistakes || []).map((km) =>
        normalizeTextForDedup(km.original)
      );
      const inlineFlaggedNorms: string[] = [];

      for (const m of s.messages) {
        if (m.role !== 'user') continue;
        const normMsg = normalizeTextForDedup(m.content);
        if (!normMsg) continue;

        if (m.correction && m.correction.hasError) {
          inlineFlaggedNorms.push(normMsg);
          mistakes += 1;
          const tag = m.correction.grammarTag || 'Grammar';
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        } else if (m.correction && !m.correction.hasError) {
          const contradictedByReport = reportMistakeNorms.some(
            (rm) => rm && (rm === normMsg || normMsg.includes(rm) || rm.includes(normMsg))
          );
          if (!contradictedByReport) {
            natural += 1;
          }
        }
      }

      if (s.report?.keyMistakes?.length) {
        const seenReportNorms = new Set<string>();
        s.report.keyMistakes.forEach((km) => {
          const normKm = normalizeTextForDedup(km.original);
          if (!normKm || seenReportNorms.has(normKm)) return;
          seenReportNorms.add(normKm);

          const alreadyFlaggedInline = inlineFlaggedNorms.some(
            (inl) => inl === normKm || inl.includes(normKm) || normKm.includes(inl)
          );
          if (!alreadyFlaggedInline) {
            mistakes += 1;
            tagCounts.set('Session Report', (tagCounts.get('Session Report') || 0) + 1);
          }
        });
      }
    }

    let topTag = 'Grammar';
    let topVal = 0;
    tagCounts.forEach((val, key) => {
      if (val > topVal) {
        topVal = val;
        topTag = key;
      }
    });

    return { mistakeCount: mistakes, naturalTurnsCount: natural, topGrammarTag: topTag };
  }, [sessions]);

  const totalCheckedTurns = naturalTurnsCount + mistakeCount;
  const naturalPct =
    totalCheckedTurns > 0 ? Math.round((naturalTurnsCount / totalCheckedTurns) * 100) : 0;
  const mistakePct = totalCheckedTurns > 0 ? 100 - naturalPct : 0;

  const categoryBreakdown = useMemo(
    () =>
      Array.from(new Set(topics.map((t) => t.category))).map((cat) => {
        const total = topics.filter((t) => t.category === cat).length;
        const done = topics.filter(
          (t) => t.category === cat && completedTopicIds.includes(t.id)
        ).length;
        return { cat, done, total };
      }),
    [topics, completedTopicIds]
  );

  // Pull real targeted drills from CEFR assessment nextSteps first, then latest session reports
  const targetedDrills = useMemo(() => {
    const drills: string[] = [];
    const seen = new Set<string>();
    const add = (text: string) => {
      const clean = text.trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        drills.push(clean);
      }
    };

    if (assessment?.nextSteps?.length) {
      assessment.nextSteps.forEach(add);
    }
    for (const s of sessions) {
      if (s.report?.suggestedDrills?.length) {
        s.report.suggestedDrills.forEach(add);
      }
      if (drills.length >= 3) break;
    }
    return drills.slice(0, 3);
  }, [assessment, sessions]);

  const recentRatedSessions = useMemo(
    () => sessions.filter((s) => Boolean(s.report?.assessedLevel)).slice(0, 4),
    [sessions]
  );

  const handleRunAssessment = async () => {
    if (assessLoading || totalUserTurns < 3) return;
    setAssessLoading(true);
    setAssessError('');
    try {
      const payloadSessions = sessions.slice(0, 40).map((s) => ({
        topicTitle: s.topicTitle,
        topicLevel: topicLevelMap.get(s.topicId) || '',
        mode: s.mode,
        messages: s.messages
          .filter((m) => m.content.trim().length > 0)
          .slice(-40)
          .map((m) => ({
            role: m.role,
            content: m.content,
            ...(m.correction ? { correction: { hasError: m.correction.hasError } } : {}),
          })),
      }));

      const res = await fetch('/api/assess-cefr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: activeLanguage,
          currentLevel: profile.level,
          sessions: payloadSessions,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.assessment) {
        throw new Error(
          data?.error || 'Could not assess your CEFR level right now. Please try again.'
        );
      }

      onSaveAssessment?.(activeLanguage, data.assessment as CefrAssessment);
    } catch (err) {
      setAssessError(
        err instanceof Error
          ? err.message
          : 'Could not assess your CEFR level right now. Please try again.'
      );
    } finally {
      setAssessLoading(false);
    }
  };

  const newTurnsSinceAssessment = assessment
    ? Math.max(0, totalUserTurns - assessment.basedOnTurns)
    : 0;
  const assessedRank = assessment ? CEFR_ORDER.indexOf(assessment.level) : -1;
  const trackRank = CEFR_ORDER.indexOf(profile.level);
  const recommendationState: 'stay' | 'move-up' | 'move-down' = assessment
    ? assessedRank > trackRank
      ? 'move-up'
      : assessedRank < trackRank
        ? 'move-down'
        : 'stay'
    : 'stay';

  const confidenceStyle =
    assessment?.confidence === 'high'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : assessment?.confidence === 'medium'
        ? 'bg-blue-50 text-blue-700 border-blue-200'
        : 'bg-amber-50 text-amber-800 border-amber-200';

  const assessedDateLabel = assessment
    ? new Date(assessment.assessedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-7 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4F46E5]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Progress &amp; Placement</span>
          </div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-neutral-900 tracking-tight mt-0.5">
            Your {langMeta.name} {profile.level} Progress
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Goal: {profile.goal} · {profile.frequency} · {profile.sessionLength} per session
          </p>
        </div>

        <button
          onClick={() => setHighlightMistakes((h) => !h)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 w-fit ${
            highlightMistakes
              ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
              : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          {highlightMistakes ? 'Mistakes Highlighted' : 'Highlight Mistakes'}
        </button>
      </div>

      {/* Row 1: 4 Clean KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Speaking Time"
          value={`${totalMinutes} min`}
          hint={`Today: ${todayMinutes} / ${targetMinutes} min`}
          icon={<Clock className="w-4 h-4 text-[#4F46E5]" />}
        />
        <StatCard
          label={`${langMeta.name} Words Spoken`}
          value={totalUserWords.toLocaleString()}
          hint={`Across ${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`}
          icon={<MessageSquare className="w-4 h-4 text-blue-600" />}
        />
        <StatCard
          label="Topics Completed"
          value={`${completedInLang} / ${topics.length}`}
          hint={`${langMeta.name} lessons done`}
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
        />
        <StatCard
          label="Mistakes Caught"
          value={`${mistakeCount}`}
          hint={
            mistakeCount > 0 ? `${topGrammarTag} top focus` : `${masteredVocab} vocab mastered`
          }
          icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
        />
      </div>

      {/* Row 2: CEFR Level Assessment — prominent right at the top */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold text-neutral-900">CEFR Level Assessment</h2>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              {assessment
                ? `Assessed ${assessedDateLabel} · ${assessment.basedOnTurns} replies (${assessment.basedOnWords} words)`
                : `Your track: ${CEFR_PROFILES[profile.level].label}`}
            </p>
          </div>

          {totalUserTurns >= 3 && (
            <button
              type="button"
              onClick={() => void handleRunAssessment()}
              disabled={assessLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {assessLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Assessing…
                </>
              ) : assessment ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Re-assess
                </>
              ) : (
                <>
                  <Target className="w-3.5 h-3.5" />
                  Assess Level
                </>
              )}
            </button>
          )}
        </div>

        {assessError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 flex items-center justify-between gap-2">
            <span>{assessError}</span>
            <button
              type="button"
              onClick={() => void handleRunAssessment()}
              className="font-semibold underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Horizontal A1 - B2 Scale Bar */}
        <div className="grid grid-cols-4 gap-2.5">
          {CEFR_ORDER.map((lvl, idx) => {
            const isAssessed = assessment?.level === lvl;
            const isBelowAssessed = assessment ? idx < assessedRank : false;
            const isTrack = !assessment && profile.level === lvl;
            return (
              <div
                key={lvl}
                className={`h-10 rounded-xl border flex items-center justify-center text-xs font-bold transition-colors ${
                  isAssessed
                    ? 'bg-emerald-700 border-emerald-700 text-white shadow-sm'
                    : isBelowAssessed
                      ? 'bg-emerald-100/80 border-emerald-200 text-emerald-800'
                      : isTrack
                        ? 'bg-neutral-100 border-neutral-400 text-neutral-900'
                        : 'bg-white border-neutral-200 text-neutral-600'
                }`}
                title={
                  isAssessed
                    ? `Assessed: ${CEFR_PROFILES[lvl].label}`
                    : profile.level === lvl
                      ? `Current track: ${CEFR_PROFILES[lvl].label}`
                      : CEFR_PROFILES[lvl].label
                }
              >
                {lvl}
                {isAssessed && assessment.sublevel ? (
                  <span className="ml-1 text-[10px] font-medium opacity-85 hidden sm:inline">
                    {assessment.sublevel}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* State-specific detail strip */}
        {assessLoading ? (
          <div className="flex items-center gap-2 text-xs text-neutral-600 pt-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F46E5]" />
            <span>
              Evaluating {totalUserTurns} {langMeta.name} replies against CEFR A1–B2 criteria…
            </span>
          </div>
        ) : totalUserTurns < 3 ? (
          <div className="rounded-xl bg-[#FAFAFC] border border-neutral-200 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-800">
                  Not assessed yet — need 3 {langMeta.name} replies first
                </span>
                <span className="tabular-nums font-semibold text-neutral-500">
                  {totalUserTurns} / 3
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-neutral-200 overflow-hidden">
                <div
                  className="h-full bg-[#4F46E5] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((totalUserTurns / 3) * 100))}%` }}
                />
              </div>
            </div>
            {onGoToSpeak && (
              <button
                type="button"
                onClick={onGoToSpeak}
                className="px-3 py-1.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold whitespace-nowrap shrink-0 w-fit"
              >
                Practice in Speak
              </button>
            )}
          </div>
        ) : !assessment ? (
          <p className="text-xs text-neutral-600">
            You have <strong>{totalUserTurns} replies</strong> ({totalUserWords} words) ready. Click <strong>Assess Level</strong> to get an unbiased CEFR A1–B2 rating before changing your track.
          </p>
        ) : (
          <div className="space-y-3 pt-0.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${confidenceStyle}`}
                >
                  {assessment.confidence} confidence
                </span>
                {newTurnsSinceAssessment > 0 && (
                  <span className="text-[11px] font-semibold text-[#4F46E5]">
                    {newTurnsSinceAssessment} new{' '}
                    {newTurnsSinceAssessment === 1 ? 'reply' : 'replies'} since last check
                  </span>
                )}
              </div>

              {recommendationState !== 'stay' && onSelectLevel ? (
                <button
                  type="button"
                  onClick={() => onSelectLevel(assessment.level)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[#EEF2FF] hover:bg-indigo-100 text-[#4F46E5] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {recommendationState === 'move-up' ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  Switch Track to {assessment.level}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Aligned with track
                </span>
              )}
            </div>

            <p className="text-xs text-neutral-700 leading-relaxed">{assessment.rationale}</p>

            <button
              type="button"
              onClick={() => setShowDimensionDetails((prev) => !prev)}
              className="text-[11px] font-semibold text-[#4F46E5] hover:underline"
            >
              {showDimensionDetails ? 'Hide skill breakdown' : 'View skill breakdown (4 areas)'}
            </button>

            {showDimensionDetails && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                {(
                  [
                    { key: 'grammar', label: 'Grammar', data: assessment.dimensions.grammar },
                    {
                      key: 'vocabulary',
                      label: 'Vocabulary',
                      data: assessment.dimensions.vocabulary,
                    },
                    { key: 'fluency', label: 'Fluency', data: assessment.dimensions.fluency },
                    {
                      key: 'comprehension',
                      label: 'Comprehension',
                      data: assessment.dimensions.comprehension,
                    },
                  ] as const
                ).map(({ key, label, data }) => (
                  <div
                    key={key}
                    className="rounded-xl border border-neutral-200 bg-[#FAFAFC] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-neutral-800">{label}</span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                        style={{
                          backgroundColor: CEFR_PROFILES[data.level].badgeBg,
                          color: CEFR_PROFILES[data.level].badgeText,
                        }}
                      >
                        {data.level}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-600 leading-relaxed">{data.note}</p>
                  </div>
                ))}
              </div>
            )}

            {recentRatedSessions.length > 0 && (
              <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-neutral-400 mr-1">Recent sessions:</span>
                {recentRatedSessions.map((s) => {
                  const lvl = s.report!.assessedLevel!;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onOpenSession?.(s)}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-[11px]"
                    >
                      <span
                        className="font-bold"
                        style={{ color: CEFR_PROFILES[lvl].badgeText }}
                      >
                        {lvl}
                      </span>
                      <span className="text-neutral-600 truncate max-w-[140px]">
                        {s.topicTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Row 3: Session Goal + Accuracy Bar & Targeted Practice Drills */}
      <div className="grid lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Award className="w-4.5 h-4.5 text-[#4F46E5]" />
              <h2 className="text-[15px] font-bold text-neutral-900">Session Goal Progress</h2>
            </div>
            <div className="flex items-center justify-end text-xs font-semibold tabular-nums text-neutral-700">
              {todayMinutes} / {targetMinutes} mins ({goalPct}%)
            </div>
            <div className="h-2.5 rounded-full bg-neutral-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-100 space-y-2">
            <div className="text-sm font-bold text-neutral-900">Accuracy vs. Mistakes Bar</div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {naturalTurnsCount} natural ({naturalPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-600 font-semibold">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                {mistakeCount} {mistakeCount === 1 ? 'mistake' : 'mistakes'} ({mistakePct}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-neutral-100 overflow-hidden flex">
              {totalCheckedTurns > 0 ? (
                <>
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${naturalPct}%` }}
                  />
                  {highlightMistakes && mistakeCount > 0 && (
                    <div
                      className="h-full bg-rose-500 transition-all duration-300"
                      style={{ width: `${mistakePct}%` }}
                    />
                  )}
                </>
              ) : (
                <div className="h-full w-full bg-neutral-200/70" />
              )}
            </div>
            <p className="text-[11px] text-neutral-500 leading-relaxed">
              {totalCheckedTurns === 0
                ? `Chat in Teaching Mode or click Finish & Report to check your ${langMeta.name} replies.`
                : `Checked turns across your ${langMeta.name} sessions track grammar, vocabulary, and phrasing accuracy.`}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-5 space-y-3 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-neutral-900">Targeted Practice Drills</h2>
            <span className="text-xs font-medium text-neutral-400">Next session</span>
          </div>

          {targetedDrills.length > 0 ? (
            <div className="grid sm:grid-cols-3 gap-2.5 flex-1">
              {targetedDrills.map((drill, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#EEF2FF]/70 border border-indigo-100 px-3.5 py-3 text-xs font-semibold text-neutral-800 leading-snug"
                >
                  {drill}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-neutral-500 py-2">
              Finish a chat report or run a CEFR assessment to generate personalized drills for your next session.
            </p>
          )}
        </div>
      </div>

      {/* Row 4: Curriculum Coverage by Category */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3.5">
        <h2 className="text-[15px] font-bold text-neutral-900">
          Curriculum Coverage by Category
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          {categoryBreakdown.map((row) => {
            const donePct = row.total > 0 ? Math.round((row.done / row.total) * 100) : 0;
            return (
              <div key={row.cat} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-neutral-800 truncate">{row.cat}</span>
                  <span className="text-neutral-500 tabular-nums shrink-0">
                    {row.done} / {row.total}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${donePct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 px-4 py-3.5 space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
        <span className="truncate">{label}</span>
        {icon}
      </div>
      <div className="text-2xl font-extrabold text-neutral-900 tabular-nums">{value}</div>
      <div className="text-[11px] text-neutral-400 truncate">{hint}</div>
    </div>
  );
}
