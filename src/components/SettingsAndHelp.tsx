import { useState } from 'react';
import { AlertTriangle, Compass, Loader2, LogIn, Trash2, Volume2 } from 'lucide-react';
import type {
  CefrLevel,
  FlashcardOrder,
  LanguageId,
  LearnerProfile,
  LearningGoal,
  PracticeFrequency,
  SessionLength,
} from '../types';
import { getLanguageMeta, LANGUAGE_LIST } from '../data/languages';
import { getGrammarCheatsheet } from '../data/multilangCurriculum';
import { speakText } from '../utils/speech';
import { LanguageFlag } from './Icons';

interface SettingsSectionProps {
  profile: LearnerProfile;
  onUpdateProfile: (next: LearnerProfile) => void;
  onSelectLanguage?: (lang: LanguageId) => void;
  onSelectLevel?: (level: CefrLevel) => void;
  onOpenSetup?: () => void;
  onOpenAuth?: () => void;
  isSignedIn?: boolean;
  authEmail?: string | null;
  hasPasswordProvider?: boolean;
  onDeleteAccountAndData?: (password?: string) => Promise<void>;
}

const LEVELS: Array<{ id: CefrLevel; label: string }> = [
  { id: 'A1', label: "A1 Beginner — I'm only just getting started (short sentences & core words)" },
  { id: 'A2', label: 'A2 Elementary — I can handle simple everyday conversations & past/future basics' },
  { id: 'B1', label: 'B1 Intermediate — I can chat about many topics and connect ideas with reasons' },
  { id: 'B2', label: 'B2 Upper-Intermediate — Fluent, nuanced debates, idioms, and natural flow' },
];

const GOALS: LearningGoal[] = [
  'Travel',
  'Work / Career',
  'Exams / Study',
  'Fun / Personal Interest',
  'Living abroad / integration',
  'Family / Friends',
  'Other',
];

const FREQUENCIES: PracticeFrequency[] = [
  'Daily (5-7 days/week)',
  'Every other day',
  '1-2 times per week',
];

const SESSION_LENGTHS: SessionLength[] = [
  '5 mins',
  '10 mins',
  '15 mins',
  '30 mins or more',
];

export function SettingsSection({
  profile,
  onUpdateProfile,
  onSelectLanguage,
  onSelectLevel,
  onOpenSetup,
  onOpenAuth,
  isSignedIn,
  authEmail,
  hasPasswordProvider,
  onDeleteAccountAndData,
}: SettingsSectionProps) {
  const activeLanguage: LanguageId = profile.activeLanguage || 'hindi';
  const langMeta = getLanguageMeta(activeLanguage);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [reauthPassword, setReauthPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const canConfirmDelete =
    confirmText.trim().toUpperCase() === 'DELETE' &&
    (!isSignedIn || !hasPasswordProvider || reauthPassword.length > 0) &&
    !deleting;

  const handleConfirmDelete = async () => {
    if (!onDeleteAccountAndData || !canConfirmDelete) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      await onDeleteAccountAndData(
        isSignedIn && hasPasswordProvider ? reauthPassword : undefined
      );
      setConfirmOpen(false);
      setConfirmText('');
      setReauthPassword('');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to delete account and data. Please try again.';
      setDeleteError(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Learning Settings</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Full A1–B2 {langMeta.name} practice — switch languages or difficulty anytime
          </p>
        </div>
        {(onOpenSetup || (!isSignedIn && onOpenAuth)) && (
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {onOpenSetup && (
              <button
                type="button"
                onClick={onOpenSetup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 hover:border-[#4F46E5]/50 hover:text-[#4F46E5] text-xs font-semibold text-neutral-800 transition-colors"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Language &amp; Level Setup</span>
              </button>
            )}
            {!isSignedIn && onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign Up / Log In</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Learner Profile Preferences */}
      <section className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-6">
        {/* Practice Language Picker */}
        <div>
          <label className="block text-sm font-medium text-neutral-800 mb-2">
            Language to practice
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {LANGUAGE_LIST.map((lang) => {
              const selected = activeLanguage === lang.id;
              const savedLvl = profile.languageLevels?.[lang.id] || (lang.id === 'hindi' ? 'B1' : 'A1');
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => {
                    if (onSelectLanguage) onSelectLanguage(lang.id);
                    else onUpdateProfile({ ...profile, activeLanguage: lang.id });
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all ${
                    selected
                      ? 'border-[#4F46E5] bg-indigo-50 ring-1 ring-[#4F46E5]/30'
                      : 'border-neutral-200 bg-white hover:bg-neutral-50'
                  }`}
                >
                  <LanguageFlag language={lang.id} className="w-6 h-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-neutral-900 truncate">{lang.name}</div>
                    <div className="text-[10.5px] text-neutral-500 truncate">
                      {savedLvl} · {lang.examName}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">
              Your name
            </label>
            <input
              type="text"
              value={profile.name}
              placeholder="Enter your name"
              onChange={(e) => {
                const name = e.target.value;
                const initials = name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0].toUpperCase())
                  .join('');
                onUpdateProfile({ ...profile, name, initials });
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">
              What language should we show translations in?
            </label>
            <select
              value={profile.translationLanguage}
              onChange={(e) =>
                onUpdateProfile({ ...profile, translationLanguage: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            >
              <option>English (American)</option>
              <option>English (British)</option>
              <option>Simple English</option>
            </select>
          </div>
        </div>

        {/* Level */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-neutral-800 mb-1">
            Active difficulty mode for {langMeta.name} (AI adapts immediately)
          </legend>
          {LEVELS.map((lvl) => (
            <label key={lvl.id} className="flex items-start gap-2.5 cursor-pointer text-sm text-neutral-700">
              <input
                type="radio"
                name="level"
                checked={profile.level === lvl.id}
                onChange={() => {
                  if (onSelectLevel) onSelectLevel(lvl.id);
                  else {
                    onUpdateProfile({
                      ...profile,
                      level: lvl.id,
                      languageLevels: { ...(profile.languageLevels || {}), [activeLanguage]: lvl.id },
                    });
                  }
                }}
                className="mt-1 accent-[#4F46E5]"
              />
              <span>{lvl.label}</span>
            </label>
          ))}
        </fieldset>

        {/* Reason */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-neutral-800 mb-1">
            What&apos;s your main reason for learning?
          </legend>
          {GOALS.map((g) => (
            <label key={g} className="flex items-center gap-2.5 cursor-pointer text-sm text-neutral-700">
              <input
                type="radio"
                name="goal"
                checked={profile.goal === g}
                onChange={() => onUpdateProfile({ ...profile, goal: g })}
                className="accent-[#2563EB]"
              />
              <span>{g}</span>
            </label>
          ))}
        </fieldset>

        {/* Frequency */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-neutral-800 mb-1">
            How often do you want to practice?
          </legend>
          {FREQUENCIES.map((f) => (
            <label key={f} className="flex items-center gap-2.5 cursor-pointer text-sm text-neutral-700">
              <input
                type="radio"
                name="frequency"
                checked={profile.frequency === f}
                onChange={() => onUpdateProfile({ ...profile, frequency: f })}
                className="accent-[#2563EB]"
              />
              <span>{f}</span>
            </label>
          ))}
        </fieldset>

        {/* Session Length */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-neutral-800 mb-1">
            How long do you want to practice each session?
          </legend>
          {SESSION_LENGTHS.map((len) => (
            <label key={len} className="flex items-center gap-2.5 cursor-pointer text-sm text-neutral-700">
              <input
                type="radio"
                name="sessionLength"
                checked={profile.sessionLength === len}
                onChange={() => onUpdateProfile({ ...profile, sessionLength: len })}
                className="accent-[#2563EB]"
              />
              <span>{len}</span>
            </label>
          ))}
        </fieldset>

        {/* Flashcard Ordering Mode */}
        <div>
          <label className="block text-sm font-medium text-neutral-800 mb-1.5">
            Flashcard ordering mode:
          </label>
          <select
            value={profile.flashcardOrder}
            onChange={(e) =>
              onUpdateProfile({
                ...profile,
                flashcardOrder: e.target.value as FlashcardOrder,
              })
            }
            className="w-full max-w-sm px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
          >
            <option value="due-first">Spaced Repetition (Due First)</option>
            <option value="newest-first">Newest Words First</option>
            <option value="random">Mixed Order</option>
          </select>
        </div>

        {/* Custom AI instructions */}
        <div>
          <label className="block text-sm font-medium text-neutral-800 mb-1.5">
            Custom AI Tutor Instructions (Optional)
          </label>
          <textarea
            rows={3}
            value={profile.customInstructions}
            onChange={(e) =>
              onUpdateProfile({ ...profile, customInstructions: e.target.value })
            }
            placeholder={`e.g., Always highlight grammar mistakes gently and quiz me with ${langMeta.examName} follow-ups.`}
            className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
          />
        </div>
      </section>

      {/* Account & Data Deletion */}
      {onDeleteAccountAndData && (
        <section className="bg-white rounded-2xl border border-rose-200/90 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{isSignedIn ? 'Delete Account & All Data' : 'Delete All Local Data'}</span>
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed max-w-xl">
                {isSignedIn
                  ? `Permanently delete your UniSpeak account${authEmail ? ` (${authEmail})` : ''} and erase all cloud and browser data — including conversations, vocabulary flashcards, custom lessons, stories, and progress.`
                  : 'Permanently erase all conversations, vocabulary flashcards, custom lessons, stories, and preferences stored in this browser.'}
              </p>
            </div>

            {!confirmOpen && (
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(true);
                  setDeleteError(null);
                  setConfirmText('');
                  setReauthPassword('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isSignedIn ? 'Delete Account' : 'Delete All Data'}</span>
              </button>
            )}
          </div>

          {confirmOpen && (
            <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-4 space-y-3.5">
              <p className="text-xs font-semibold text-rose-950">
                This cannot be undone. Type <span className="font-mono font-bold">DELETE</span> below
                to permanently remove everything.
              </p>

              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11.5px] font-semibold text-rose-900">
                    Confirmation (type DELETE)
                  </span>
                  <input
                    type="text"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="DELETE"
                    autoComplete="off"
                    className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </label>

                {isSignedIn && hasPasswordProvider && (
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-rose-900">
                      Current password (required to verify)
                    </span>
                    <input
                      type="password"
                      value={reauthPassword}
                      onChange={(e) => setReauthPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </label>
                )}
              </div>

              {deleteError && (
                <div className="rounded-lg bg-white border border-rose-300 px-3 py-2 text-xs text-rose-800 font-medium">
                  {deleteError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setConfirmOpen(false);
                    setDeleteError(null);
                    setConfirmText('');
                    setReauthPassword('');
                  }}
                  className="px-3.5 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canConfirmDelete}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {deleting
                      ? 'Deleting account & data…'
                      : isSignedIn
                        ? 'Permanently Delete Account & Data'
                        : 'Permanently Delete Local Data'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function HelpSection({
  speechRate,
  language = 'hindi',
}: {
  speechRate: number;
  language?: LanguageId;
}) {
  const langMeta = getLanguageMeta(language);
  const cheatsheet = getGrammarCheatsheet(language);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          {langMeta.name} A1 → B2 Help &amp; Grammar Tips
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          Quick reference sheets built to take you from Beginner (A1) to Upper-Intermediate (B2) {langMeta.name} fluency
        </p>
      </div>

      <div className="space-y-4">
        {cheatsheet.map((section) => (
          <div
            key={section.title}
            className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3"
          >
            <h2 className="text-lg font-bold text-neutral-900">{section.title}</h2>
            <p className="text-sm text-neutral-600 leading-relaxed">{section.summary}</p>
            <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 overflow-hidden">
              {section.examples.map((ex, i) => (
                <div
                  key={i}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-neutral-50/50"
                >
                  <div>
                    <div
                      className={`${language === 'hindi' ? 'font-hindi' : ''} text-[15px] font-semibold text-neutral-900`}
                    >
                      {ex.hi}
                    </div>
                    <div className="text-xs text-neutral-500">{ex.en}</div>
                  </div>
                  <button
                    onClick={() =>
                      speakText(ex.hi, {
                        lang: langMeta.speechLocale,
                        rate: speechRate,
                      })
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:text-[#4F46E5] hover:bg-neutral-200/60 shrink-0"
                    aria-label={`Play ${ex.hi}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              <strong>Exam tip:</strong> {section.tip}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
