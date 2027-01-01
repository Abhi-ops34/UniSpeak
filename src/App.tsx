import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Menu, MessageSquare, BookOpen, Headphones, History, BarChart3 } from 'lucide-react';
import {
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import type {
  CefrLevel,
  ChatSession,
  LanguageId,
  LearnerProfile,
  NavSection,
  SavedStory,
  TopicItem,
  TunnelConfig,
  VocabItem,
} from './types';
import { getLanguageMeta, getShortLangPrefix } from './data/languages';
import {
  ALL_INITIAL_VOCAB,
  ALL_TUTORS,
  getTopicsForLanguage,
  getTutorsForLanguage,
} from './data/multilangCurriculum';
import { getStructuredQuestionsForTopic } from './data/structuredQuestions';
import { auth, googleProvider } from './firebase';
import {
  deleteAllUserCloudData,
  deleteSessionFromCloud,
  deleteVocabWordFromCloud,
  loadCloudData,
  migrateLocalDataToCloud,
  resetCloudSyncCache,
  saveCustomTopicToCloud,
  saveSessionToCloud,
  saveStoryToCloud,
  saveUserState,
  saveVocabWordToCloud,
} from './utils/cloudSync';
import { DEFAULT_LANGUAGE_LEVELS, DEFAULT_PROFILE, DEFAULT_TUNNEL, storage } from './utils/storage';
import { unlockSpeechSynthesis } from './utils/speech';
import { Sidebar, type CloudSyncStatus } from './components/Sidebar';
import { SpeakHub } from './components/SpeakHub';
import { ActiveConversation } from './components/ActiveConversation';
import { VocabularySection } from './components/VocabularySection';
import { ListenWatchSection } from './components/ListenWatchSection';
import { HistorySection, ProgressSection } from './components/ProgressHistorySection';
import { HelpSection, SettingsSection } from './components/SettingsAndHelp';
import { ChatSettingsModal } from './components/ChatSettingsModal';
import { WordLookupModal } from './components/WordLookupModal';
import { AuthOnboarding, type SetupSelection } from './components/AuthOnboarding';

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('speak');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatSettingsOpen, setChatSettingsOpen] = useState(false);

  const [profile, setProfile] = useState<LearnerProfile>(() => storage.loadProfile());
  const [tunnel, setTunnel] = useState<TunnelConfig>(() => storage.loadTunnel());
  const [vocab, setVocab] = useState<VocabItem[]>(() => storage.loadVocab());
  const [sessions, setSessions] = useState<ChatSession[]>(() => storage.loadSessions());
  const [customTopics, setCustomTopics] = useState<TopicItem[]>(() => storage.loadCustomTopics());
  const [completedTopicIds, setCompletedTopicIds] = useState<string[]>(() =>
    storage.loadCompletedTopicIds()
  );
  const [stories, setStories] = useState<SavedStory[]>(() => storage.loadStories());
  const [selectedTutorId, setSelectedTutorId] = useState<string>(() => storage.loadTutorId());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // Firebase Auth & Cloud Sync state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('signed-out');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(false);
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    step: 'auth' | 'setup';
    tab: 'signup' | 'login';
  }>({ open: false, step: 'auth', tab: 'signup' });
  const cloudHydratedRef = useRef(false);
  const skipNextStateSaveRef = useRef(false);
  const skipLocalSyncRef = useRef(false);
  const dirtySessionIdsRef = useRef<Map<string, ChatSession>>(new Map());
  const sessionSaveTimerRef = useRef<number | null>(null);
  const stateSaveTimerRef = useRef<number | null>(null);
  const latestLocalRef = useRef({
    profile,
    tunnel,
    selectedTutorId,
    completedTopicIds,
    sessions,
    vocab,
    customTopics,
    stories,
  });

  latestLocalRef.current = {
    profile,
    tunnel,
    selectedTutorId,
    completedTopicIds,
    sessions,
    vocab,
    customTopics,
    stories,
  };

  // Word lookup modal state
  const [lookupState, setLookupState] = useState<{
    word: string | null;
    contextSentence: string;
    sourceLabel: string;
  }>({ word: null, contextSentence: '', sourceLabel: '' });

  // Persist updates to localStorage (instant warm cache)
  useEffect(() => {
    if (skipLocalSyncRef.current) {
      skipLocalSyncRef.current = false;
      return;
    }
    storage.saveProfile(profile);
    storage.saveTunnel(tunnel);
    storage.saveVocab(vocab);
    storage.saveSessions(sessions);
    storage.saveCustomTopics(customTopics);
    storage.saveCompletedTopicIds(completedTopicIds);
    storage.saveStories(stories);
    storage.saveTutorId(selectedTutorId);
  }, [profile, tunnel, vocab, sessions, customTopics, completedTopicIds, stories, selectedTutorId]);

  const runCloudWrite = useCallback(async (task: () => Promise<void>) => {
    setSyncStatus('saving');
    setSyncError(null);
    try {
      await task();
      setSyncStatus('saved');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save to cloud.';
      setSyncError(msg);
      setSyncStatus('error');
    }
  }, []);

  const flushDirtySessions = useCallback(
    (uid: string) => {
      if (sessionSaveTimerRef.current) {
        window.clearTimeout(sessionSaveTimerRef.current);
        sessionSaveTimerRef.current = null;
      }
      const pending = Array.from(dirtySessionIdsRef.current.values());
      if (pending.length === 0) return;
      dirtySessionIdsRef.current.clear();
      void runCloudWrite(async () => {
        for (const sess of pending) {
          await saveSessionToCloud(uid, sess);
        }
      });
    },
    [runCloudWrite]
  );

  const scheduleSessionSave = useCallback(
    (session: ChatSession) => {
      if (!authUser || !authUser.emailVerified || !cloudHydratedRef.current) return;
      dirtySessionIdsRef.current.set(session.id, session);
      if (sessionSaveTimerRef.current) {
        window.clearTimeout(sessionSaveTimerRef.current);
      }
      const uid = authUser.uid;
      sessionSaveTimerRef.current = window.setTimeout(() => {
        flushDirtySessions(uid);
      }, 1000);
    },
    [authUser, flushDirtySessions]
  );

  const resetToAnonymousState = useCallback(
    (options?: { keepOnboardingDismissed?: boolean }) => {
      const keepOnboarding = Boolean(options?.keepOnboardingDismissed);
      cloudHydratedRef.current = false;
      skipNextStateSaveRef.current = false;
      skipLocalSyncRef.current = true;
      dirtySessionIdsRef.current.clear();

      if (stateSaveTimerRef.current) {
        window.clearTimeout(stateSaveTimerRef.current);
        stateSaveTimerRef.current = null;
      }
      if (sessionSaveTimerRef.current) {
        window.clearTimeout(sessionSaveTimerRef.current);
        sessionSaveTimerRef.current = null;
      }

      storage.clearAllData();
      if (keepOnboarding) {
        storage.markOnboardingDone();
      }
      storage.setStorageOwner('guest');
      resetCloudSyncCache();

      const blankProfile: LearnerProfile = {
        ...DEFAULT_PROFILE,
        name: '',
        initials: '',
        onboardingCompleted: false,
      };
      latestLocalRef.current = {
        profile: blankProfile,
        tunnel: DEFAULT_TUNNEL,
        selectedTutorId: 'ananya',
        completedTopicIds: [],
        sessions: [],
        vocab: ALL_INITIAL_VOCAB,
        customTopics: [],
        stories: [],
      };

      setProfile(blankProfile);
      setTunnel(DEFAULT_TUNNEL);
      setVocab(ALL_INITIAL_VOCAB);
      setSessions([]);
      setCustomTopics([]);
      setCompletedTopicIds([]);
      setStories([]);
      setSelectedTutorId('ananya');
      setActiveSessionId(null);
      setActiveNav('speak');
      setSyncStatus('signed-out');
      setSyncError(null);
      setOnboardingDismissed(keepOnboarding);
    },
    []
  );

  // Subscribe to Firebase Auth state and hydrate or migrate cloud data
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        const owner = storage.getStorageOwner();
        if (owner !== 'guest') {
          resetToAnonymousState({ keepOnboardingDismissed: false });
          return;
        }
        cloudHydratedRef.current = false;
        dirtySessionIdsRef.current.clear();
        if (stateSaveTimerRef.current) {
          window.clearTimeout(stateSaveTimerRef.current);
          stateSaveTimerRef.current = null;
        }
        if (sessionSaveTimerRef.current) {
          window.clearTimeout(sessionSaveTimerRef.current);
          sessionSaveTimerRef.current = null;
        }
        resetCloudSyncCache();
        setSyncStatus('signed-out');
        setSyncError(null);
        return;
      }

      const prevOwner = storage.getStorageOwner();
      if (prevOwner && prevOwner !== 'guest' && prevOwner !== user.uid) {
        resetToAnonymousState({ keepOnboardingDismissed: false });
      }
      storage.setStorageOwner(user.uid);

      if (!user.emailVerified) {
        cloudHydratedRef.current = false;
        dirtySessionIdsRef.current.clear();
        setSyncStatus('verify-email');
        setSyncError(null);
        return;
      }

      cloudHydratedRef.current = false;
      setSyncStatus('loading');
      setSyncError(null);
      try {
        const cloud = await loadCloudData(user.uid);
        if (!active) return;
        if (cloud.exists && cloud.state) {
          skipNextStateSaveRef.current = true;
          const mergedProfile: LearnerProfile = {
            ...DEFAULT_PROFILE,
            ...cloud.state.profile,
            activeLanguage: cloud.state.profile.activeLanguage || 'hindi',
            languageLevels: {
              ...DEFAULT_LANGUAGE_LEVELS,
              ...(cloud.state.profile.languageLevels || {}),
            },
            languageTutors: {
              ...DEFAULT_PROFILE.languageTutors,
              ...(cloud.state.profile.languageTutors || {}),
            },
          };
          const mergedTunnel: TunnelConfig = {
            ...DEFAULT_TUNNEL,
            ...cloud.state.tunnel,
          };
          setProfile(mergedProfile);
          setTunnel(mergedTunnel);
          setSelectedTutorId(cloud.state.selectedTutorId || 'ananya');
          setCompletedTopicIds(cloud.state.completedTopicIds);
          setSessions(cloud.sessions);
          setVocab(cloud.vocab);
          setCustomTopics(cloud.customTopics);
          setStories(cloud.stories);
          if (mergedProfile.onboardingCompleted) {
            storage.markOnboardingDone();
            setOnboardingDismissed(true);
          }
        } else {
          // First sign-in: upload existing browser progress so nothing is lost
          await migrateLocalDataToCloud(user.uid, latestLocalRef.current);
        }
        if (!active) return;
        cloudHydratedRef.current = true;
        setSyncStatus('saved');
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Unable to load cloud progress.';
        setSyncError(msg);
        setSyncStatus('error');
      }
    });

    return () => {
      active = false;
      unsubscribe();
      if (stateSaveTimerRef.current) window.clearTimeout(stateSaveTimerRef.current);
      if (sessionSaveTimerRef.current) window.clearTimeout(sessionSaveTimerRef.current);
    };
  }, [resetToAnonymousState]);

  // Debounced sync of learner state (profile, tunnel, selectedTutorId, completedTopicIds)
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified || !cloudHydratedRef.current) return;
    if (skipNextStateSaveRef.current) {
      skipNextStateSaveRef.current = false;
      return;
    }
    if (stateSaveTimerRef.current) {
      window.clearTimeout(stateSaveTimerRef.current);
    }
    const uid = authUser.uid;
    stateSaveTimerRef.current = window.setTimeout(() => {
      stateSaveTimerRef.current = null;
      void runCloudWrite(() =>
        saveUserState(uid, profile, tunnel, selectedTutorId, completedTopicIds)
      );
    }, 1000);
    return () => {
      if (stateSaveTimerRef.current) {
        window.clearTimeout(stateSaveTimerRef.current);
        stateSaveTimerRef.current = null;
      }
    };
  }, [authReady, authUser, profile, tunnel, selectedTutorId, completedTopicIds, runCloudWrite]);

  const handleSignIn = useCallback(() => {
    setAuthModal({ open: true, step: 'auth', tab: 'signup' });
  }, []);

  const handleOpenSetupModal = useCallback(() => {
    setAuthModal({ open: true, step: 'setup', tab: 'signup' });
  }, []);

  const handleSignOut = useCallback(async () => {
    if (authUser && authUser.emailVerified) {
      flushDirtySessions(authUser.uid);
    }
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Sign-out failed:', err);
    } finally {
      setAuthUser(null);
      resetToAnonymousState({ keepOnboardingDismissed: false });
    }
  }, [authUser, flushDirtySessions, resetToAnonymousState]);

  const handleDeleteAccountAndData = useCallback(
    async (passwordForReauth?: string) => {
      if (stateSaveTimerRef.current) {
        window.clearTimeout(stateSaveTimerRef.current);
        stateSaveTimerRef.current = null;
      }
      if (sessionSaveTimerRef.current) {
        window.clearTimeout(sessionSaveTimerRef.current);
        sessionSaveTimerRef.current = null;
      }
      dirtySessionIdsRef.current.clear();

      const currentUser = auth.currentUser;
      const wasHydrated = cloudHydratedRef.current;

      if (currentUser) {
        const usesPassword = currentUser.providerData.some((p) => p.providerId === 'password');
        const usesGoogle = currentUser.providerData.some((p) => p.providerId === 'google.com');
        const lastSignInMs = currentUser.metadata?.lastSignInTime
          ? Date.parse(currentUser.metadata.lastSignInTime)
          : 0;
        const staleSession = !lastSignInMs || Date.now() - lastSignInMs > 4 * 60 * 1000;

        try {
          // Re-authenticate BEFORE deleting Firestore docs so canceled/wrong credentials never leave half-deleted data
          if (usesPassword && passwordForReauth && currentUser.email) {
            const cred = EmailAuthProvider.credential(currentUser.email, passwordForReauth);
            await reauthenticateWithCredential(currentUser, cred);
          } else if (usesGoogle && staleSession) {
            await reauthenticateWithPopup(currentUser, googleProvider);
          }
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code: unknown }).code)
              : '';
          if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
            throw new Error('Incorrect password. Account deletion cancelled.');
          }
          if (code === 'auth/popup-closed-by-user') {
            throw new Error('Google verification window was closed. Account deletion cancelled.');
          }
          throw err instanceof Error
            ? err
            : new Error('Unable to verify your identity before deleting the account.');
        }

        cloudHydratedRef.current = false;
        skipNextStateSaveRef.current = true;

        try {
          if (currentUser.emailVerified) {
            await deleteAllUserCloudData(currentUser.uid);
          }
          try {
            await deleteUser(currentUser);
          } catch (err) {
            const code =
              typeof err === 'object' && err !== null && 'code' in err
                ? String((err as { code: unknown }).code)
                : '';
            if (code === 'auth/requires-recent-login' && usesGoogle) {
              await reauthenticateWithPopup(currentUser, googleProvider);
              await deleteUser(currentUser);
            } else {
              throw err;
            }
          }
        } catch (err) {
          cloudHydratedRef.current = wasHydrated;
          skipNextStateSaveRef.current = false;
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code: unknown }).code)
              : '';
          if (code === 'auth/requires-recent-login') {
            throw new Error('For security, please log out and log back in, then try deleting your account.');
          }
          throw err instanceof Error
            ? err
            : new Error('Could not finish deleting your account. Please try again.');
        }
      }

      // Wipe all local storage and reset app state to a clean slate
      setAuthUser(null);
      resetToAnonymousState({ keepOnboardingDismissed: false });
    },
    [resetToAnonymousState]
  );

  const handleCompleteSetup = useCallback(
    (selection: SetupSelection) => {
      const cleanName = selection.name.trim();
      const initials = cleanName
        ? cleanName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0].toUpperCase())
            .join('')
        : '';

      storage.setStorageOwner(authUser ? authUser.uid : 'guest');

      setProfile((prev) => ({
        ...prev,
        name: cleanName,
        initials,
        activeLanguage: selection.language,
        level: selection.level,
        goal: selection.goal,
        frequency: selection.frequency,
        sessionLength: selection.sessionLength,
        preferredVoiceName: undefined,
        onboardingCompleted: true,
        languageLevels: {
          ...DEFAULT_LANGUAGE_LEVELS,
          ...(prev.languageLevels || {}),
          [selection.language]: selection.level,
        },
        languageTutors: {
          ...(prev.languageTutors || {}),
          [selection.language]: selection.tutorId,
        },
      }));
      setSelectedTutorId(selection.tutorId);
      storage.markOnboardingDone();
      setOnboardingDismissed(true);
      setAuthModal((prev) => ({ ...prev, open: false }));
      setActiveNav('speak');

      if (selection.startFirstLesson) {
        const langTopics = getTopicsForLanguage(selection.language)
          .filter((t) => typeof t.pathOrder === 'number')
          .sort((a, b) => (a.pathOrder ?? 0) - (b.pathOrder ?? 0));
        const starterTopic =
          langTopics.find((t) => t.level === selection.level) || langTopics[0];
        if (starterTopic) {
          unlockSpeechSynthesis();
          const prefix = getShortLangPrefix(selection.language);
          const structured =
            selection.language === 'hindi'
              ? getStructuredQuestionsForTopic(starterTopic.id)
              : null;
          const firstQuestion = structured?.[0];
          const now = Date.now();
          const newSession: ChatSession = {
            id: `sess_${prefix}_${now}`,
            topicId: starterTopic.id,
            topicTitle: starterTopic.title,
            topicCategory: starterTopic.category,
            tutorId: selection.tutorId,
            language: selection.language,
            mode: 'chat',
            startedAt: new Date(now).toISOString(),
            updatedAt: new Date(now).toISOString(),
            durationSeconds: 0,
            wordsPracticed: 0,
            messages: [
              {
                id: firstQuestion ? `sq_0_${now}` : `init_${now}`,
                role: 'assistant',
                content: firstQuestion ? firstQuestion.hindi : starterTopic.openingMessageHindi,
                translation: firstQuestion
                  ? firstQuestion.english
                  : starterTopic.openingMessageEnglish,
                timestamp: new Date(now).toISOString(),
              },
            ],
          };
          setSessions((prev) => [newSession, ...prev]);
          setActiveSessionId(newSession.id);
          if (authUser && authUser.emailVerified && cloudHydratedRef.current) {
            void runCloudWrite(() => saveSessionToCloud(authUser.uid, newSession));
          }
          return;
        }
      }

      setActiveSessionId(null);
    },
    [authUser, runCloudWrite]
  );

  const activeLanguage: LanguageId = profile.activeLanguage || 'hindi';
  const langMeta = useMemo(() => getLanguageMeta(activeLanguage), [activeLanguage]);

  const handleSelectLanguage = useCallback((lang: LanguageId) => {
    const nextLevel = profile.languageLevels?.[lang] || (lang === 'hindi' ? 'B1' : 'A1');
    const langTutors = getTutorsForLanguage(lang);
    const savedTutorId = profile.languageTutors?.[lang];
    const nextTutor =
      langTutors.find((t) => t.id === savedTutorId) || langTutors[0];

    setProfile((prev) => ({
      ...prev,
      activeLanguage: lang,
      level: prev.languageLevels?.[lang] || (lang === 'hindi' ? 'B1' : 'A1'),
      preferredVoiceName: undefined,
      languageLevels: {
        ...DEFAULT_LANGUAGE_LEVELS,
        ...(prev.languageLevels || {}),
        [prev.activeLanguage || 'hindi']: prev.level,
        [lang]: prev.languageLevels?.[lang] || (lang === 'hindi' ? 'B1' : 'A1'),
      },
      languageTutors: {
        ...(prev.languageTutors || {}),
        [lang]: nextTutor?.id || prev.languageTutors?.[lang] || '',
      },
    }));
    if (nextTutor) setSelectedTutorId(nextTutor.id);
    setActiveSessionId(null);
    // Keep nextLevel referenced cleanly
    void nextLevel;
  }, [profile.languageLevels, profile.languageTutors]);

  const handleSelectLevel = useCallback((lvl: CefrLevel) => {
    setProfile((prev) => {
      const lang = prev.activeLanguage || 'hindi';
      return {
        ...prev,
        level: lvl,
        languageLevels: {
          ...DEFAULT_LANGUAGE_LEVELS,
          ...(prev.languageLevels || {}),
          [lang]: lvl,
        },
      };
    });
  }, []);

  const handleSelectTutorForLang = useCallback((tutorId: string) => {
    setSelectedTutorId(tutorId);
    setProfile((prev) => {
      const lang = prev.activeLanguage || 'hindi';
      return {
        ...prev,
        languageTutors: {
          ...(prev.languageTutors || {}),
          [lang]: tutorId,
        },
      };
    });
  }, []);

  const tutorsForLang = useMemo(() => getTutorsForLanguage(activeLanguage), [activeLanguage]);
  const allTopics = useMemo(
    () => storage.getAllTopics(customTopics, activeLanguage),
    [customTopics, activeLanguage]
  );
  const vocabForLang = useMemo(
    () => vocab.filter((v) => (v.language || 'hindi') === activeLanguage),
    [vocab, activeLanguage]
  );
  const sessionsForLang = useMemo(
    () => sessions.filter((s) => (s.language || 'hindi') === activeLanguage),
    [sessions, activeLanguage]
  );
  const storiesForLang = useMemo(
    () => stories.filter((s) => (s.language || 'hindi') === activeLanguage),
    [stories, activeLanguage]
  );

  const selectedTutor = useMemo(
    () => tutorsForLang.find((t) => t.id === selectedTutorId) || tutorsForLang[0] || ALL_TUTORS[0],
    [tutorsForLang, selectedTutorId]
  );

  const dueVocabCount = useMemo(
    () => vocabForLang.filter((v) => new Date(v.nextReview).getTime() <= Date.now()).length,
    [vocabForLang]
  );

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || null,
    [sessions, activeSessionId]
  );

  const handleStartTopic = (topic: TopicItem, mode: 'chat' | 'call' | 'teaching') => {
    unlockSpeechSynthesis();
    const lang = topic.language || activeLanguage;
    const prefix = getShortLangPrefix(lang);
    const structured = lang === 'hindi' ? getStructuredQuestionsForTopic(topic.id) : null;
    const firstQuestion = structured?.[0];
    const now = Date.now();
    const newSession: ChatSession = {
      id: `sess_${prefix}_${now}`,
      topicId: topic.id,
      topicTitle: topic.title,
      topicCategory: topic.category,
      tutorId: selectedTutor.id,
      language: lang,
      mode,
      startedAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
      durationSeconds: 0,
      wordsPracticed: 0,
      messages: [
        {
          id: firstQuestion ? `sq_0_${now}` : `init_${now}`,
          role: 'assistant',
          content: firstQuestion ? firstQuestion.hindi : topic.openingMessageHindi,
          translation: firstQuestion ? firstQuestion.english : topic.openingMessageEnglish,
          timestamp: new Date(now).toISOString(),
        },
      ],
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setActiveNav('speak');
    if (authUser && authUser.emailVerified && cloudHydratedRef.current) {
      void runCloudWrite(() => saveSessionToCloud(authUser.uid, newSession));
    }
  };

  const handleUpdateSession = (updated: ChatSession) => {
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    scheduleSessionSave(updated);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSessionId === id) setActiveSessionId(null);
    dirtySessionIdsRef.current.delete(id);
    if (authUser && authUser.emailVerified && cloudHydratedRef.current) {
      void runCloudWrite(() => deleteSessionFromCloud(authUser.uid, id));
    }
  };

  const handleMarkTopicCompleted = (topicId: string) => {
    setCompletedTopicIds((prev) => (prev.includes(topicId) ? prev : [...prev, topicId]));
  };

  const handleToggleTopicCompleted = (topicId: string) => {
    setCompletedTopicIds((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    );
  };

  const handleCreateCustomTopic = (topicData: Omit<TopicItem, 'id'>) => {
    const lang = topicData.language || activeLanguage;
    const prefix = getShortLangPrefix(lang);
    const created: TopicItem = {
      ...topicData,
      language: lang,
      id: `custom_${prefix}_${Date.now()}`,
    };
    setCustomTopics((prev) => [created, ...prev]);
    if (authUser && authUser.emailVerified && cloudHydratedRef.current) {
      void runCloudWrite(() => saveCustomTopicToCloud(authUser.uid, created));
    }
  };

  const handleSaveWord = (
    item: Omit<VocabItem, 'id' | 'addedAt' | 'ease' | 'interval' | 'reps' | 'nextReview'>
  ) => {
    const lang = item.language || activeLanguage;
    const prefix = getShortLangPrefix(lang);
    if (vocab.some((v) => (v.language || 'hindi') === lang && v.hindi.trim().toLowerCase() === item.hindi.trim().toLowerCase())) {
      return;
    }
    const newWord: VocabItem = {
      ...item,
      language: lang,
      id: `w_${prefix}_${Date.now()}`,
      addedAt: new Date().toISOString(),
      ease: 2.5,
      interval: 1,
      reps: 0,
      nextReview: new Date().toISOString(),
    };
    setVocab((prev) =>
      prev.some((v) => (v.language || 'hindi') === lang && v.hindi.trim().toLowerCase() === item.hindi.trim().toLowerCase())
        ? prev
        : [newWord, ...prev]
    );
    if (authUser && authUser.emailVerified && cloudHydratedRef.current) {
      void runCloudWrite(() => saveVocabWordToCloud(authUser.uid, newWord));
    }
  };

  const handleDeleteWord = (id: string) => {
    setVocab((prev) => prev.filter((v) => v.id !== id));
    if (authUser && authUser.emailVerified && cloudHydratedRef.current) {
      void runCloudWrite(() => deleteVocabWordFromCloud(authUser.uid, id));
    }
  };

  const handleReviewCard = (id: string, quality: 'again' | 'hard' | 'good' | 'easy') => {
    const current = vocab.find((v) => v.id === id);
    if (!current) return;
    const updated = storage.reviewVocabCard(current, quality);
    setVocab((prev) => prev.map((item) => (item.id === id ? updated : item)));
    if (authUser && authUser.emailVerified && cloudHydratedRef.current) {
      void runCloudWrite(() => saveVocabWordToCloud(authUser.uid, updated));
    }
  };

  const handleLookupWord = (word: string, contextSentence: string, sourceLabel: string) => {
    setLookupState({ word, contextSentence, sourceLabel });
  };

  const activeTopic = activeSession
    ? allTopics.find((t) => t.id === activeSession.topicId) || allTopics[0]
    : null;
  const activeTutor = activeSession
    ? ALL_TUTORS.find((t) => t.id === activeSession.tutorId) || selectedTutor
    : selectedTutor;

  const awaitingInitialCloudSync = Boolean(
    authUser?.emailVerified && !cloudHydratedRef.current && syncStatus === 'loading'
  );

  const showInitialOnboarding =
    authReady &&
    !awaitingInitialCloudSync &&
    !onboardingDismissed &&
    (!authUser || !profile.onboardingCompleted);

  if (!authReady || awaitingInitialCloudSync) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-300">
          <div className="w-10 h-10 rounded-2xl bg-[#4F46E5] text-white font-extrabold text-lg flex items-center justify-center shadow-lg">
            U
          </div>
          <span className="text-sm font-medium tracking-tight text-slate-400">
            Loading UniSpeak…
          </span>
        </div>
      </div>
    );
  }

  if (showInitialOnboarding) {
    return (
      <AuthOnboarding
        mode="fullscreen"
        initialStep="auth"
        initialAuthTab="login"
        profile={profile}
        authUser={authUser}
        onCompleteSetup={handleCompleteSetup}
        onExistingUserSignedIn={() => {
          storage.markOnboardingDone();
          setOnboardingDismissed(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F7F8FC] text-neutral-900">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          if (nav !== 'speak') setActiveSessionId(null);
        }}
        profile={profile}
        dueVocabCount={dueVocabCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        authUser={authUser}
        syncStatus={syncStatus}
        syncError={syncError}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSelectLanguage={handleSelectLanguage}
        onSelectLevel={handleSelectLevel}
      />

      <main
        className={`flex-1 min-w-0 flex flex-col min-h-screen ${
          !activeSession ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0' : ''
        }`}
      >
        {/* Compact mobile & tablet top bar */}
        {!activeSession && (
          <div className="lg:hidden sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-800">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-200 hover:bg-slate-800 active:bg-slate-700"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveNav('speak')}
              className="flex items-center gap-2"
            >
              <span className="w-7 h-7 rounded-lg bg-[#4F46E5] text-white font-extrabold text-[14px] flex items-center justify-center">
                U
              </span>
              <span className="text-[19px] font-extrabold tracking-tight leading-none">
                <span className="text-white">Uni</span>
                <span className="text-indigo-400">Speak</span>
              </span>
            </button>
            <div className="w-10" aria-hidden="true" />
          </div>
        )}

        {/* Active Conversation or Selected Workspace Section */}
        {activeSession && activeTopic ? (
          <ActiveConversation
            session={activeSession}
            topic={activeTopic}
            tutor={activeTutor}
            profile={profile}
            tunnel={tunnel}
            vocab={vocabForLang}
            allTopics={allTopics}
            completedTopicIds={completedTopicIds}
            allSessionsForLang={sessionsForLang}
            isTopicCompleted={completedTopicIds.includes(activeTopic.id)}
            onUpdateProfile={setProfile}
            onSelectLevel={handleSelectLevel}
            onUpdateSession={handleUpdateSession}
            onMarkTopicCompleted={handleMarkTopicCompleted}
            onToggleTopicCompleted={handleToggleTopicCompleted}
            onBack={() => setActiveSessionId(null)}
            onOpenSettings={() => setChatSettingsOpen(true)}
            onLookupWord={handleLookupWord}
          />
        ) : activeNav === 'speak' ? (
          <SpeakHub
            tutors={tutorsForLang}
            selectedTutor={selectedTutor}
            onSelectTutor={handleSelectTutorForLang}
            topics={allTopics}
            completedTopicIds={completedTopicIds}
            sessions={sessionsForLang}
            activeLanguage={activeLanguage}
            activeLevel={profile.level}
            onSelectLanguage={handleSelectLanguage}
            onSelectLevel={handleSelectLevel}
            onStartTopic={handleStartTopic}
            onToggleTopicCompleted={handleToggleTopicCompleted}
            onCreateCustomTopic={handleCreateCustomTopic}
            onOpenChatSettings={() => setChatSettingsOpen(true)}
            onOpenSession={(s) => {
              unlockSpeechSynthesis();
              setActiveSessionId(s.id);
              setActiveNav('speak');
            }}
          />
        ) : activeNav.startsWith('vocab-') ? (
          <VocabularySection
            mode={
              activeNav === 'vocab-flashcards'
                ? 'flashcards'
                : activeNav === 'vocab-stories'
                  ? 'stories'
                  : 'words'
            }
            onChangeMode={(m) => setActiveNav(`vocab-${m}`)}
            vocab={vocabForLang}
            onAddWord={handleSaveWord}
            onDeleteWord={handleDeleteWord}
            onReviewCard={handleReviewCard}
            stories={storiesForLang}
            onAddStory={(st) => {
              setStories((prev) => [st, ...prev]);
              if (authUser && authUser.emailVerified && cloudHydratedRef.current) {
                void runCloudWrite(() => saveStoryToCloud(authUser.uid, st));
              }
            }}
            profile={profile}
            tunnel={tunnel}
            onLookupWord={handleLookupWord}
          />
        ) : activeNav.startsWith('listen-') ? (
          <ListenWatchSection
            mode={activeNav === 'listen-transcripts' ? 'transcripts' : 'audio'}
            onChangeMode={(m) => setActiveNav(`listen-${m}`)}
            profile={profile}
            tunnel={tunnel}
            vocab={vocabForLang}
            topics={allTopics}
            onStartTopic={handleStartTopic}
            onLookupWord={handleLookupWord}
          />
        ) : activeNav === 'history' ? (
          <HistorySection
            sessions={sessionsForLang}
            tutors={ALL_TUTORS}
            profile={profile}
            onOpenSession={(s) => {
              setActiveSessionId(s.id);
              setActiveNav('speak');
            }}
            onDeleteSession={handleDeleteSession}
          />
        ) : activeNav === 'progress' ? (
          <ProgressSection
            sessions={sessionsForLang}
            vocab={vocabForLang}
            topics={allTopics}
            completedTopicIds={completedTopicIds}
            profile={profile}
            onOpenSession={(s) => {
              unlockSpeechSynthesis();
              setActiveSessionId(s.id);
              setActiveNav('speak');
            }}
            onSaveAssessment={(lang, assessment) => {
              setProfile((prev) => ({
                ...prev,
                assessedCefrLevels: {
                  ...(prev.assessedCefrLevels || {}),
                  [lang]: assessment,
                },
              }));
            }}
            onSelectLevel={handleSelectLevel}
            onGoToSpeak={() => setActiveNav('speak')}
          />
        ) : activeNav === 'help' ? (
          <HelpSection speechRate={profile.speechRate} language={activeLanguage} />
        ) : (
          <SettingsSection
            profile={profile}
            onUpdateProfile={setProfile}
            onSelectLanguage={handleSelectLanguage}
            onSelectLevel={handleSelectLevel}
            onOpenSetup={handleOpenSetupModal}
            onOpenAuth={handleSignIn}
            isSignedIn={Boolean(authUser)}
            authEmail={authUser?.email ?? null}
            hasPasswordProvider={Boolean(
              authUser?.providerData?.some((p) => p.providerId === 'password')
            )}
            onDeleteAccountAndData={handleDeleteAccountAndData}
          />
        )}
      </main>

      {/* Bottom Tab Navigation Bar for Phones & Tablets (hidden during active chat and on PC) */}
      {!activeSession && (
        <nav
          aria-label="Primary mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-neutral-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.04)]"
        >
          <div className="max-w-xl mx-auto grid grid-cols-5 h-16 px-1">
            {(
              [
                { id: 'speak', label: 'Speak', Icon: MessageSquare, match: (n: NavSection) => n === 'speak' },
                {
                  id: 'vocab-words',
                  label: 'Vocab',
                  Icon: BookOpen,
                  match: (n: NavSection) => n.startsWith('vocab-'),
                  badge: dueVocabCount > 0 ? dueVocabCount : undefined,
                },
                {
                  id: 'listen-audio',
                  label: 'Listen',
                  Icon: Headphones,
                  match: (n: NavSection) => n.startsWith('listen-'),
                },
                { id: 'history', label: 'History', Icon: History, match: (n: NavSection) => n === 'history' },
                { id: 'progress', label: 'Progress', Icon: BarChart3, match: (n: NavSection) => n === 'progress' },
              ] as Array<{
                id: NavSection;
                label: string;
                Icon: typeof MessageSquare;
                match: (n: NavSection) => boolean;
                badge?: number;
              }>
            ).map(({ id, label, Icon, match, badge }) => {
              const active = match(activeNav);
              return (
                <button
                  key={id}
                  onClick={() => {
                    setActiveNav(id);
                    if (id !== 'speak') setActiveSessionId(null);
                  }}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors active:bg-neutral-100 ${
                    active ? 'text-[#4F46E5]' : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  {active && (
                    <span
                      className="absolute top-1 w-6 h-[2.5px] rounded-full bg-[#4F46E5]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative">
                    <Icon className="w-5 h-5" />
                    {badge !== undefined && (
                      <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#4F46E5] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums leading-none">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </span>
                  <span className={`text-[10.5px] leading-tight ${active ? 'font-bold' : 'font-medium'}`}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Modals */}
      <ChatSettingsModal
        open={chatSettingsOpen}
        onClose={() => setChatSettingsOpen(false)}
        profile={profile}
        onUpdateProfile={setProfile}
        onSelectLanguage={handleSelectLanguage}
        onSelectLevel={handleSelectLevel}
      />

      <WordLookupModal
        word={lookupState.word}
        contextSentence={lookupState.contextSentence}
        sourceLabel={lookupState.sourceLabel}
        tunnel={tunnel}
        speechRate={profile.speechRate}
        language={activeLanguage}
        level={profile.level}
        existingVocab={vocabForLang}
        onSaveWord={handleSaveWord}
        onClose={() => setLookupState({ word: null, contextSentence: '', sourceLabel: '' })}
      />

      {authModal.open && (
        <AuthOnboarding
          mode="modal"
          initialStep={authModal.step}
          initialAuthTab={authModal.tab}
          profile={profile}
          authUser={authUser}
          onCompleteSetup={handleCompleteSetup}
          onExistingUserSignedIn={() => {
            storage.markOnboardingDone();
            setOnboardingDismissed(true);
            setAuthModal((prev) => ({ ...prev, open: false }));
          }}
          onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        />
      )}
    </div>
  );
}
