import { useState, useEffect } from 'react';
import { X, Volume2 } from 'lucide-react';
import type { CefrLevel, CorrectionMode, LanguageId, LearnerProfile } from '../types';
import { CEFR_ORDER, CEFR_PROFILES, getLanguageMeta, LANGUAGE_LIST } from '../data/languages';
import { getVoicesForLocale, speakText } from '../utils/speech';
import { LanguageFlag } from './Icons';

interface ChatSettingsModalProps {
  open: boolean;
  onClose: () => void;
  profile: LearnerProfile;
  onUpdateProfile: (next: LearnerProfile) => void;
  onSelectLanguage?: (lang: LanguageId) => void;
  onSelectLevel?: (level: CefrLevel) => void;
}

export function ChatSettingsModal({
  open,
  onClose,
  profile,
  onUpdateProfile,
  onSelectLanguage,
  onSelectLevel,
}: ChatSettingsModalProps) {
  const activeLanguage: LanguageId = profile.activeLanguage || 'hindi';
  const langMeta = getLanguageMeta(activeLanguage);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!open || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const load = () => setVoices(getVoicesForLocale(langMeta.speechLocale));
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', load);
  }, [open, langMeta.speechLocale]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]">
      <div className="bg-white rounded-2xl shadow-2xl border border-neutral-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">Chat &amp; Voice Settings</h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Customize {langMeta.name} speech, AI difficulty (A1–B2), and coaching style
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Language & Difficulty Mode */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-2">
                Practice Language
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {LANGUAGE_LIST.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      if (onSelectLanguage) onSelectLanguage(lang.id);
                      else onUpdateProfile({ ...profile, activeLanguage: lang.id });
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-[11.5px] font-semibold transition-colors ${
                      activeLanguage === lang.id
                        ? 'border-[#4F46E5] bg-indigo-50 text-[#4F46E5]'
                        : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <LanguageFlag language={lang.id} className="w-4 h-3" />
                    <span className="truncate">{lang.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-2">
                AI Difficulty Mode (A1–B2)
              </label>
              <div className="grid grid-cols-4 gap-1 bg-neutral-100 p-1 rounded-xl">
                {CEFR_ORDER.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      if (onSelectLevel) onSelectLevel(lvl);
                      else {
                        onUpdateProfile({
                          ...profile,
                          level: lvl,
                          languageLevels: { ...(profile.languageLevels || {}), [activeLanguage]: lvl },
                        });
                      }
                    }}
                    className={`py-2 px-1 rounded-lg text-xs font-bold transition-colors ${
                      profile.level === lvl
                        ? 'bg-[#4F46E5] text-white shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-neutral-500 mt-1.5">
                {CEFR_PROFILES[profile.level].label}: {CEFR_PROFILES[profile.level].description}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-600 mb-2">
              Correction Style
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-neutral-100 p-1 rounded-xl">
              {(
                [
                  ['teaching', 'Teaching'],
                  ['instant', 'Instant'],
                  ['end-only', 'After Chat'],
                  ['off', 'Off'],
                ] as Array<[CorrectionMode, string]>
              ).map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => onUpdateProfile({ ...profile, correctionMode: val })}
                  className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    profile.correctionMode === val
                      ? 'bg-white text-neutral-900 shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-neutral-600">{langMeta.name} Voice Speed</span>
              <span className="font-mono tabular-nums text-neutral-900">
                {profile.speechRate.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.25}
              step={0.05}
              value={profile.speechRate}
              onChange={(e) =>
                onUpdateProfile({ ...profile, speechRate: Number(e.target.value) })
              }
              className="w-full accent-[#4F46E5]"
            />
          </div>

          {/* Voice Picker */}
          <div className="space-y-1.5">
            <label htmlFor="target-voice-select" className="block text-xs font-medium text-neutral-600">
              {langMeta.name} AI Voice (Best natural voice auto-selected)
            </label>
            <div className="flex gap-2">
              <select
                id="target-voice-select"
                value={profile.preferredVoiceName || ''}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    preferredVoiceName: e.target.value || undefined,
                  })
                }
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-neutral-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              >
                <option value="">Auto (Best Natural {langMeta.name} Voice)</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  speakText(langMeta.sampleVoiceLine, {
                    lang: langMeta.speechLocale,
                    rate: profile.speechRate,
                    preferredVoiceName: profile.preferredVoiceName,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-xs font-semibold text-neutral-700 whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Test
              </button>
            </div>
            {voices.length === 0 && (
              <p className="text-[11px] text-neutral-500">
                Tip: Microsoft Edge and Chrome include natural neural voices for {langMeta.name} ({langMeta.speechLocale}).
              </p>
            )}
          </div>

          <div className="space-y-3 pt-1">
            <ToggleRow
              label={`Show English under ${langMeta.name} text`}
              description={`Keep hidden by default—hover any ${langMeta.name} word to instantly reveal its definition`}
              checked={profile.showTranslationsUnderHindi}
              onChange={(v) =>
                onUpdateProfile({ ...profile, showTranslationsUnderHindi: v })
              }
            />
            <ToggleRow
              label={`Auto-play tutor ${langMeta.name} replies`}
              description="Automatically speak every tutor response aloud—no need to click Listen"
              checked={profile.autoPlayAudio}
              onChange={(v) => onUpdateProfile({ ...profile, autoPlayAudio: v })}
            />
            <ToggleRow
              label="Auto-reopen mic after tutor speaks"
              description="Reopen the mic after replies so you can speak right away (never sends until you click Send)"
              checked={profile.handsFreeMode === true}
              onChange={(v) => onUpdateProfile({ ...profile, handsFreeMode: v })}
            />
            <ToggleRow
              label={`Level clarity boost (${profile.level})`}
              description="Keep replies conversational and matched to your chosen difficulty level"
              checked={profile.b1PromptBoost}
              onChange={(v) => onUpdateProfile({ ...profile, b1PromptBoost: v })}
            />
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-neutral-100 bg-neutral-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-neutral-800">{label}</div>
        <div className="text-xs text-neutral-500">{description}</div>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
          checked ? 'bg-[#4F46E5]' : 'bg-neutral-300'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
