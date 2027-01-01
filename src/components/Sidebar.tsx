import { useState } from 'react';
import {
  MessageSquare,
  History,
  BarChart3,
  BookOpen,
  Headphones,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Settings,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  X,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CefrLevel, LanguageId, LearnerProfile, NavSection } from '../types';
import { CEFR_ORDER, getLanguageMeta, LANGUAGE_LIST } from '../data/languages';
import { LanguageFlag } from './Icons';

export type CloudSyncStatus =
  | 'signed-out'
  | 'loading'
  | 'saving'
  | 'saved'
  | 'verify-email'
  | 'error';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  profile: LearnerProfile;
  dueVocabCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  authUser: User | null;
  syncStatus: CloudSyncStatus;
  syncError?: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSelectLanguage?: (lang: LanguageId) => void;
  onSelectLevel?: (level: CefrLevel) => void;
}

export function Sidebar({
  activeNav,
  onSelectNav,
  profile,
  dueVocabCount,
  mobileOpen,
  onCloseMobile,
  authUser,
  syncStatus,
  syncError,
  onSignIn,
  onSignOut,
  onSelectLanguage,
  onSelectLevel,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [vocabOpen, setVocabOpen] = useState(true);
  const [listenOpen, setListenOpen] = useState(true);

  const activeLanguage: LanguageId = profile.activeLanguage || 'hindi';
  const langMeta = getLanguageMeta(activeLanguage);

  const handleNav = (nav: NavSection) => {
    onSelectNav(nav);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200 border-r border-slate-800/80 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-4">
        {!collapsed ? (
          <button
            onClick={() => handleNav('speak')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-xl px-1"
          >
            <span className="w-8 h-8 rounded-xl bg-[#4F46E5] text-white font-extrabold text-[16px] flex items-center justify-center shadow-[0_4px_14px_rgba(79,70,229,0.45)] shrink-0">
              U
            </span>
            <span className="text-[20px] font-extrabold tracking-tight leading-none">
              <span className="text-white">Uni</span>
              <span className="text-indigo-400">Speak</span>
            </span>
          </button>
        ) : (
          <button
            onClick={() => handleNav('speak')}
            className="mx-auto w-9 h-9 rounded-xl bg-[#4F46E5] text-white font-extrabold text-[16px] flex items-center justify-center shadow-[0_4px_14px_rgba(79,70,229,0.45)]"
            aria-label="UniSpeak home"
          >
            U
          </button>
        )}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />}
        </button>
        <button
          onClick={onCloseMobile}
          className="lg:hidden flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Interactive Language + A1–B2 Level Switcher */}
      <div className="px-3 pb-4 relative">
        <button
          onClick={() => {
            if (collapsed) {
              handleNav('settings');
            } else {
              setLangMenuOpen((v) => !v);
            }
          }}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
          } py-2 rounded-xl border border-slate-700/80 bg-slate-800/60 hover:bg-slate-800 transition-colors text-left`}
          title="Switch language or A1–B2 difficulty"
        >
          <LanguageFlag language={activeLanguage} className="w-5 h-3.5 shrink-0" />
          {!collapsed && (
            <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-white truncate">
                {langMeta.name} Track
              </span>
              <span className="flex items-center gap-1 shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                  {profile.level}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    langMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </div>
          )}
        </button>

        {!collapsed && langMenuOpen && (
          <div className="mt-1.5 rounded-xl border border-slate-700/90 bg-slate-900 shadow-xl p-2 space-y-2 z-20">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1.5">
              Language
            </div>
            <div className="grid grid-cols-2 gap-1">
              {LANGUAGE_LIST.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => {
                    onSelectLanguage?.(lang.id);
                    setLangMenuOpen(false);
                  }}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11.5px] font-medium transition-colors text-left ${
                    activeLanguage === lang.id
                      ? 'bg-indigo-500/25 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <LanguageFlag language={lang.id} className="w-4 h-2.5 shrink-0" />
                  <span className="truncate">{lang.name}</span>
                </button>
              ))}
            </div>
            <div className="border-t border-slate-800 pt-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1.5 mb-1">
                Difficulty (A1–B2)
              </div>
              <div className="grid grid-cols-4 gap-1">
                {CEFR_ORDER.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      onSelectLevel?.(lvl);
                      setLangMenuOpen(false);
                    }}
                    className={`py-1 rounded-md text-[11px] font-bold transition-colors ${
                      profile.level === lvl
                        ? 'bg-[#4F46E5] text-white'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-5">
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Practice
            </div>
          )}
          <NavButton
            active={activeNav === 'speak'}
            collapsed={collapsed}
            icon={<MessageSquare className="w-[17px] h-[17px]" />}
            label="Guided Path"
            onClick={() => handleNav('speak')}
          />
          <NavButton
            active={activeNav === 'progress'}
            collapsed={collapsed}
            icon={<BarChart3 className="w-[17px] h-[17px]" />}
            label="Progress"
            onClick={() => handleNav('progress')}
          />
          <NavButton
            active={activeNav === 'history'}
            collapsed={collapsed}
            icon={<History className="w-[17px] h-[17px]" />}
            label="Sessions"
            onClick={() => handleNav('history')}
          />
        </div>

        <div className="space-y-1">
          {!collapsed && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Library
            </div>
          )}
          {/* Vocabulary expandable */}
          <div>
            <button
              onClick={() => {
                if (collapsed) {
                  handleNav('vocab-words');
                } else {
                  setVocabOpen((o) => !o);
                }
              }}
              className={`relative w-full flex items-center ${
                collapsed ? 'justify-center px-2' : 'justify-between px-3'
              } py-2.5 rounded-xl text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                activeNav.startsWith('vocab-')
                  ? 'bg-indigo-500/15 text-white'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              {activeNav.startsWith('vocab-') && (
                <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-indigo-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-3">
                <BookOpen
                  className={`w-[17px] h-[17px] shrink-0 ${
                    activeNav.startsWith('vocab-') ? 'text-indigo-400' : 'text-slate-400'
                  }`}
                />
                {!collapsed && <span>Word Bank</span>}
              </span>
              {!collapsed &&
                (vocabOpen ? (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                ))}
            </button>
            {!collapsed && vocabOpen && (
              <div className="mt-1 ml-6 pl-3 border-l border-slate-700/70 space-y-0.5">
                <SubNavButton
                  active={activeNav === 'vocab-words'}
                  label="Saved Words"
                  onClick={() => handleNav('vocab-words')}
                />
                <SubNavButton
                  active={activeNav === 'vocab-flashcards'}
                  label={dueVocabCount > 0 ? `Flashcards (${dueVocabCount})` : 'Flashcards'}
                  onClick={() => handleNav('vocab-flashcards')}
                />
                <SubNavButton
                  active={activeNav === 'vocab-stories'}
                  label="Custom Stories"
                  onClick={() => handleNav('vocab-stories')}
                />
              </div>
            )}
          </div>

          {/* Listen & watch expandable */}
          <div>
            <button
              onClick={() => {
                if (collapsed) {
                  handleNav('listen-audio');
                } else {
                  setListenOpen((o) => !o);
                }
              }}
              className={`relative w-full flex items-center ${
                collapsed ? 'justify-center px-2' : 'justify-between px-3'
              } py-2.5 rounded-xl text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                activeNav.startsWith('listen-')
                  ? 'bg-indigo-500/15 text-white'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              {activeNav.startsWith('listen-') && (
                <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-indigo-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-3">
                <Headphones
                  className={`w-[17px] h-[17px] shrink-0 ${
                    activeNav.startsWith('listen-') ? 'text-indigo-400' : 'text-slate-400'
                  }`}
                />
                {!collapsed && <span>Immersion</span>}
              </span>
              {!collapsed &&
                (listenOpen ? (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                ))}
            </button>
            {!collapsed && listenOpen && (
              <div className="mt-1 ml-6 pl-3 border-l border-slate-700/70 space-y-0.5">
                <SubNavButton
                  active={activeNav === 'listen-audio'}
                  label="Audio Dialogues"
                  onClick={() => handleNav('listen-audio')}
                />
                <SubNavButton
                  active={activeNav === 'listen-transcripts'}
                  label="Reading Practice"
                  onClick={() => handleNav('listen-transcripts')}
                />
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Bottom section */}
      <div className="px-3 pb-4 pt-3 border-t border-slate-800 space-y-1">

        <NavButton
          active={activeNav === 'help'}
          collapsed={collapsed}
          icon={<HelpCircle className="w-[17px] h-[17px]" />}
          label="Help & Guide"
          onClick={() => handleNav('help')}
        />
        <NavButton
          active={activeNav === 'settings'}
          collapsed={collapsed}
          icon={<Settings className="w-[17px] h-[17px]" />}
          label="Settings"
          onClick={() => handleNav('settings')}
        />

        {/* Cloud Sync / Google Sign-In Row */}
        {authUser ? (
          <div className="pt-2 mt-1 border-t border-slate-800 space-y-1.5">
            <div
              className={`flex items-center ${
                collapsed ? 'justify-center px-1' : 'gap-2 px-2.5'
              } py-1.5 rounded-lg text-[11px] font-medium ${
                syncStatus === 'error'
                  ? 'bg-rose-500/15 text-rose-300'
                  : syncStatus === 'verify-email'
                    ? 'bg-amber-500/15 text-amber-300'
                    : syncStatus === 'saving' || syncStatus === 'loading'
                      ? 'bg-indigo-500/15 text-indigo-300'
                      : 'bg-emerald-500/15 text-emerald-300'
              }`}
              title={
                syncStatus === 'error'
                  ? syncError || 'Cloud sync failed'
                  : syncStatus === 'verify-email'
                    ? 'Verify your email address to enable cloud sync across devices. Your progress is saved locally in this browser.'
                    : syncStatus === 'saving'
                      ? 'Saving progress to cloud…'
                      : syncStatus === 'loading'
                        ? 'Loading saved progress…'
                        : 'All progress saved to cloud'
              }
            >
              {syncStatus === 'saving' || syncStatus === 'loading' ? (
                <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
              ) : syncStatus === 'error' || syncStatus === 'verify-email' ? (
                <CloudOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Cloud className="w-3.5 h-3.5 shrink-0" />
              )}
              {!collapsed && (
                <span className="truncate">
                  {syncStatus === 'saving'
                    ? 'Saving to cloud…'
                    : syncStatus === 'loading'
                      ? 'Syncing progress…'
                      : syncStatus === 'verify-email'
                        ? 'Verify email for sync'
                        : syncStatus === 'error'
                          ? 'Sync error'
                          : 'Saved to cloud'}
                </span>
              )}
            </div>

            {(() => {
              const trimmedProfileName = profile.name.trim();
              const sidebarDisplayName = trimmedProfileName || authUser.displayName || 'Learner';
              const hasCustomName = Boolean(
                trimmedProfileName &&
                  authUser.displayName &&
                  trimmedProfileName.toLowerCase() !== authUser.displayName.trim().toLowerCase()
              );
              const computedInitials =
                profile.initials.trim() ||
                sidebarDisplayName
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0].toUpperCase())
                  .join('') ||
                'U';
              return (
                <div
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-1' : 'gap-2.5 px-2.5'
                  } py-1`}
                >
                  <button
                    onClick={() => handleNav('settings')}
                    className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-85 transition-opacity text-left"
                    title={sidebarDisplayName}
                  >
                    {authUser.photoURL && !hasCustomName ? (
                      <img
                        src={authUser.photoURL}
                        alt={sidebarDisplayName}
                        className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-600"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-slate-700 text-slate-100 text-[11px] font-semibold flex items-center justify-center shrink-0">
                        {computedInitials}
                      </div>
                    )}
                    {!collapsed && (
                      <span className="text-[12px] font-medium text-slate-200 truncate flex-1">
                        {sidebarDisplayName}
                      </span>
                    )}
                  </button>
                  {!collapsed && (
                    <button
                      onClick={onSignOut}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
                      title="Sign out"
                      aria-label="Sign out"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="pt-2 mt-1 border-t border-slate-800 space-y-1.5">
            <button
              onClick={onSignIn}
              className={`w-full flex items-center ${
                collapsed ? 'justify-center px-2' : 'justify-center gap-2 px-3'
              } py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[12px] font-semibold transition-colors shadow-xs`}
              title="Sign up or log in to save all progress permanently"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>Sign Up / Log In</span>}
            </button>
            <button
              onClick={() => handleNav('settings')}
              className={`w-full flex items-center ${
                collapsed ? 'justify-center px-1' : 'gap-2.5 px-2.5'
              } py-1 hover:opacity-85 transition-opacity text-left`}
            >
              <div className="w-7 h-7 rounded-full bg-slate-700 text-slate-100 text-[11px] font-semibold flex items-center justify-center shrink-0">
                {profile.initials || 'G'}
              </div>
              {!collapsed && (
                <span className="text-[12px] font-medium text-slate-300 truncate flex-1">
                  {profile.name || 'Guest'}
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[244px]'
        }`}
      >
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

function NavButton({
  active,
  collapsed,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  collapsed: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative w-full flex items-center ${
        collapsed ? 'justify-center px-2' : 'gap-3 px-3'
      } py-2.5 rounded-xl text-[13.5px] font-medium transition-colors whitespace-nowrap ${
        active
          ? 'bg-indigo-500/15 text-white'
          : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
      }`}
      title={collapsed ? label : undefined}
    >
      {active && (
        <span
          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-indigo-400"
          aria-hidden="true"
        />
      )}
      <span className={active ? 'text-indigo-400' : 'text-slate-400'}>{icon}</span>
      {!collapsed && <span>{label}</span>}
    </button>
  );
}

function SubNavButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-1.5 rounded-lg text-[12.5px] transition-colors whitespace-nowrap ${
        active
          ? 'text-indigo-300 font-semibold bg-indigo-500/15'
          : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
      }`}
    >
      {label}
    </button>
  );
}
