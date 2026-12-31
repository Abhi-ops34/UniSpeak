import { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Square,
  Languages,
  Lightbulb,
  BookOpen,
  Phone,
  MessageSquare,
  GraduationCap,
  Settings,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  ClipboardList,
  Sparkles,
  Award,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  CefrLevel,
  ChatMessage,
  ChatSession,
  LearnerProfile,
  SessionReport,
  TopicItem,
  TunnelConfig,
  TutorPersona,
  VocabItem,
} from '../types';
import { CEFR_ORDER, CEFR_PROFILES, getLanguageMeta } from '../data/languages';
import {
  detectNextQuestionIntent,
  getLatestStructuredQuestionIndex,
  getStructuredQuestionsForTopic,
} from '../data/structuredQuestions';
import {
  startMomenConversation,
  continueMomenConversation,
  pollMomenReply,
  getStoredMomenConversationId,
  getStoredMomenMeta,
  setStoredMomenConversationId,
  setStoredMomenMeta,
} from '../utils/momenApi';
import {
  speakText,
  stopSpeaking,
  unlockSpeechSynthesis,
  startHindiListening,
  isSpeechRecognitionSupported,
  type RecognitionHandle,
} from '../utils/speech';
import { TutorAvatar } from './Icons';
import { HoverHindiText } from './HoverHindiText';

interface ActiveConversationProps {
  session: ChatSession;
  topic: TopicItem;
  tutor: TutorPersona;
  profile: LearnerProfile;
  tunnel: TunnelConfig;
  vocab: VocabItem[];
  isTopicCompleted: boolean;
  onUpdateProfile: (next: LearnerProfile) => void;
  onSelectLevel?: (lvl: CefrLevel) => void;
  onUpdateSession: (next: ChatSession) => void;
  onMarkTopicCompleted: (topicId: string) => void;
  onToggleTopicCompleted: (topicId: string) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onLookupWord: (word: string, contextSentence: string, sourceLabel: string) => void;
}

export function ActiveConversation({
  session,
  topic,
  tutor,
  profile,
  tunnel,
  vocab,
  isTopicCompleted,
  onUpdateProfile,
  onSelectLevel,
  onUpdateSession,
  onMarkTopicCompleted,
  onToggleTopicCompleted,
  onBack,
  onOpenSettings,
  onLookupWord,
}: ActiveConversationProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [vocabDrawerOpen, setVocabDrawerOpen] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [translatingIds, setTranslatingIds] = useState<Record<string, boolean>>({});
  const [revealedTranslations, setRevealedTranslations] = useState<Record<string, boolean>>({});
  const [callTranscript, setCallTranscript] = useState('');
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [replyIntent, setReplyIntent] = useState<'grade' | 'chat'>('grade');
  const [showQuestionEnglish, setShowQuestionEnglish] = useState(false);
  const [bonusChatUnlocked, setBonusChatUnlocked] = useState(false);
  const [autoFinishing, setAutoFinishing] = useState(false);

  const activeLanguage = session.language || profile.activeLanguage || topic.language || 'hindi';
  const langMeta = getLanguageMeta(activeLanguage);
  const cefr = CEFR_PROFILES[profile.level] || CEFR_PROFILES.B1;
  const scriptFont = activeLanguage === 'hindi' ? 'font-hindi' : '';

  const structuredQuestions =
    activeLanguage === 'hindi' ? getStructuredQuestionsForTopic(topic.id) : null;
  const currentQuestionIndex = structuredQuestions
    ? getLatestStructuredQuestionIndex(session.messages, structuredQuestions.length)
    : 0;
  const activeStructuredQuestion = structuredQuestions
    ? structuredQuestions[currentQuestionIndex] || structuredQuestions[0]
    : null;
  const hasNextQuestion = Boolean(
    structuredQuestions && currentQuestionIndex < structuredQuestions.length - 1
  );

  // Clear end goal for open roleplays/debates so lessons wrap up naturally and auto-finish
  const targetTurns = structuredQuestions
    ? structuredQuestions.length
    : topic.category === 'Debates' || topic.category === 'My Interests' || topic.category === 'Everyday Life'
      ? 5
      : 6;
  const completedUserTurns = session.messages.filter((m) => m.role === 'user').length;
  const progressRatio = structuredQuestions
    ? Math.min(1, (currentQuestionIndex + 1) / Math.max(1, structuredQuestions.length))
    : Math.min(1, completedUserTurns / Math.max(1, targetTurns));

  const recognitionRef = useRef<RecognitionHandle | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const sessionStartRef = useRef<number>(Date.now());
  const sessionRef = useRef<ChatSession>(session);
  const profileRef = useRef<LearnerProfile>(profile);
  const hasAutoSpokenInitRef = useRef<string | null>(null);
  const liveTranscriptRef = useRef('');
  const inputRef = useRef(input);
  const callTranscriptRef = useRef(callTranscript);
  const speechBaseTextRef = useRef('');
  const silenceTimerRef = useRef<number | null>(null);
  const autoListenTimerRef = useRef<number | null>(null);
  const lastTurnWasVoiceRef = useRef(false);
  const manualStopRef = useRef(false);
  const isSendingRef = useRef(false);
  const isListeningRef = useRef(false);
  const sendMessageRef = useRef<(textOverride?: string, fromVoice?: boolean) => Promise<void>>(async () => {});
  const startListeningRef = useRef<() => void>(() => {});
  const momenPollAbortRef = useRef<AbortController | null>(null);

  sessionRef.current = session;
  profileRef.current = profile;
  inputRef.current = input;
  callTranscriptRef.current = callTranscript;
  isSendingRef.current = sending;
  isListeningRef.current = isListening;

  const handsFreeEnabled = profile.handsFreeMode === true;

  const tutorGender: 'female' | 'male' =
    langMeta.maleTutorIds.includes(tutor.id) ? 'male' : 'female';

  const clearVoiceTimers = () => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (autoListenTimerRef.current !== null) {
      window.clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.messages.length, sending]);

  const scheduleAutoListenIfReady = () => {
    if (manualStopRef.current) return;
    if (profileRef.current.handsFreeMode !== true) return;
    const shouldReopen = sessionRef.current.mode === 'call' || lastTurnWasVoiceRef.current;
    if (!shouldReopen) return;
    if (!isSpeechRecognitionSupported()) return;
    if (autoListenTimerRef.current !== null) {
      window.clearTimeout(autoListenTimerRef.current);
    }
    autoListenTimerRef.current = window.setTimeout(() => {
      autoListenTimerRef.current = null;
      if (manualStopRef.current || isSendingRef.current || isListeningRef.current) return;
      startListeningRef.current();
    }, 450);
  };

  // Automatically speak the tutor's opening Hindi line when launching a session
  useEffect(() => {
    if (hasAutoSpokenInitRef.current === session.id) return;
    if (!profile.autoPlayAudio && session.mode !== 'call') return;
    const firstMsg = session.messages[0];
    if (session.messages.length === 1 && firstMsg?.role === 'assistant') {
      hasAutoSpokenInitRef.current = session.id;
      manualStopRef.current = false;
      const timer = window.setTimeout(() => {
        setSpeakingMsgId(firstMsg.id);
        speakText(firstMsg.content, {
          lang: langMeta.speechLocale,
          rate: Math.max(0.7, profile.speechRate + tutor.voiceRateOffset),
          pitch: tutor.voicePitch,
          preferredVoiceName: profile.preferredVoiceName,
          gender: tutorGender,
          onStart: () => setAutoplayBlocked(false),
          onEnd: () => {
            setSpeakingMsgId(null);
            if (sessionRef.current.mode === 'call') {
              scheduleAutoListenIfReady();
            }
          },
          onBlocked: () => {
            setSpeakingMsgId(null);
            setAutoplayBlocked(true);
          },
          onError: () => setSpeakingMsgId(null),
        });
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, [
    session.id,
    session.messages,
    session.mode,
    langMeta.speechLocale,
    profile.autoPlayAudio,
    profile.speechRate,
    profile.preferredVoiceName,
    tutor.voiceRateOffset,
    tutor.voicePitch,
    tutorGender,
  ]);

  useEffect(() => {
    return () => {
      clearVoiceTimers();
      manualStopRef.current = true;
      recognitionRef.current?.stop();
      stopSpeaking();
      momenPollAbortRef.current?.abort();
      momenPollAbortRef.current = null;
    };
  }, [session.id]);

  const persistMessages = (
    messages: ChatMessage[],
    extra?: Partial<ChatSession>
  ) => {
    const elapsed = Math.round((Date.now() - sessionStartRef.current) / 1000);
    const userWords = messages
      .filter((m) => m.role === 'user')
      .reduce((sum, m) => sum + m.content.trim().split(/\s+/).filter(Boolean).length, 0);
    const next: ChatSession = {
      ...sessionRef.current,
      messages,
      updatedAt: new Date().toISOString(),
      durationSeconds: Math.max(sessionRef.current.durationSeconds, elapsed),
      wordsPracticed: userWords,
      ...extra,
    };
    onUpdateSession(next);
    sessionRef.current = next;
    return next;
  };

  const handlePlayAudio = (msgId: string, text: string, autoContinueAfter = false) => {
    if (speakingMsgId === msgId && !autoContinueAfter) {
      manualStopRef.current = true;
      clearVoiceTimers();
      stopSpeaking();
      setSpeakingMsgId(null);
      return;
    }
    unlockSpeechSynthesis();
    manualStopRef.current = false;
    setAutoplayBlocked(false);
    setSpeakingMsgId(msgId);
    speakText(text, {
      lang: langMeta.speechLocale,
      rate: Math.max(0.7, profileRef.current.speechRate + tutor.voiceRateOffset),
      pitch: tutor.voicePitch,
      preferredVoiceName: profileRef.current.preferredVoiceName,
      gender: tutorGender,
      onStart: () => setAutoplayBlocked(false),
      onEnd: () => {
        setSpeakingMsgId(null);
        if (autoContinueAfter) {
          scheduleAutoListenIfReady();
        }
      },
      onBlocked: () => {
        setSpeakingMsgId(null);
        setAutoplayBlocked(true);
      },
      onError: () => setSpeakingMsgId(null),
    });
  };

  const advanceToStructuredQuestion = (targetIdx: number, speakNow = true) => {
    if (!structuredQuestions) return;
    const clampedIdx = Math.max(0, Math.min(structuredQuestions.length - 1, targetIdx));
    const q = structuredQuestions[clampedIdx];
    const now = Date.now();
    const qMsg: ChatMessage = {
      id: `sq_${clampedIdx}_${now}`,
      role: 'assistant',
      content: q.hindi,
      translation: q.english,
      timestamp: new Date(now).toISOString(),
    };
    const nextMsgs = [...sessionRef.current.messages, qMsg];
    persistMessages(nextMsgs);
    setReplyIntent('grade');
    if (speakNow && (profileRef.current.autoPlayAudio || sessionRef.current.mode === 'call')) {
      handlePlayAudio(qMsg.id, qMsg.content, sessionRef.current.mode === 'call');
    }
  };

  const sendMessage = async (textOverride?: string, fromVoice = false) => {
    const content = (textOverride ?? input).trim();
    if (!content || isSendingRef.current) return;

    unlockSpeechSynthesis();
    clearVoiceTimers();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      setIsListening(false);
    }
    lastTurnWasVoiceRef.current = fromVoice;
    manualStopRef.current = false;
    setAutoplayBlocked(false);
    setErrorBanner('');
    setInput('');
    setCallTranscript('');
    liveTranscriptRef.current = '';
    speechBaseTextRef.current = '';

    // In structured test/drill mode, let the app control moving to the next question
    const navIntent = structuredQuestions
      ? detectNextQuestionIntent(content)
      : { wantsNext: false, answerWithoutCommand: content };

    if (structuredQuestions && navIntent.wantsNext && !navIntent.answerWithoutCommand) {
      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        content,
        timestamp: new Date().toISOString(),
      };
      persistMessages([...sessionRef.current.messages, userMsg]);
      if (hasNextQuestion) {
        advanceToStructuredQuestion(currentQuestionIndex + 1, true);
      } else {
        void handleGenerateReport();
      }
      return;
    }

    const effectiveAnswer = navIntent.answerWithoutCommand || content;

    const isTeachingCheck = profileRef.current.correctionMode === 'teaching';
    const previousTutorPrompt = [...sessionRef.current.messages]
      .reverse()
      .find((m) => m.role === 'assistant')?.content || topic.openingMessageHindi;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content,
      correctionLoading: isTeachingCheck,
      timestamp: new Date().toISOString(),
    };

    const withUser = [...sessionRef.current.messages, userMsg];
    persistMessages(withUser);
    setSending(true);
    isSendingRef.current = true;

    if (isTeachingCheck) {
      const targetMsgId = userMsg.id;
      const targetSessionId = sessionRef.current.id;
      void (async () => {
        try {
          const res = await fetch('/api/analyze-turn', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              language: activeLanguage,
              level: profileRef.current.level || topic.level || 'A1',
              topicTitle: topic.title,
              tutorPrompt: previousTutorPrompt,
              studentText: effectiveAnswer,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (sessionRef.current.id !== targetSessionId) return;
          const patched = sessionRef.current.messages.map((m) =>
            m.id === targetMsgId
              ? {
                  ...m,
                  correctionLoading: false,
                  correction: res.ok && data?.correction ? data.correction : m.correction,
                }
              : m
          );
          persistMessages(patched);
        } catch {
          if (sessionRef.current.id !== targetSessionId) return;
          const patched = sessionRef.current.messages.map((m) =>
            m.id === targetMsgId ? { ...m, correctionLoading: false } : m
          );
          persistMessages(patched);
        }
      })();
    }

    try {
      const userTurnCount = withUser.filter((m) => m.role === 'user').length;
      const isFinalTurn = !activeStructuredQuestion && !bonusChatUnlocked && userTurnCount >= targetTurns;
      const currentSessionId = sessionRef.current.id;
      const previousAssistantMsg = [...sessionRef.current.messages]
        .reverse()
        .find((m) => m.role === 'assistant');
      const previousReply = previousAssistantMsg?.content?.trim() || null;

      momenPollAbortRef.current?.abort();
      const pollController = new AbortController();
      momenPollAbortRef.current = pollController;

      let conversationId = getStoredMomenConversationId(currentSessionId);
      let isNewConversation = false;
      const activeDifficultyLevel = profileRef.current.level || topic.level || 'B1';
      const activeCefr = CEFR_PROFILES[activeDifficultyLevel] || CEFR_PROFILES.B1;
      const difficultyHeader = `Target language: ${langMeta.name} (${langMeta.nativeName}). Respond in ${langMeta.name}. Difficulty CEFR ${activeDifficultyLevel}: ${activeCefr.momenHint}`;

      if (!conversationId) {
        const baseScenario = activeStructuredQuestion
          ? `${topic.scenarioPrompt}\nFocus on this fixed question: "${activeStructuredQuestion.hindi}" (${activeStructuredQuestion.english}). Skill: ${activeStructuredQuestion.focusSkill}.${
              activeStructuredQuestion.targetHint ? ` Hint: ${activeStructuredQuestion.targetHint}` : ''
            }`
          : topic.scenarioPrompt;
        const scenarioInstructions = `${difficultyHeader}\n${baseScenario}`;

        const targetVocab = (topic.keyVocab || [])
          .map((kv) => kv.hindi)
          .filter(Boolean)
          .join(', ');

        conversationId = await startMomenConversation({
          tutorName: tutor.nameHindi || tutor.name,
          topicTitle: topic.title,
          topicTitleHindi: topic.titleHindi,
          category: topic.category,
          level: activeDifficultyLevel,
          scenarioInstructions,
          targetVocab,
          studentName: profileRef.current.name || 'Student',
          currentTurn: userTurnCount,
          targetTurns,
          firstMessage: effectiveAnswer,
        });
        setStoredMomenConversationId(currentSessionId, conversationId, {
          level: activeDifficultyLevel,
          language: activeLanguage,
        });
        isNewConversation = true;
      } else {
        const meta = getStoredMomenMeta(currentSessionId);
        const levelChanged = Boolean(meta?.level && meta.level !== activeDifficultyLevel);
        const langChanged = Boolean(meta?.language && meta.language !== activeLanguage);
        const messageForMomen =
          levelChanged || langChanged
            ? `[Difficulty update — respond in ${langMeta.name} at CEFR ${activeDifficultyLevel}. ${activeCefr.momenHint}]\nStudent says: ${effectiveAnswer}`
            : effectiveAnswer;
        await continueMomenConversation(conversationId, messageForMomen);
        if (levelChanged || langChanged || !meta?.level) {
          setStoredMomenMeta(currentSessionId, {
            conversationId,
            level: activeDifficultyLevel,
            language: activeLanguage,
          });
        }
      }

      const startTime = Date.now();
      const replyText = await pollMomenReply(conversationId, {
        intervalMs: 1500,
        timeoutMs: 60000,
        signal: pollController.signal,
        previousReply: isNewConversation ? null : previousReply,
      });

      if (pollController.signal.aborted || sessionRef.current.id !== currentSessionId) {
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: replyText,
        timestamp: new Date().toISOString(),
        latencyMs: Date.now() - startTime,
        endpointUsed: `momen:${conversationId}`,
      };

      const withReply = [...sessionRef.current.messages, assistantMsg];
      persistMessages(withReply);

      if (navIntent.wantsNext && hasNextQuestion) {
        advanceToStructuredQuestion(currentQuestionIndex + 1, true);
      } else if (isFinalTurn) {
        // Track turn count locally in UniSpeak and end the session cleanly
        setAutoFinishing(true);
        onMarkTopicCompleted(topic.id);
        if (profileRef.current.autoPlayAudio || sessionRef.current.mode === 'call') {
          handlePlayAudio(assistantMsg.id, assistantMsg.content, false);
        }
        window.setTimeout(() => {
          setAutoFinishing(false);
          void handleGenerateReport();
        }, profileRef.current.autoPlayAudio ? 3200 : 1800);
      } else if (profileRef.current.autoPlayAudio || sessionRef.current.mode === 'call') {
        handlePlayAudio(assistantMsg.id, assistantMsg.content, true);
      } else if (fromVoice) {
        scheduleAutoListenIfReady();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorBanner(
        err instanceof Error
          ? err.message
          : `Could not get a reply from the ${langMeta.name} tutor right now. Please try again.`
      );
    } finally {
      setSending(false);
      isSendingRef.current = false;
    }
  };
  sendMessageRef.current = sendMessage;

  const startListeningInternal = () => {
    unlockSpeechSynthesis();
    clearVoiceTimers();
    stopSpeaking();
    setSpeakingMsgId(null);
    manualStopRef.current = false;

    if (!isSpeechRecognitionSupported()) {
      setErrorBanner('Speech recognition requires Chrome, Edge, or Safari.');
      return;
    }

    setErrorBanner('');
    // Preserve any text the user already typed or manually corrected — append new speech after it
    const existingText = (
      sessionRef.current.mode === 'call' ? callTranscriptRef.current : inputRef.current
    ).trim();
    speechBaseTextRef.current = existingText;
    liveTranscriptRef.current = existingText;
    const handle = startHindiListening({
      lang: langMeta.speechLocale,
      onFinal: (finalSegment) => {
        const cleanSegment = finalSegment.trim();
        if (!cleanSegment) return;
        const base = speechBaseTextRef.current.trim();
        const committed = base ? `${base} ${cleanSegment}` : cleanSegment;
        speechBaseTextRef.current = committed;
        liveTranscriptRef.current = committed;
        if (sessionRef.current.mode === 'call') {
          callTranscriptRef.current = committed;
          setCallTranscript(committed);
        } else {
          inputRef.current = committed;
          setInput(committed);
        }
      },
      onInterim: (interimText) => {
        const cleanInterim = interimText.trim();
        const base = speechBaseTextRef.current.trim();
        const displayed = base
          ? cleanInterim
            ? `${base} ${cleanInterim}`
            : base
          : cleanInterim;
        liveTranscriptRef.current = displayed;
        if (sessionRef.current.mode === 'call') {
          callTranscriptRef.current = displayed;
          setCallTranscript(displayed);
        } else {
          inputRef.current = displayed;
          setInput(displayed);
        }
      },
      onEnd: () => {
        setIsListening(false);
        recognitionRef.current = null;
        speechBaseTextRef.current = '';
        if (silenceTimerRef.current !== null) {
          window.clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
      },
      onError: (msg) => {
        setErrorBanner(msg);
        setIsListening(false);
        recognitionRef.current = null;
        speechBaseTextRef.current = '';
      },
    });
    if (handle) {
      recognitionRef.current = handle;
      setIsListening(true);
    }
  };
  startListeningRef.current = startListeningInternal;

  const toggleListening = (autoSendOnStop = false) => {
    if (isListening) {
      clearVoiceTimers();
      manualStopRef.current = !autoSendOnStop;
      const spoken = (liveTranscriptRef.current || callTranscriptRef.current || inputRef.current).trim();
      liveTranscriptRef.current = '';
      speechBaseTextRef.current = '';
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsListening(false);
      if (autoSendOnStop && spoken) {
        void sendMessage(spoken, true);
      }
      return;
    }

    startListeningInternal();
  };

  const handleTranslate = async (msg: ChatMessage) => {
    if (msg.translation) return;
    setTranslatingIds((prev) => ({ ...prev, [msg.id]: true }));
    try {
      const res = await fetch('/api/kaggle/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tunnelUrl: tunnel.url,
          model: tunnel.model,
          apiFormat: tunnel.apiFormat,
          task: 'translate',
          text: msg.content,
          language: activeLanguage,
          level: profileRef.current.level,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.translation) {
        const updated = sessionRef.current.messages.map((m) =>
          m.id === msg.id ? { ...m, translation: data.translation as string } : m
        );
        persistMessages(updated);
      } else {
        setErrorBanner(
          `Full sentence translation is unavailable right now—hover any ${langMeta.name} word for an instant meaning.`
        );
      }
    } catch {
      setErrorBanner(
        `Full sentence translation is unavailable right now—hover any ${langMeta.name} word for an instant meaning.`
      );
    } finally {
      setTranslatingIds((prev) => ({ ...prev, [msg.id]: false }));
    }
  };

  const handleGetHint = async () => {
    if (hintLoading || sending) return;
    setHintLoading(true);
    setErrorBanner('');
    try {
      const firstVocab = topic.keyVocab?.[0]?.hindi;
      if (activeStructuredQuestion?.targetHint) {
        setInput(firstVocab ? `${langMeta.defaultHintPrefix}${firstVocab} ` : langMeta.defaultHintPrefix);
      } else if (activeLanguage === 'hindi' && topic.id === 'ordering-cafe') {
        setInput('मुझे एक कप अदरक वाली चाय चाहिए।');
      } else if (firstVocab) {
        setInput(`${langMeta.defaultHintPrefix}${firstVocab} `);
      } else {
        setInput(langMeta.defaultHintPrefix);
      }
    } finally {
      setHintLoading(false);
    }
  };

  const handleGenerateReport = async (forceRefresh = false) => {
    setShowReportModal(true);
    setReportError('');
    setErrorBanner('');

    const currentMsgs = sessionRef.current.messages;
    const userTurns = currentMsgs.filter((m) => m.role === 'user');
    if (userTurns.length === 0) {
      setReportLoading(false);
      setReportError(
        `Reply at least once in ${langMeta.name} so we can evaluate what you wrote and build a personalized report.`
      );
      return;
    }

    const existingReport = sessionRef.current.report;
    const isLegacyGenericReport = Boolean(
      existingReport?.b1LevelCheck?.includes('Session saved to History')
    );
    const hasNewUserTurnSinceReport = existingReport?.generatedAt
      ? userTurns.some((m) => Date.parse(m.timestamp) > Date.parse(existingReport.generatedAt))
      : true;

    if (
      existingReport &&
      !isLegacyGenericReport &&
      !hasNewUserTurnSinceReport &&
      !forceRefresh
    ) {
      return;
    }

    setReportLoading(true);
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: activeLanguage,
          level: profileRef.current.level || topic.level || 'A1',
          topicTitle: topic.title,
          topicCategory: topic.category,
          scenarioPrompt: topic.scenarioPrompt,
          targetVocab: (topic.keyVocab || [])
            .map((kv) => `${kv.hindi} (${kv.english})`)
            .filter(Boolean)
            .join(', '),
          messages: currentMsgs.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.report) {
        throw new Error(
          data?.error || 'Could not evaluate your conversation report right now. Please try again.'
        );
      }

      const nextReport = data.report as SessionReport;
      persistMessages(sessionRef.current.messages, {
        completed: true,
        report: nextReport,
      });
      onMarkTopicCompleted(topic.id);
    } catch (err) {
      setReportError(
        err instanceof Error
          ? err.message
          : 'Could not evaluate your conversation report right now. Please try again.'
      );
    } finally {
      setReportLoading(false);
    }
  };

  const renderClickableHindi = (text: string, sourceLabel: string) => {
    const tipSplitIdx = text.search(/\n?\s*teaching tip\s*:/i);
    const targetPart = tipSplitIdx !== -1 ? text.slice(0, tipSplitIdx).trim() : text;
    const tipPart = tipSplitIdx !== -1 ? text.slice(tipSplitIdx).trim() : '';

    return (
      <div className="space-y-2.5">
        <HoverHindiText
          text={targetPart}
          sourceLabel={sourceLabel}
          tunnel={tunnel}
          vocab={vocab}
          language={activeLanguage}
          level={profile.level}
          onClickWord={onLookupWord}
          hoverDelayMs={0}
        />
        {tipPart && (
          <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-[13px] text-[#78350F] leading-relaxed">
            {tipPart}
          </div>
        )}
      </div>
    );
  };

  const lastAssistantMsg = [...session.messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="h-[100dvh] flex flex-col bg-[#F7F8FC] overflow-hidden">
      {/* Top Conversation Header */}
      <header className="shrink-0 bg-white border-b border-neutral-200 px-3 sm:px-6 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2.5 sm:py-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <button
            onClick={() => {
              clearVoiceTimers();
              manualStopRef.current = true;
              stopSpeaking();
              recognitionRef.current?.stop();
              onBack();
            }}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-600 hover:bg-neutral-100 shrink-0"
            aria-label="Back to topics"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <TutorAvatar tutor={tutor} size="md" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-neutral-900 truncate">{topic.title}</div>
            <div className="text-xs text-neutral-500 truncate">
              {tutor.name} · {langMeta.name} ·{' '}
              <span className="font-semibold" style={{ color: cefr.badgeText }}>
                AI {profile.level}
              </span>{' '}
              <span className="font-semibold text-neutral-700 tabular-nums">
                · {structuredQuestions
                  ? `Q${currentQuestionIndex + 1}/${structuredQuestions.length}`
                  : bonusChatUnlocked
                    ? `Bonus turn ${completedUserTurns}`
                    : `Turn ${Math.min(completedUserTurns, targetTurns)}/${targetTurns}`}
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="hidden md:flex items-center gap-1 bg-neutral-100 p-1 rounded-xl shrink-0">
          {(
            [
              ['chat', 'Chat', MessageSquare],
              ['teaching', 'Teaching', GraduationCap],
              ['call', 'Call', Phone],
            ] as const
          ).map(([m, label, Icon]) => (
            <button
              key={m}
              onClick={() => {
                unlockSpeechSynthesis();
                clearVoiceTimers();
                stopSpeaking();
                recognitionRef.current?.stop();
                setIsListening(false);
                setSpeakingMsgId(null);
                onUpdateSession({ ...sessionRef.current, mode: m });
                if (m === 'call') {
                  manualStopRef.current = false;
                  const latestAssistant = [...sessionRef.current.messages]
                    .reverse()
                    .find((msg) => msg.role === 'assistant');
                  if (latestAssistant && sessionRef.current.messages.length > 1) {
                    handlePlayAudio(latestAssistant.id, latestAssistant.content, true);
                  } else if (latestAssistant) {
                    scheduleAutoListenIfReady();
                  }
                } else {
                  manualStopRef.current = true;
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                session.mode === m
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Right Controls (Desktop/Tablet md+ full bar; Phone shows Finish + Settings cleanly and puts toggles in strip below) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onSelectLevel && (
            <div
              className="hidden xl:inline-flex items-center gap-0.5 bg-neutral-100 p-0.5 rounded-xl shrink-0"
              title="Switch AI difficulty live"
            >
              {CEFR_ORDER.map((lvl) => {
                const active = profile.level === lvl;
                return (
                  <button
                    key={lvl}
                    onClick={() => onSelectLevel(lvl)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      active ? 'bg-white shadow-xs' : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                    style={active ? { color: CEFR_PROFILES[lvl].badgeText } : undefined}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          )}
          <button
            onClick={() => {
              const next = !profile.autoPlayAudio;
              unlockSpeechSynthesis();
              if (!next) {
                manualStopRef.current = true;
                clearVoiceTimers();
                stopSpeaking();
                setSpeakingMsgId(null);
              }
              onUpdateProfile({
                ...profile,
                autoPlayAudio: next,
              });
            }}
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
              profile.autoPlayAudio
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-600'
            }`}
            title="Automatically speak every AI reply aloud without clicking Listen"
          >
            {profile.autoPlayAudio ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline">
              {profile.autoPlayAudio ? 'Auto-Voice' : 'Muted'}
            </span>
          </button>
          <button
            onClick={() =>
              onUpdateProfile({
                ...profile,
                showTranslationsUnderHindi: !profile.showTranslationsUnderHindi,
              })
            }
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
              profile.showTranslationsUnderHindi
                ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                : 'border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700'
            }`}
            title="Show or hide full English translations under Hindi messages"
          >
            <Languages className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">
              {profile.showTranslationsUnderHindi ? 'Hide English' : 'Show English'}
            </span>
          </button>
          <button
            onClick={() => setVocabDrawerOpen((o) => !o)}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Key Vocab</span>
          </button>
          <button
            onClick={() => {
              onToggleTopicCompleted(topic.id);
              if (!isTopicCompleted) {
                persistMessages(sessionRef.current.messages, { completed: true });
              }
            }}
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
              isTopicCompleted
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700'
            }`}
            title={isTopicCompleted ? 'Marked as done (click to undo)' : 'Mark this lesson as done'}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">
              {isTopicCompleted ? 'Done' : 'Mark Done'}
            </span>
          </button>
          <button
            onClick={() => void handleGenerateReport(false)}
            disabled={session.messages.length < 2}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-40 text-xs font-semibold text-white whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Finish &amp; Report</span>
            <span className="sm:hidden">Finish</span>
          </button>
          <button
            onClick={onOpenSettings}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100"
            aria-label="Chat and voice settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
        </div>

        {/* Phone & Small-Tablet Scrollable Controls Strip (hidden on md+) */}
        <div className="md:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-3 px-3 pb-0.5">
          <div className="inline-flex items-center gap-0.5 bg-neutral-100 p-0.5 rounded-lg shrink-0">
            {(
              [
                ['chat', 'Chat'],
                ['teaching', 'Teach'],
                ['call', 'Call'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                onClick={() => {
                  unlockSpeechSynthesis();
                  clearVoiceTimers();
                  stopSpeaking();
                  recognitionRef.current?.stop();
                  setIsListening(false);
                  setSpeakingMsgId(null);
                  onUpdateSession({ ...sessionRef.current, mode: m });
                  if (m === 'call') {
                    manualStopRef.current = false;
                    const latestAssistant = [...sessionRef.current.messages]
                      .reverse()
                      .find((msg) => msg.role === 'assistant');
                    if (latestAssistant && sessionRef.current.messages.length > 1) {
                      handlePlayAudio(latestAssistant.id, latestAssistant.content, true);
                    } else if (latestAssistant) {
                      scheduleAutoListenIfReady();
                    }
                  } else {
                    manualStopRef.current = true;
                  }
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  session.mode === m
                    ? 'bg-white text-[#4F46E5] shadow-xs'
                    : 'text-neutral-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {onSelectLevel && (
            <div className="inline-flex items-center gap-0.5 bg-neutral-100 p-0.5 rounded-lg shrink-0">
              {CEFR_ORDER.map((lvl) => {
                const active = profile.level === lvl;
                return (
                  <button
                    key={lvl}
                    onClick={() => onSelectLevel(lvl)}
                    className={`px-2 py-1 rounded-md text-[10.5px] font-bold ${
                      active ? 'bg-white shadow-xs' : 'text-neutral-600'
                    }`}
                    style={active ? { color: CEFR_PROFILES[lvl].badgeText } : undefined}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          )}
          <button
            onClick={() => {
              const next = !profile.autoPlayAudio;
              unlockSpeechSynthesis();
              if (!next) {
                manualStopRef.current = true;
                clearVoiceTimers();
                stopSpeaking();
                setSpeakingMsgId(null);
              }
              onUpdateProfile({ ...profile, autoPlayAudio: next });
            }}
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap ${
              profile.autoPlayAudio
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-neutral-200 bg-white text-neutral-600'
            }`}
          >
            {profile.autoPlayAudio ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            <span>{profile.autoPlayAudio ? 'Voice On' : 'Muted'}</span>
          </button>
          <button
            onClick={() =>
              onUpdateProfile({
                ...profile,
                showTranslationsUnderHindi: !profile.showTranslationsUnderHindi,
              })
            }
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap ${
              profile.showTranslationsUnderHindi
                ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                : 'border-neutral-200 bg-white text-neutral-700'
            }`}
          >
            <Languages className="w-3 h-3" />
            <span>{profile.showTranslationsUnderHindi ? 'EN On' : 'EN Off'}</span>
          </button>
          <button
            onClick={() => setVocabDrawerOpen((o) => !o)}
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap ${
              vocabDrawerOpen
                ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                : 'border-neutral-200 bg-white text-neutral-700'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            <span>Vocab</span>
          </button>
          <button
            onClick={() => {
              onToggleTopicCompleted(topic.id);
              if (!isTopicCompleted) {
                persistMessages(sessionRef.current.messages, { completed: true });
              }
            }}
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap ${
              isTopicCompleted
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-neutral-200 bg-white text-neutral-700'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>{isTopicCompleted ? 'Done' : 'Mark Done'}</span>
          </button>
        </div>
      </header>

      {/* Thin lesson progress bar */}
      <div className="shrink-0 h-[3px] w-full bg-neutral-100 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            isTopicCompleted || autoFinishing ? 'bg-emerald-500' : 'bg-[#4F46E5]'
          }`}
          style={{ width: `${Math.round(progressRatio * 100)}%` }}
        />
      </div>

      {/* Auto-finish banner */}
      {autoFinishing && (
        <div className="shrink-0 bg-emerald-50 border-b border-emerald-200 px-4 sm:px-6 py-2 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Lesson complete! Opening your feedback report…</span>
        </div>
      )}

      {/* Subtle browser autoplay unlock strip (only shown if browser blocked initial un-gestured voice) */}
      {autoplayBlocked && lastAssistantMsg && (
        <div className="shrink-0 bg-emerald-50 border-b border-emerald-200 px-4 sm:px-6 py-2 flex items-center justify-center gap-3 text-xs text-emerald-900">
          <span>Your browser paused automatic audio on load.</span>
          <button
            onClick={() => handlePlayAudio(lastAssistantMsg.id, lastAssistantMsg.content, session.mode === 'call')}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Enable Auto-Voice
          </button>
        </div>
      )}

      {/* Error banner */}
      {errorBanner && (
        <div className="shrink-0 bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900">
          <span className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span className="truncate sm:whitespace-normal">{errorBanner}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenSettings}
              className="font-semibold underline text-amber-950 whitespace-nowrap"
            >
              Edit Tunnel URL
            </button>
            <button onClick={() => setErrorBanner('')} aria-label="Dismiss alert">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content + Optional Vocab Side Drawer */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {session.mode === 'call' ? (
          /* CALL MODE STAGE */
          <div className="flex-1 flex flex-col items-center justify-between p-6 sm:p-10 bg-white overflow-y-auto">
            <div className="flex items-center gap-3 flex-wrap justify-center">
              <div className="text-xs font-medium text-neutral-500">
                {structuredQuestions && activeStructuredQuestion
                  ? `Question ${currentQuestionIndex + 1} of ${structuredQuestions.length} · ${activeStructuredQuestion.focusSkill}`
                  : `Voice Call · ${langMeta.name} (${profile.level}) · Tap any word below to save it`}
              </div>
              {structuredQuestions && hasNextQuestion && (
                <button
                  type="button"
                  onClick={() => advanceToStructuredQuestion(currentQuestionIndex + 1, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[11px] font-semibold"
                >
                  Next Q
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-col items-center text-center max-w-2xl my-auto py-4">
              <div className="relative">
                <TutorAvatar tutor={tutor} size="xl" />
                {speakingMsgId && (
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#4F46E5] text-white shadow">
                    {[0, 1, 2, 3].map((bar) => (
                      <span
                        key={bar}
                        className="w-1 h-3 bg-white rounded-full voice-bar"
                        style={{ animationDelay: `${bar * 0.14}s` }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <h2 className="mt-5 text-xl font-bold text-neutral-900">
                {tutor.name}{' '}
                <span className={`${scriptFont} font-normal text-neutral-500 text-base`}>
                  {tutor.nameHindi}
                </span>
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {sending
                  ? `Replying with ${tunnel.model}…`
                  : isListening
                    ? 'Listening… tap the send button when you are ready'
                    : speakingMsgId
                      ? handsFreeEnabled
                        ? 'Speaking… mic will open automatically when finished'
                        : 'Speaking…'
                      : 'Tap the mic to speak, then tap send when you are finished'}
              </p>

              {/* Latest spoken Hindi line */}
              {lastAssistantMsg && (
                <div className="mt-6 w-full bg-[#F7F8FC] border border-neutral-200 rounded-2xl p-5 text-left">
                  {renderClickableHindi(lastAssistantMsg.content, topic.title)}
                  {lastAssistantMsg.translation &&
                    (profile.showTranslationsUnderHindi || revealedTranslations[lastAssistantMsg.id]) && (
                      <p className="text-xs text-neutral-500 mt-2 border-t border-neutral-200 pt-2">
                        {lastAssistantMsg.translation}
                      </p>
                    )}
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      onClick={() => handlePlayAudio(lastAssistantMsg.id, lastAssistantMsg.content)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-[#4F46E5]"
                    >
                      {speakingMsgId === lastAssistantMsg.id ? (
                        <Square className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      {speakingMsgId === lastAssistantMsg.id ? 'Stop' : 'Replay'}
                    </button>
                    <button
                      onClick={() => {
                        if (lastAssistantMsg.translation) {
                          setRevealedTranslations((p) => ({
                            ...p,
                            [lastAssistantMsg.id]: !p[lastAssistantMsg.id],
                          }));
                        } else {
                          setRevealedTranslations((p) => ({ ...p, [lastAssistantMsg.id]: true }));
                          void handleTranslate(lastAssistantMsg);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-[#4F46E5]"
                    >
                      <Languages className="w-3.5 h-3.5" />
                      {lastAssistantMsg.translation &&
                      (profile.showTranslationsUnderHindi || revealedTranslations[lastAssistantMsg.id])
                        ? 'Hide English'
                        : 'Show English'}
                    </button>
                  </div>
                </div>
              )}

              {/* Live mic transcript preview */}
              {(isListening || callTranscript) && (
                <div className={`mt-4 w-full px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-sm ${scriptFont} text-blue-950`}>
                  {callTranscript || `${langMeta.sampleGreeting} (Speak in ${langMeta.name} now)`}
                </div>
              )}
            </div>

            {/* Call Controls */}
            <div className="flex items-center gap-4 pt-4">
              <button
                onClick={() => {
                  stopSpeaking();
                  setSpeakingMsgId(null);
                  toggleListening(true);
                }}
                className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 ${
                  isListening
                    ? 'bg-[#4F46E5] text-white ring-4 ring-[#FFE0DC]'
                    : 'bg-[#4F46E5] hover:bg-[#4338CA] text-white'
                }`}
                aria-label={isListening ? 'Send spoken message' : 'Start speaking'}
              >
                {isListening ? <Send className="w-6 h-6" /> : <Mic className="w-7 h-7" />}
              </button>
              {isListening && (
                <button
                  onClick={() => {
                    clearVoiceTimers();
                    manualStopRef.current = true;
                    liveTranscriptRef.current = '';
                    recognitionRef.current?.stop();
                    recognitionRef.current = null;
                    setIsListening(false);
                    setCallTranscript('');
                  }}
                  className="px-4 py-3 rounded-full border border-neutral-300 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  Pause Mic
                </button>
              )}
              <button
                onClick={() => {
                  clearVoiceTimers();
                  manualStopRef.current = true;
                  recognitionRef.current?.stop();
                  setIsListening(false);
                  onUpdateSession({ ...sessionRef.current, mode: 'chat' });
                }}
                className="px-4 py-3 rounded-full border border-neutral-300 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Switch to Text
              </button>
            </div>
          </div>
        ) : (
          /* CHAT & TEACHING MODE STREAM */
          <div className="flex-1 flex flex-col min-w-0">
            {/* Pinned Structured Question Card (app-controlled so Gemma only grades & chats) */}
            {structuredQuestions && activeStructuredQuestion && (
              <div className="shrink-0 bg-white border-b border-neutral-200 px-4 sm:px-6 py-3.5">
                <div className="max-w-4xl mx-auto space-y-2">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-[#4F46E5] bg-[#EEF2FF] px-2 py-0.5 rounded-md whitespace-nowrap">
                        Question {currentQuestionIndex + 1} of {structuredQuestions.length}
                      </span>
                      <span className="text-[11px] font-medium text-neutral-500 truncate">
                        {activeStructuredQuestion.focusSkill}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handlePlayAudio(
                            `card_q_${currentQuestionIndex}`,
                            activeStructuredQuestion.hindi
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50"
                        title="Hear this question"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Listen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowQuestionEnglish((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50"
                      >
                        <Languages className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          {showQuestionEnglish ? 'Hide EN' : 'English'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={currentQuestionIndex === 0}
                        onClick={() => advanceToStructuredQuestion(currentQuestionIndex - 1, false)}
                        className="w-7 h-7 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-50 disabled:opacity-35"
                        title="Previous question"
                        aria-label="Previous question"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      {hasNextQuestion ? (
                        <button
                          type="button"
                          onClick={() => advanceToStructuredQuestion(currentQuestionIndex + 1, true)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[11px] font-semibold"
                        >
                          Next Q
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleGenerateReport(false)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[11px] font-semibold"
                        >
                          Finish
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Step progress dots */}
                  <div className="flex items-center gap-1.5">
                    {structuredQuestions.map((q, idx) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => advanceToStructuredQuestion(idx, true)}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === currentQuestionIndex
                            ? 'w-7 bg-[#4F46E5]'
                            : idx < currentQuestionIndex
                              ? 'w-4 bg-emerald-500'
                              : 'w-4 bg-neutral-200 hover:bg-neutral-300'
                        }`}
                        title={`Go to Question ${idx + 1}: ${q.focusSkill}`}
                        aria-label={`Go to Question ${idx + 1}`}
                      />
                    ))}
                  </div>

                  <div className="text-[14px] text-neutral-900 leading-snug">
                    <HoverHindiText
                      text={activeStructuredQuestion.hindi}
                      sourceLabel={`${topic.title} — Q${currentQuestionIndex + 1}`}
                      tunnel={tunnel}
                      vocab={vocab}
                      language={activeLanguage}
                      level={profile.level}
                      onClickWord={onLookupWord}
                      hoverDelayMs={0}
                    />
                  </div>
                  {(showQuestionEnglish || profile.showTranslationsUnderHindi) && (
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      {activeStructuredQuestion.english}
                    </p>
                  )}
                  <p className="text-[11px] text-amber-800 bg-amber-50/80 border border-amber-200/70 rounded-lg px-2.5 py-1.5">
                    <span className="font-semibold">Tip:</span> {activeStructuredQuestion.targetHint}
                  </p>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-5 max-w-4xl w-full mx-auto">
              {/* Quiet scenario briefing strip */}
              {!structuredQuestions && (
                <div className="text-center pb-2">
                  <div className="inline-block px-3.5 py-1.5 rounded-full bg-white border border-neutral-200 text-xs text-neutral-600">
                    {session.mode === 'teaching'
                      ? `Teaching Mode · ${profile.level} ${langMeta.name} · ${profile.autoPlayAudio ? 'Auto-voice on' : 'Voice muted'} · Hover any word for its meaning`
                      : `Conversation Mode · ${profile.level} ${langMeta.name} · ${profile.autoPlayAudio ? 'Auto-voice on' : 'Voice muted'} · Hover any word for its meaning`}
                  </div>
                </div>
              )}

              {session.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`flex items-end gap-2.5 max-w-[90%] sm:max-w-[78%] ${
                      msg.role === 'user' ? 'flex-row-reverse' : ''
                    }`}
                  >
                    {msg.role === 'assistant' && <TutorAvatar tutor={tutor} size="sm" />}
                    <div
                      className={`rounded-2xl px-4 py-3 ${
                        msg.role === 'user'
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-white border border-neutral-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                      }`}
                    >
                      {msg.role === 'assistant' ? (
                        renderClickableHindi(msg.content, topic.title)
                      ) : (
                        <div className={`${scriptFont} text-[15px] leading-relaxed`}>{msg.content}</div>
                      )}

                      {msg.translation &&
                        (profile.showTranslationsUnderHindi || revealedTranslations[msg.id]) && (
                          <div
                            className={`mt-2 pt-2 border-t text-xs leading-relaxed ${
                              msg.role === 'user'
                                ? 'border-white/15 text-neutral-300'
                                : 'border-neutral-100 text-neutral-500'
                            }`}
                          >
                            {msg.translation}
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Message action row */}
                  {msg.role === 'assistant' && (
                    <div className="mt-1.5 ml-10 flex items-center flex-wrap gap-3 text-[12px] text-neutral-500">
                      <button
                        onClick={() => handlePlayAudio(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 hover:text-[#4F46E5] transition-colors"
                      >
                        {speakingMsgId === msg.id ? (
                          <Square className="w-3.5 h-3.5 fill-current text-[#4F46E5]" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{speakingMsgId === msg.id ? 'Stop' : 'Listen'}</span>
                      </button>
                      <button
                        onClick={() => {
                          if (msg.translation) {
                            setRevealedTranslations((p) => ({
                              ...p,
                              [msg.id]: !(profile.showTranslationsUnderHindi ? p[msg.id] !== false : p[msg.id]),
                            }));
                            if (profile.showTranslationsUnderHindi) {
                              onUpdateProfile({ ...profile, showTranslationsUnderHindi: false });
                            }
                          } else {
                            setRevealedTranslations((p) => ({ ...p, [msg.id]: true }));
                            void handleTranslate(msg);
                          }
                        }}
                        disabled={translatingIds[msg.id]}
                        className="inline-flex items-center gap-1 hover:text-[#4F46E5] transition-colors"
                      >
                        {translatingIds[msg.id] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Languages className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {msg.translation &&
                          (profile.showTranslationsUnderHindi || revealedTranslations[msg.id])
                            ? 'Hide English'
                            : 'Show English'}
                        </span>
                      </button>
                      {profile.showAiThinking && msg.thinking && (
                        <button
                          onClick={() =>
                            setExpandedThinking((p) => ({ ...p, [msg.id]: !p[msg.id] }))
                          }
                          className="inline-flex items-center gap-1 hover:text-neutral-800 transition-colors"
                        >
                          {expandedThinking[msg.id] ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          <span>AI Thought</span>
                        </button>
                      )}
                      {msg.latencyMs && (
                        <span className="text-[11px] text-neutral-400 tabular-nums">
                          {(msg.latencyMs / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>
                  )}

                  {/* Collapsible Reasoning Thinking Block */}
                  {profile.showAiThinking && msg.thinking && expandedThinking[msg.id] && (
                    <div className="mt-2 ml-10 max-w-[78%] rounded-xl bg-neutral-100 border border-neutral-200 px-3.5 py-2.5 text-xs text-neutral-600 font-mono whitespace-pre-wrap">
                      {msg.thinking}
                    </div>
                  )}

                  {/* Inline Correction Card for user messages */}
                  {msg.role === 'user' && msg.correctionLoading && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-neutral-500">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Checking {langMeta.name} grammar…
                    </div>
                  )}
                  {msg.role === 'user' && msg.correction && (
                    <div
                      className={`mt-2 max-w-[85%] sm:max-w-[74%] rounded-xl px-3.5 py-2.5 text-xs border ${
                        msg.correction.onTopic === false
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : msg.correction.hasError
                            ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {typeof msg.correction.score === 'number' ? (
                            <Award className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {typeof msg.correction.score === 'number'
                              ? `${msg.correction.score}/5 · ${msg.correction.verdict || 'Graded'}`
                              : msg.correction.grammarTag}
                          </span>
                          {typeof msg.correction.score === 'number' && (
                            <span className="font-normal opacity-80">
                              · {msg.correction.grammarTag}
                            </span>
                          )}
                        </div>
                        {msg.correction.onTopic === false && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-red-100 text-red-800">
                            Off-topic
                          </span>
                        )}
                      </div>
                      {msg.correction.focusChecks && msg.correction.focusChecks.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                          {msg.correction.focusChecks.map((fc, fcIdx) => (
                            <div
                              key={fcIdx}
                              className="rounded-lg bg-white/75 border border-black/10 px-2.5 py-1.5 text-[11px] leading-snug"
                            >
                              <div className={`${scriptFont} flex items-center gap-1.5 flex-wrap`}>
                                <span className="line-through text-red-700/80">{fc.original}</span>
                                <span className="text-neutral-400">→</span>
                                <span className="font-semibold text-emerald-800">{fc.better}</span>
                              </div>
                              {fc.reason && (
                                <div className="text-neutral-600 mt-0.5">{fc.reason}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      {msg.correction.hasError && (
                        <div className={`mt-1.5 ${scriptFont} text-sm font-semibold text-neutral-900`}>
                          {msg.correction.corrected}
                        </div>
                      )}
                      <p className="mt-1 leading-relaxed">{msg.correction.explanation}</p>
                      {structuredQuestions &&
                        hasNextQuestion &&
                        typeof msg.correction.score === 'number' && (
                          <div className="mt-2 pt-2 border-t border-black/5 flex items-center justify-between gap-2">
                            <span className="text-[11px] opacity-75">
                              Ready to continue or reply to keep chatting?
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                advanceToStructuredQuestion(currentQuestionIndex + 1, true)
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-900 hover:text-[#4F46E5] whitespace-nowrap"
                            >
                              Next Question
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="flex items-center gap-2.5">
                  <TutorAvatar tutor={tutor} size="sm" />
                  <div className="bg-white border border-neutral-200 rounded-2xl px-4 py-3 text-xs text-neutral-500 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F46E5]" />
                    {tutor.name} is replying…
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Composer Bar */}
            <div className="shrink-0 bg-white border-t border-neutral-200 px-3 sm:px-6 pt-2.5 sm:pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <div className="max-w-4xl mx-auto flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                  <div className="flex items-center gap-2">
                    {structuredQuestions && (
                      <div className="inline-flex items-center bg-neutral-100 p-0.5 rounded-lg">
                        <button
                          type="button"
                          onClick={() => setReplyIntent('grade')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                            replyIntent === 'grade'
                              ? 'bg-white text-neutral-900 shadow-sm'
                              : 'text-neutral-600 hover:text-neutral-900'
                          }`}
                        >
                          Grade Answer
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyIntent('chat')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                            replyIntent === 'chat'
                              ? 'bg-white text-neutral-900 shadow-sm'
                              : 'text-neutral-600 hover:text-neutral-900'
                          }`}
                        >
                          Chat / Ask Tutor
                        </button>
                      </div>
                    )}
                    <button
                      onClick={handleGetHint}
                      disabled={hintLoading || sending}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
                    >
                      {hintLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                      )}
                      <span>Stuck? Suggest a reply</span>
                    </button>
                    {input.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          recognitionRef.current?.discardInFlight();
                          inputRef.current = '';
                          speechBaseTextRef.current = '';
                          liveTranscriptRef.current = '';
                          setInput('');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 transition-colors"
                        title="Clear message box"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendMessage();
                  }}
                  className="flex items-end gap-2"
                >
                  <button
                    type="button"
                    onClick={() => toggleListening(false)}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isListening
                        ? 'bg-[#4F46E5] text-white'
                        : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                    }`}
                    aria-label={isListening ? 'Stop voice input' : `Speak in ${langMeta.name}`}
                  >
                    {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                  <textarea
                    rows={1}
                    value={input}
                    onChange={(e) => {
                      const edited = e.target.value;
                      // User manual edits always win — discard any in-flight speech result so old misheard words never revert
                      if (recognitionRef.current) {
                        recognitionRef.current.discardInFlight();
                      }
                      inputRef.current = edited;
                      speechBaseTextRef.current = edited;
                      liveTranscriptRef.current = edited;
                      setInput(edited);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendMessage();
                      }
                    }}
                    placeholder={
                      isListening
                        ? langMeta.micListeningLabel
                        : structuredQuestions && replyIntent === 'grade'
                          ? `Answer Question ${currentQuestionIndex + 1} in ${langMeta.name}…`
                          : structuredQuestions
                            ? 'Ask a doubt or chat with the tutor about this question…'
                            : langMeta.placeholderUserInput
                    }
                    className={`flex-1 min-w-0 resize-none px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5] text-[16px] sm:text-sm ${scriptFont} leading-snug max-h-32`}
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || sending}
                    className="w-11 h-11 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Right Key Vocab Drawer (inline sidebar on PC lg+, bottom sheet on phone / slide-over on tablet) */}
        {vocabDrawerOpen && (
          <>
            {/* Mobile & Tablet overlay sheet */}
            <div className="lg:hidden fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end">
              <div
                className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
                onClick={() => setVocabDrawerOpen(false)}
                aria-hidden="true"
              />
              <aside className="relative z-10 w-full sm:w-80 max-h-[75dvh] sm:max-h-none bg-white rounded-t-3xl sm:rounded-none sm:border-l border-neutral-200 shadow-2xl overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-neutral-900">Topic Vocabulary</h3>
                  <button
                    onClick={() => setVocabDrawerOpen(false)}
                    className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center"
                    aria-label="Close vocabulary"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-neutral-500 mb-3">
                  Tap any phrase to insert it into your reply, or tap the speaker to hear it.
                </p>
                {topic.keyVocab.length === 0 ? (
                  <p className="text-xs text-neutral-400">
                    Tap any {langMeta.name} word in the chat to look it up and save to flashcards!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {topic.keyVocab.map((v, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            onClick={() => {
                              setInput((prev) => (prev ? `${prev} ${v.hindi}` : v.hindi));
                              setVocabDrawerOpen(false);
                            }}
                            className={`${scriptFont} text-[15px] font-semibold text-neutral-900 hover:text-[#4F46E5] text-left`}
                          >
                            {v.hindi}
                          </button>
                          <button
                            onClick={() =>
                              speakText(v.hindi, {
                                lang: langMeta.speechLocale,
                                rate: profile.speechRate,
                                preferredVoiceName: profile.preferredVoiceName,
                              })
                            }
                            className="p-1.5 rounded-lg text-neutral-500 hover:text-[#4F46E5] hover:bg-white"
                            aria-label={`Hear ${v.hindi}`}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-[11px] text-neutral-500">{v.romanized}</div>
                        <div className="text-xs text-neutral-700">{v.english}</div>
                      </div>
                    ))}
                  </div>
                )}
              </aside>
            </div>

            {/* PC Desktop inline sidebar */}
            <aside className="w-72 border-l border-neutral-200 bg-white overflow-y-auto p-4 shrink-0 hidden lg:block">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-neutral-900">Topic Vocabulary</h3>
                <button
                  onClick={() => setVocabDrawerOpen(false)}
                  className="text-neutral-400 hover:text-neutral-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-neutral-500 mb-3">
                Try weaving these {profile.level} phrases into your answers. Click any phrase to insert or hear it.
              </p>
              {topic.keyVocab.length === 0 ? (
                <p className="text-xs text-neutral-400">
                  Click any {langMeta.name} word in the chat to look it up and save to flashcards!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {topic.keyVocab.map((v, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => setInput((prev) => (prev ? `${prev} ${v.hindi}` : v.hindi))}
                          className={`${scriptFont} text-[15px] font-semibold text-neutral-900 hover:text-[#4F46E5] text-left`}
                        >
                          {v.hindi}
                        </button>
                        <button
                          onClick={() =>
                            speakText(v.hindi, {
                              lang: langMeta.speechLocale,
                              rate: profile.speechRate,
                              preferredVoiceName: profile.preferredVoiceName,
                            })
                          }
                          className="text-neutral-500 hover:text-[#4F46E5]"
                          aria-label={`Hear ${v.hindi}`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-[11px] text-neutral-500">{v.romanized}</div>
                      <div className="text-xs text-neutral-700">{v.english}</div>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </>
        )}
      </div>

      {/* Post-Chat Feedback Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#4F46E5]" />
                <h3 className="text-lg font-bold text-neutral-900">
                  {langMeta.name} Feedback Report ({profile.level})
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                {session.report && !reportLoading && (
                  <button
                    type="button"
                    onClick={() => void handleGenerateReport(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-neutral-600 hover:bg-neutral-100 transition-colors"
                    title="Re-analyze all messages in this conversation"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                )}
                <button
                  onClick={() => setShowReportModal(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {reportLoading ? (
                <div className="py-12 flex flex-col items-center gap-3 text-sm text-neutral-600">
                  <Loader2 className="w-6 h-6 animate-spin text-[#4F46E5]" />
                  <span>Analyzing every {langMeta.name} message you wrote…</span>
                </div>
              ) : reportError ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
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
                      onClick={() => void handleGenerateReport(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Try Again
                    </button>
                  </div>
                </div>
              ) : session.report ? (
                <>
                  <div className="p-4 rounded-2xl bg-[#EEF2FF] border border-indigo-200">
                    <div className="text-xs font-semibold text-[#4F46E5]">
                      Level Check: {session.report.b1LevelCheck}
                    </div>
                    <p className="text-sm text-neutral-800 mt-1 leading-relaxed">
                      {session.report.overallSummary}
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-xs font-bold text-emerald-700 mb-2">What You Did Well</h4>
                      <ul className="space-y-1.5 text-xs text-neutral-700">
                        {session.report.strengths.map((s, i) => (
                          <li key={i} className="leading-relaxed">• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-amber-700 mb-2">Focus Areas</h4>
                      <ul className="space-y-1.5 text-xs text-neutral-700">
                        {session.report.focusAreas.map((f, i) => (
                          <li key={i} className="leading-relaxed">• {f}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {session.report.keyMistakes?.length > 0 ? (
                    <div>
                      <h4 className="text-xs font-bold text-neutral-900 mb-2">
                        Exact Mistakes &amp; Corrections ({session.report.keyMistakes.length})
                      </h4>
                      <div className="space-y-2.5">
                        {session.report.keyMistakes.map((km, i) => (
                          <div
                            key={i}
                            className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs"
                          >
                            <div className={`text-rose-700 line-through ${scriptFont}`}>
                              {km.original}
                            </div>
                            <div className={`text-emerald-700 font-semibold ${scriptFont} mt-1`}>
                              {km.better}
                            </div>
                            <div className="text-neutral-600 mt-1.5 leading-relaxed">{km.why}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      No grammar or phrasing errors were flagged in your messages for {profile.level}.
                    </div>
                  )}

                  {session.report.suggestedDrills?.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-indigo-800 mb-2">Recommended Practice Drills</h4>
                      <ul className="space-y-1.5 text-xs text-neutral-700 bg-neutral-50 border border-neutral-200 rounded-xl p-3.5">
                        {session.report.suggestedDrills.map((d, i) => (
                          <li key={i} className="leading-relaxed">• {d}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-6 text-center space-y-2">
                  <p className="text-sm font-medium text-neutral-800">
                    Session marked complete and saved to History!
                  </p>
                  <p className="text-xs text-neutral-500">
                    Your {langMeta.name} ({profile.level}) practice is saved locally and synced to your separate database when signed in.
                  </p>
                </div>
              )}
            </div>
            <div className="px-6 py-3.5 bg-neutral-50 border-t border-neutral-100 flex justify-end gap-2">
              <button
                onClick={() => {
                  setBonusChatUnlocked(true);
                  setShowReportModal(false);
                }}
                className="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 hover:bg-neutral-200/70"
              >
                Keep Chatting
              </button>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  onBack();
                }}
                className="px-5 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-semibold"
              >
                Back to My Path
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
