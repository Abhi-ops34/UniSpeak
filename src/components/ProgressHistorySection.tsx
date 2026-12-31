import { useState, useMemo } from 'react';
import {
  Trash2,
  MessageSquare,
  CheckCircle2,
  Clock,
  BookOpen,
  Award,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import type { ChatSession, LearnerProfile, TopicItem, TutorPersona, VocabItem } from '../types';
import { getLanguageMeta } from '../data/languages';
import { TutorAvatar } from './Icons';

interface HistorySectionProps {
  sessions: ChatSession[];
  tutors: TutorPersona[];
  onOpenSession: (session: ChatSession) => void;
  onDeleteSession: (id: string) => void;
}

export function HistorySection({
  sessions,
  tutors,
  onOpenSession,
  onDeleteSession,
}: HistorySectionProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-7 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Conversation History</h1>
        <p className="text-sm text-neutral-500 mt-0.5 tabular-nums">
          {sessions.length} saved conversations — reopen any chat to review feedback or continue speaking
        </p>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center">
          <MessageSquare className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-neutral-800">No conversations yet</p>
          <p className="text-xs text-neutral-500 mt-1">
            Head to Speak and start a café roleplay or B1 exam practice!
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
                    <div className="text-xs text-neutral-600 mt-1">
                      {s.messages.length} turns · {s.wordsPracticed} words spoken
                      {s.report ? ` · Report: ${s.report.b1LevelCheck}` : ''}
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
}

interface HighlightedMistake {
  id: string;
  sessionId: string;
  session: ChatSession;
  topicTitle: string;
  topicCategory: string;
  grammarTag: string;
  original: string;
  corrected: string;
  explanation: string;
}

export function ProgressSection({
  sessions,
  vocab,
  topics,
  completedTopicIds,
  profile,
  onOpenSession,
}: ProgressSectionProps) {
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [highlightMistakes, setHighlightMistakes] = useState(true);

  const totalMinutes = Math.round(
    sessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60
  );
  const totalWords = sessions.reduce((sum, s) => sum + s.wordsPracticed, 0);
  const masteredVocab = vocab.filter((v) => v.mastered).length;
  const targetMinutes =
    profile.sessionLength === '5 mins'
      ? 5
      : profile.sessionLength === '10 mins'
        ? 10
        : profile.sessionLength === '15 mins'
          ? 15
          : 30;
  const goalPct = Math.min(100, Math.round((totalMinutes / targetMinutes) * 100));

  const { allMistakes, naturalTurnsCount } = useMemo(() => {
    const items: HighlightedMistake[] = [];
    const seenKeys = new Set<string>();
    let natural = 0;

    for (const s of sessions) {
      for (const m of s.messages) {
        if (m.role !== 'user') continue;
        if (m.correction && !m.correction.hasError) {
          natural += 1;
        } else if (m.correction && m.correction.hasError) {
          const key = `${s.id}::${m.content.trim()}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            items.push({
              id: m.id,
              sessionId: s.id,
              session: s,
              topicTitle: s.topicTitle,
              topicCategory: s.topicCategory,
              grammarTag: m.correction.grammarTag || 'Grammar',
              original: m.content,
              corrected: m.correction.corrected,
              explanation: m.correction.explanation,
            });
          }
        }
      }
      if (s.report?.keyMistakes?.length) {
        s.report.keyMistakes.forEach((km, idx) => {
          const key = `${s.id}::${km.original.trim()}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            items.push({
              id: `${s.id}_rep_${idx}`,
              sessionId: s.id,
              session: s,
              topicTitle: s.topicTitle,
              topicCategory: s.topicCategory,
              grammarTag: 'Session Report',
              original: km.original,
              corrected: km.better,
              explanation: km.why,
            });
          }
        });
      }
    }

    return { allMistakes: items, naturalTurnsCount: natural };
  }, [sessions]);

  const totalCheckedTurns = naturalTurnsCount + allMistakes.length;
  const naturalPct =
    totalCheckedTurns > 0 ? Math.round((naturalTurnsCount / totalCheckedTurns) * 100) : 0;
  const mistakePct = totalCheckedTurns > 0 ? 100 - naturalPct : 0;

  const grammarTagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of allMistakes) {
      map.set(m.grammarTag, (map.get(m.grammarTag) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }, [allMistakes]);

  const categoryBreakdown = Array.from(new Set(topics.map((t) => t.category))).map((cat) => {
    const total = topics.filter((t) => t.category === cat).length;
    const done = topics.filter((t) => t.category === cat && completedTopicIds.includes(t.id)).length;
    const mistakeCount = allMistakes.filter((m) => m.topicCategory === cat).length;
    return { cat, done, total, mistakeCount };
  });

  const filteredMistakes = allMistakes.filter((m) => {
    if (selectedTag && m.grammarTag !== selectedTag) return false;
    if (selectedCategory && m.topicCategory !== selectedCategory) return false;
    return true;
  });

  const langMeta = getLanguageMeta(profile.activeLanguage || 'hindi');
  const scriptFont = langMeta.id === 'hindi' ? 'font-hindi' : '';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-7 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Your {langMeta.name} {profile.level} Progress</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Goal: {profile.goal} · Practice plan: {profile.frequency} · {profile.sessionLength} per session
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

      {/* Stat Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Speaking Time"
          value={`${totalMinutes} min`}
          hint={`Daily target: ${targetMinutes} min`}
          icon={<Clock className="w-4 h-4 text-[#4F46E5]" />}
        />
        <StatCard
          label={`${langMeta.name} Words Spoken`}
          value={totalWords.toLocaleString()}
          hint={`Across ${sessions.length} sessions`}
          icon={<MessageSquare className="w-4 h-4 text-blue-600" />}
        />
        <StatCard
          label="Topics Completed"
          value={`${completedTopicIds.length} / ${topics.length}`}
          hint="Use Mark Done on any lesson"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
        />
        <StatCard
          label="Mistakes Caught"
          value={`${allMistakes.length}`}
          hint={
            allMistakes.length > 0
              ? `${grammarTagCounts[0]?.tag || 'Grammar'} needs focus`
              : `${masteredVocab} vocab mastered`
          }
          icon={<AlertTriangle className="w-4 h-4 text-amber-600" />}
        />
      </div>

      {/* Session Goal & Mistake-Highlighted Accuracy Progress Bars */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-5">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#4F46E5]" />
              <h2 className="text-base font-bold text-neutral-900">Session Goal Progress</h2>
            </div>
            <span className="text-sm font-semibold tabular-nums text-neutral-700">
              {totalMinutes} / {targetMinutes} mins ({goalPct}%)
            </span>
          </div>
          <div className="h-3 rounded-full bg-neutral-100 overflow-hidden flex">
            <div
              className="h-full bg-[#4F46E5] transition-all duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>

        {/* Accuracy vs Mistake Highlight Bar */}
        <div className="pt-4 border-t border-neutral-100 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-neutral-900">
              Accuracy vs. Mistakes Bar
            </div>
            <div className="flex items-center gap-4 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                {naturalTurnsCount} natural ({naturalPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-600 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                {allMistakes.length} mistakes ({mistakePct}%)
              </span>
            </div>
          </div>

          <div className="h-3.5 rounded-full bg-neutral-100 overflow-hidden flex">
            {totalCheckedTurns > 0 ? (
              <>
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${naturalPct}%` }}
                  title={`${naturalTurnsCount} natural sentences`}
                />
                {highlightMistakes && allMistakes.length > 0 && (
                  <div
                    className="h-full bg-rose-500 transition-all duration-300"
                    style={{ width: `${mistakePct}%` }}
                    title={`${allMistakes.length} mistakes to review`}
                  />
                )}
              </>
            ) : (
              <div className="h-full w-full bg-neutral-100" />
            )}
          </div>

          {totalCheckedTurns === 0 ? (
            <p className="text-xs text-neutral-500">
              Chat in <strong>Teaching Mode</strong> to automatically check your Hindi sentences and highlight mistakes right in this bar.
            </p>
          ) : (
            <p className="text-xs text-neutral-500">
              The rose section highlights every checked sentence that had a gender, postposition, or tense error.
            </p>
          )}
        </div>
      </div>

      {/* Topic Category Progress with Mistake Highlight Markers */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-neutral-900">Curriculum Coverage by Category</h2>
          {selectedCategory && (
            <button
              onClick={() => setSelectedCategory(null)}
              className="text-xs font-semibold text-[#4F46E5] hover:underline"
            >
              Clear category filter ({selectedCategory})
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
          {categoryBreakdown.map((row) => {
            const donePct = row.total > 0 ? Math.round((row.done / row.total) * 100) : 0;
            const hasMistakes = highlightMistakes && row.mistakeCount > 0;
            const isSelected = selectedCategory === row.cat;
            return (
              <button
                key={row.cat}
                onClick={() =>
                  setSelectedCategory((prev) => (prev === row.cat ? null : row.cat))
                }
                className={`text-left space-y-1.5 rounded-xl p-2 -m-2 transition-colors ${
                  isSelected ? 'bg-[#EEF2FF]' : 'hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-neutral-800">{row.cat}</span>
                  <div className="flex items-center gap-2 tabular-nums">
                    {hasMistakes && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FFE8E5] text-[#B91C1C] text-[11px] font-semibold">
                        <AlertTriangle className="w-3 h-3" />
                        {row.mistakeCount} {row.mistakeCount === 1 ? 'mistake' : 'mistakes'}
                      </span>
                    )}
                    <span className="text-neutral-500">
                      {row.done} / {row.total}
                    </span>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-neutral-100 overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${donePct}%` }}
                  />
                  {hasMistakes && (
                    <div
                      className="h-full bg-[#4F46E5] transition-all duration-300"
                      style={{
                        width: `${Math.max(8, Math.min(100 - donePct, row.mistakeCount * 10))}%`,
                      }}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mistakes You Are Making — Breakdown Bars & Highlighted Cards */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-neutral-900">
              Mistake Highlights &amp; Focus Areas
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Click any grammar bar or category above to filter the exact mistakes to fix before your exam
            </p>
          </div>
          {selectedTag && (
            <button
              onClick={() => setSelectedTag(null)}
              className="text-xs font-semibold text-[#4F46E5] hover:underline"
            >
              Show all ({allMistakes.length})
            </button>
          )}
        </div>

        {allMistakes.length === 0 ? (
          <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-6 text-center space-y-1">
            <BookOpen className="w-6 h-6 text-neutral-300 mx-auto" />
            <p className="text-sm font-medium text-neutral-800">No mistakes logged yet</p>
            <p className="text-xs text-neutral-500">
              Send messages in Teaching Mode or click Finish &amp; Report to automatically highlight your grammar and phrasing mistakes here.
            </p>
          </div>
        ) : (
          <>
            {/* Grammar Mistake Bars */}
            <div className="grid sm:grid-cols-2 gap-3">
              {grammarTagCounts.map(({ tag, count }) => {
                const maxCount = grammarTagCounts[0]?.count || 1;
                const widthPct = Math.round((count / maxCount) * 100);
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag((prev) => (prev === tag ? null : tag))}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-[#4F46E5] bg-[#EEF2FF]'
                        : 'border-neutral-200 bg-neutral-50/70 hover:bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-neutral-900">{tag}</span>
                      <span className="text-[#4F46E5] font-semibold tabular-nums">
                        {count} {count === 1 ? 'mistake' : 'mistakes'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-neutral-200/70 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Highlighted Mistake List */}
            <div className="space-y-2.5 pt-1">
              {filteredMistakes.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-4 space-y-1.5 transition-colors ${
                    highlightMistakes
                      ? 'bg-[#FFF9F8] border-[#FECACA]'
                      : 'bg-neutral-50 border-neutral-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#B91C1C]">
                      {item.grammarTag}
                      <span className="text-neutral-500 font-normal">
                        {' '}· {item.topicTitle} ({item.topicCategory})
                      </span>
                    </span>
                    {onOpenSession && (
                      <button
                        onClick={() => onOpenSession(item.session)}
                        className="inline-flex items-center gap-0.5 text-neutral-600 hover:text-[#4F46E5] font-semibold whitespace-nowrap shrink-0"
                      >
                        Open Chat
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className={`text-sm ${scriptFont} text-[#991B1B] bg-[#FEE2E2]/70 px-2.5 py-1 rounded-lg inline-block line-through decoration-[#4F46E5]`}>
                    {item.original}
                  </div>
                  <div className={`text-sm ${scriptFont} font-semibold text-emerald-800`}>
                    {item.corrected}
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">{item.explanation}</p>
                </div>
              ))}
              {filteredMistakes.length === 0 && (
                <p className="text-xs text-neutral-500 text-center py-4">
                  No mistakes match the selected filter.
                </p>
              )}
            </div>
          </>
        )}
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
    <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span>{label}</span>
        {icon}
      </div>
      <div className="text-2xl font-bold text-neutral-900 tabular-nums">{value}</div>
      <div className="text-xs text-neutral-500">{hint}</div>
    </div>
  );
}
