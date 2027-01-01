import { useMemo, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  X,
  Loader2,
  AlertCircle,
  Clock,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Award,
  Check,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import type { CefrLevel, ChatSession, LearnerProfile, TopicItem } from '../types';
import { CEFR_ORDER, CEFR_PROFILES, getLanguageMeta } from '../data/languages';

interface FeedbackReportModalProps {
  session: ChatSession;
  profile: LearnerProfile;
  allTopics: TopicItem[];
  completedTopicIds: string[];
  allSessionsForLang: ChatSession[];
  reportLoading: boolean;
  reportError: string;
  onRefresh: () => void;
  onClose: () => void;
  onKeepChatting: () => void;
  onBackToPath: () => void;
  onSelectLevel?: (lvl: CefrLevel) => void;
}

function normalizeForDedup(s: string): string {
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

/**
 * Highlights the exact differing word(s)/span between `original` and `better`
 * when possible, falling back cleanly to highlighting the full phrase.
 */
export function renderHighlightedMistake(original: string, better: string, highlight: boolean) {
  if (!highlight) {
    return <span>“{original}”</span>;
  }

  const origWords = original.trim().split(/\s+/);
  const betterSet = new Set(
    better
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:।"'“”‘’]+/g, '')
      .split(/\s+/)
      .filter(Boolean)
  );

  // Only highlight individual differing words when it's a multi-word sentence and some words match
  const flags = origWords.map((w) => {
    const clean = w.toLowerCase().replace(/[.,!?;:।"'“”‘’]+/g, '');
    return clean.length > 0 && !betterSet.has(clean);
  });
  const matchedCount = flags.filter((f) => !f).length;
  const diffCount = flags.filter(Boolean).length;

  if (origWords.length <= 1 || matchedCount === 0 || diffCount === 0) {
    return (
      <span>
        “
        <mark className="bg-[#FFE4E6] text-[#9F1239] px-1 py-0.5 rounded font-medium">
          {original}
        </mark>
        ”
      </span>
    );
  }

  return (
    <span>
      “
      {origWords.map((word, i) => (
        <span key={i}>
          {i > 0 ? ' ' : ''}
          {flags[i] ? (
            <mark className="bg-[#FFE4E6] text-[#9F1239] px-1 py-0.5 rounded font-medium">
              {word}
            </mark>
          ) : (
            word
          )}
        </span>
      ))}
      ”
    </span>
  );
}

export function FeedbackReportModal({
  session,
  profile,
  allTopics,
  completedTopicIds,
  allSessionsForLang,
  reportLoading,
  reportError,
  onRefresh,
  onClose,
  onKeepChatting,
  onBackToPath,
  onSelectLevel,
}: FeedbackReportModalProps) {
  const [highlightMistakes, setHighlightMistakes] = useState(true);
  const activeLanguage = profile.activeLanguage || session.language || 'hindi';
  const langMeta = getLanguageMeta(activeLanguage);
  const scriptFont = langMeta.id === 'hindi' ? 'font-hindi' : '';

  const report = session.report;

  const {
    sessionMinutes,
    todayMinutes,
    targetMinutes,
    goalPct,
    sessionWords,
    completedInLang,
    mistakeCount,
    naturalCount,
    naturalPct,
    mistakePct,
    totalChecked,
    categoryRows,
  } = useMemo(() => {
    const sessMins =
      session.durationSeconds > 0 ? Math.max(1, Math.round(session.durationSeconds / 60)) : 0;
    const now = new Date();
    const sessionsWithCurrent = allSessionsForLang.some((s) => s.id === session.id)
      ? allSessionsForLang
      : [session, ...allSessionsForLang];

    const todaySecs = sessionsWithCurrent
      .filter((s) => isSameDayLocal(s.updatedAt || s.startedAt, now))
      .reduce((sum, s) => sum + s.durationSeconds, 0);
    const tMins = todaySecs > 0 ? Math.max(sessMins, Math.round(todaySecs / 60)) : sessMins;

    const tgtMins =
      profile.sessionLength === '5 mins'
        ? 5
        : profile.sessionLength === '10 mins'
          ? 10
          : profile.sessionLength === '15 mins'
            ? 15
            : 30;
    const gPct = Math.min(100, Math.round((tMins / tgtMins) * 100));

    const userMsgs = session.messages.filter(
      (m) => m.role === 'user' && m.content.trim().length > 0
    );
    const words =
      session.wordsPracticed > 0
        ? session.wordsPracticed
        : userMsgs.reduce(
            (sum, m) => sum + m.content.trim().split(/\s+/).filter(Boolean).length,
            0
          );

    const completed = allTopics.filter((t) => completedTopicIds.includes(t.id)).length;

    // Accurate deduplicated mistake & natural counts for this session
    const reportMistakes = report?.keyMistakes || [];
    const reportNorms = reportMistakes.map((km) => normalizeForDedup(km.original));

    let natural = 0;
    let inlineErrs = 0;
    const inlineErrNorms: string[] = [];

    for (const m of userMsgs) {
      const norm = normalizeForDedup(m.content);
      if (m.correction?.hasError) {
        inlineErrs += 1;
        inlineErrNorms.push(norm);
      } else {
        const flaggedInReport = reportNorms.some(
          (rn) => rn && (rn === norm || norm.includes(rn) || rn.includes(norm))
        );
        if (!flaggedInReport && (m.correction || report)) {
          natural += 1;
        }
      }
    }

    const extraReportErrs = reportMistakes.filter((km) => {
      const normKm = normalizeForDedup(km.original);
      return !inlineErrNorms.some(
        (inl) => inl && (inl === normKm || inl.includes(normKm) || normKm.includes(inl))
      );
    }).length;

    const totalMistakes = reportMistakes.length > 0 ? Math.max(reportMistakes.length, inlineErrs + extraReportErrs) : inlineErrs;
    const total = natural + totalMistakes;
    const natPct = total > 0 ? Math.round((natural / total) * 100) : 0;
    const misPct = total > 0 ? 100 - natPct : 0;

    const categories = Array.from(new Set(allTopics.map((t) => t.category))).map((cat) => {
      const totalInCat = allTopics.filter((t) => t.category === cat).length;
      const doneInCat = allTopics.filter(
        (t) => t.category === cat && completedTopicIds.includes(t.id)
      ).length;
      return { cat, done: doneInCat, total: totalInCat };
    });

    return {
      sessionMinutes: sessMins,
      todayMinutes: tMins,
      targetMinutes: tgtMins,
      goalPct: gPct,
      sessionWords: words,
      completedInLang: completed,
      mistakeCount: totalMistakes,
      naturalCount: natural,
      naturalPct: natPct,
      mistakePct: misPct,
      totalChecked: total,
      categoryRows: categories,
    };
  }, [session, allSessionsForLang, allTopics, completedTopicIds, profile.sessionLength, report]);

  const assessedLevel: CefrLevel | undefined = report?.assessedLevel;
  const displayLevel: CefrLevel = assessedLevel || profile.level;
  const displayLevelStyle = CEFR_PROFILES[displayLevel];
  const assessedRank = assessedLevel ? CEFR_ORDER.indexOf(assessedLevel) : -1;
  const trackRank = CEFR_ORDER.indexOf(profile.level);
  const canSwitchTrack = Boolean(assessedLevel && assessedLevel !== profile.level && onSelectLevel);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/45 backdrop-blur-[2px]">
      <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="shrink-0 px-6 sm:px-7 pt-5 pb-4 border-b border-neutral-100 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4F46E5]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Feedback Report</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-900 mt-0.5 tracking-tight">
              Your {langMeta.name} {profile.level} Progress
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {report && !reportLoading && (
              <>
                <button
                  type="button"
                  onClick={() => setHighlightMistakes((prev) => !prev)}
                  className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                    highlightMistakes
                      ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {highlightMistakes ? 'Mistakes Highlighted' : 'Highlight Mistakes'}
                </button>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors"
                  title="Re-analyze all messages in this conversation"
                  aria-label="Refresh feedback report"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors"
              aria-label="Close report"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-7 py-5 bg-[#FAFAFC]">
          {reportLoading ? (
            <div className="py-16 flex flex-col items-center gap-3 text-sm text-neutral-600">
              <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
              <span className="font-medium text-neutral-800">
                Analyzing every {langMeta.name} message you wrote…
              </span>
              <span className="text-xs text-neutral-500">
                Checking grammar, vocabulary, fluency, and CEFR placement
              </span>
            </div>
          ) : reportError ? (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-3 max-w-xl mx-auto my-8">
              <div className="flex items-start gap-2.5 text-sm text-rose-900">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Could not generate feedback report</div>
                  <p className="text-xs text-rose-800 mt-1 leading-relaxed">{reportError}</p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Try Again
                </button>
              </div>
            </div>
          ) : report ? (
            <div className="space-y-4">
              {/* Row 1: 4 Stat KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <ReportKpiCard
                  label="Speaking Time"
                  value={`${sessionMinutes} min`}
                  icon={<Clock className="w-4 h-4 text-[#4F46E5]" />}
                />
                <ReportKpiCard
                  label={`${langMeta.name} Words Spoken`}
                  value={sessionWords.toLocaleString()}
                  icon={<MessageSquare className="w-4 h-4 text-blue-600" />}
                />
                <ReportKpiCard
                  label="Topics Completed"
                  value={`${completedInLang} / ${allTopics.length}`}
                  icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                />
                <ReportKpiCard
                  label="Mistakes Caught"
                  value={`${mistakeCount}`}
                  icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
                />
              </div>

              {/* Row 2: 2-Column Main Dashboard */}
              <div className="grid lg:grid-cols-12 gap-4 items-start">
                {/* Left Column (5/12) */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Session Goal Progress + Accuracy vs Mistakes */}
                  <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#4F46E5]" />
                        <h4 className="text-sm font-bold text-neutral-900">Session Goal Progress</h4>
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

                    <div className="pt-3.5 border-t border-neutral-100 space-y-2">
                      <h5 className="text-sm font-bold text-neutral-900">
                        Accuracy vs. Mistakes Bar
                      </h5>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          {naturalCount} natural ({naturalPct}%)
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-rose-600 font-semibold">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          {mistakeCount} {mistakeCount === 1 ? 'mistake' : 'mistakes'} ({mistakePct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-neutral-100 overflow-hidden flex">
                        {totalChecked > 0 ? (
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
                    </div>
                  </div>

                  {/* Curriculum Coverage by Category */}
                  <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3.5">
                    <h4 className="text-sm font-bold text-neutral-900">
                      Curriculum Coverage by Category
                    </h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                      {categoryRows.map((row) => {
                        const pct = row.total > 0 ? Math.round((row.done / row.total) * 100) : 0;
                        return (
                          <div key={row.cat} className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                              <span className="font-semibold text-neutral-800 truncate">
                                {row.cat}
                              </span>
                              <span className="text-neutral-500 tabular-nums shrink-0">
                                {row.done} / {row.total}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column (7/12) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Your Mistakes in Context */}
                  <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-neutral-900">
                        Your Mistakes in Context
                      </h4>
                      <span className="text-xs font-medium text-neutral-500 tabular-nums">
                        {report.keyMistakes?.length || 0} flagged
                      </span>
                    </div>

                    {report.keyMistakes?.length > 0 ? (
                      <div className="space-y-2.5">
                        {report.keyMistakes.map((km, i) => (
                          <div
                            key={i}
                            className="rounded-xl bg-[#FAFAFC] border border-neutral-200 px-3.5 py-2.5 space-y-1.5"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className={`text-sm text-neutral-900 ${scriptFont} leading-snug`}>
                                {renderHighlightedMistake(km.original, km.better, highlightMistakes)}
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold shrink-0 w-fit max-w-full ${scriptFont}`}
                              >
                                <Check className="w-3 h-3 shrink-0" />
                                <span className="truncate sm:whitespace-normal">{km.better}</span>
                              </span>
                            </div>
                            <p className="text-xs text-neutral-600 leading-relaxed">{km.why}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          No grammar or phrasing errors were flagged in your {langMeta.name} messages for {profile.level}.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* CEFR Level Assessment */}
                  <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2.5 flex-1 min-w-0">
                        <div>
                          <h4 className="text-sm font-bold text-neutral-900">
                            CEFR Level Assessment
                          </h4>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            {report.b1LevelCheck}
                            {assessedLevel && assessedLevel !== profile.level
                              ? ` · Current track: ${profile.level}`
                              : ''}
                          </p>
                        </div>

                        <div className="grid grid-cols-4 gap-2">
                          {CEFR_ORDER.map((lvl) => {
                            const isActive = lvl === displayLevel;
                            const style = CEFR_PROFILES[lvl];
                            return (
                              <div
                                key={lvl}
                                className="h-9 rounded-lg border flex items-center justify-center text-xs font-bold transition-colors"
                                style={
                                  isActive
                                    ? {
                                        backgroundColor: '#059669',
                                        borderColor: '#059669',
                                        color: '#FFFFFF',
                                      }
                                    : {
                                        backgroundColor: '#F3F4F6',
                                        borderColor: lvl === profile.level ? '#9CA3AF' : '#E5E7EB',
                                        color: '#374151',
                                      }
                                }
                                title={style.label}
                              >
                                {lvl}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div
                          className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-extrabold shadow-sm"
                          style={{
                            backgroundColor: assessedLevel ? '#059669' : displayLevelStyle.badgeBg,
                            color: assessedLevel ? '#FFFFFF' : displayLevelStyle.badgeText,
                          }}
                        >
                          {displayLevel}
                        </div>
                        {canSwitchTrack && (
                          <button
                            type="button"
                            onClick={() => onSelectLevel?.(assessedLevel!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF2FF] hover:bg-indigo-100 text-[#4F46E5] text-[11px] font-semibold transition-colors whitespace-nowrap"
                          >
                            {assessedRank > trackRank ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            )}
                            Switch to {assessedLevel}
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-neutral-600 leading-relaxed pt-1 border-t border-neutral-100">
                      {report.overallSummary}
                    </p>
                  </div>

                  {/* Targeted Practice Drills */}
                  {report.suggestedDrills?.length > 0 && (
                    <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-neutral-900">
                          Targeted Practice Drills
                        </h4>
                        <span className="text-xs font-medium text-neutral-400">Next session</span>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-2.5">
                        {report.suggestedDrills.slice(0, 3).map((drill, i) => (
                          <div
                            key={i}
                            className="rounded-xl bg-[#EEF2FF]/70 border border-indigo-100 px-3.5 py-3 text-xs font-semibold text-neutral-800 leading-snug"
                          >
                            {drill}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Strengths & Focus Areas Strip */}
              {(report.strengths?.length > 0 || report.focusAreas?.length > 0) && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-neutral-200 p-4">
                    <h4 className="text-xs font-bold text-emerald-700 mb-2">What You Did Well</h4>
                    <ul className="space-y-1.5 text-xs text-neutral-700">
                      {report.strengths.map((s, i) => (
                        <li key={i} className="leading-relaxed">
                          • {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-white rounded-2xl border border-neutral-200 p-4">
                    <h4 className="text-xs font-bold text-amber-700 mb-2">Focus Areas</h4>
                    <ul className="space-y-1.5 text-xs text-neutral-700">
                      {report.focusAreas.map((f, i) => (
                        <li key={i} className="leading-relaxed">
                          • {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-neutral-800">
                Session marked complete and saved to History!
              </p>
              <p className="text-xs text-neutral-500">
                Your {langMeta.name} ({profile.level}) practice is saved locally and synced to your account when signed in.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 sm:px-7 py-3.5 bg-white border-t border-neutral-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onKeepChatting}
            className="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors"
          >
            Keep Chatting
          </button>
          <button
            type="button"
            onClick={onBackToPath}
            className="px-5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
          >
            Back to My Path
          </button>
        </div>
      </div>
    </div>
  );
}

function ReportKpiCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 px-4 py-3.5">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-neutral-500">
        <span className="truncate">{label}</span>
        {icon}
      </div>
      <div className="text-xl font-extrabold text-neutral-900 mt-1 tabular-nums">{value}</div>
    </div>
  );
}
