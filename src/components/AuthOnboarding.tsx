import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Lock,
  User as UserIcon,
  X,
  AlertCircle,
  CheckCircle2,
  Compass,
  Clock,
  GraduationCap,
  Volume2,
  Square,
  Sparkles,
  Calendar,
  MapPin,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import type {
  CefrLevel,
  LanguageId,
  LearnerProfile,
  LearningGoal,
  PracticeFrequency,
  SessionLength,
} from '../types';
import {
  CEFR_ORDER,
  CEFR_PROFILES,
  LANGUAGE_LIST,
  getLanguageMeta,
} from '../data/languages';
import { getTopicsForLanguage, getTutorsForLanguage } from '../data/multilangCurriculum';
import { auth, googleProvider } from '../firebase';
import { LanguageFlag, TutorAvatar } from './Icons';
import { speakText, stopSpeaking, unlockSpeechSynthesis } from '../utils/speech';

export interface SetupSelection {
  name: string;
  language: LanguageId;
  level: CefrLevel;
  goal: LearningGoal;
  frequency: PracticeFrequency;
  sessionLength: SessionLength;
  tutorId: string;
  startFirstLesson?: boolean;
}

interface AuthOnboardingProps {
  mode: 'fullscreen' | 'modal';
  initialStep?: 'auth' | 'setup';
  initialAuthTab?: 'signup' | 'login';
  profile: LearnerProfile;
  authUser: User | null;
  onCompleteSetup: (selection: SetupSelection) => void;
  onExistingUserSignedIn?: () => void;
  onClose?: () => void;
}

type OnboardingStep = 'auth' | 'language' | 'level' | 'plan';

interface LanguagePersonalizationTheme {
  headline: string;
  subtitle: string;
  highlights: [string, string, string];
  sampleEnglish: string;
  scriptTip: string;
}

const LANGUAGE_PERSONALIZATION: Record<LanguageId, LanguagePersonalizationTheme> = {
  hindi: {
    headline: 'नमस्ते! Speak Hindi from everyday Delhi cafés to confident B2 fluency.',
    subtitle:
      'Start with 20 structured A1–A2 steps, toggle Devanagari and Romanized Hinglish anytime, and practice live with Ananya & Rohan.',
    highlights: [
      '20 beginner-friendly A1–A2 steps before intermediate B1 roleplays',
      'Devanagari script with instant Romanized Hinglish & word lookup',
      'STAMP & CEFR oral readiness across Delhi, Jaipur & Mumbai scenarios',
    ],
    sampleEnglish: 'Hello! Today we will practice speaking Hindi together.',
    scriptTip: 'Devanagari + Romanized Hinglish guides on every turn',
  },
  spanish: {
    headline: '¡Hola! Speak Spanish from Madrid cafés to confident everyday fluency.',
    subtitle:
      'Build real conversational rhythm across Spain and Latin America — from day-one greetings to past stories and DELE speaking prep.',
    highlights: [
      '50 step-by-step A1–A2 foundations inside a 100-lesson CEFR roadmap',
      'Natural Spain & Latin American phrasing tuned live to your CEFR level',
      'DELE-aligned speaking tasks, voice calls & smart flashcards',
    ],
    sampleEnglish: 'Hello! Today we are going to practice Spanish step by step.',
    scriptTip: 'Audio pacing scales smoothly from slow A1 to natural B2',
  },
  french: {
    headline: 'Bonjour ! Speak French from Parisian bakeries to fluent B2 discussions.',
    subtitle:
      'Master polite register, natural liaison, and everyday rhythm — guiding you gently from your first bonjour to confident DELF debates.',
    highlights: [
      '50 gentle A1–A2 lessons covering cafés, directions & daily routines',
      'Tutor feedback on tu vs. vous politeness, gender & natural phrasing',
      'DELF-style oral prompts, voice practice & curated listening stories',
    ],
    sampleEnglish: 'Hello! Today we are going to practice French together.',
    scriptTip: 'Gentle coaching on tu/vous register & natural liaison',
  },
  russian: {
    headline: 'Привет! Speak Russian clearly from Cyrillic basics to fluent conversation.',
    subtitle:
      'Demystify Cyrillic step by step with stressed-vowel guidance, warm Moscow & St. Petersburg tutors, and TORFL speaking practice.',
    highlights: [
      'Cyrillic words paired with clear Romanized pronunciation from Step 1',
      '50 beginner-to-elementary tracks before 50 B1–B2 intermediate & mastery lessons',
      'TORFL-ready roleplays, voice calls & spaced-repetition flashcards',
    ],
    sampleEnglish: 'Hello! Today we will practice speaking Russian together.',
    scriptTip: 'Cyrillic phrases include Romanized stress & audio playback',
  },
  japanese: {
    headline: 'こんにちは！Speak natural Japanese from polite basics to JLPT fluency.',
    subtitle:
      'Start comfortably with Romaji + Kana support, build polite です/ます confidence, and grow into Tokyo cafés, travel, and B2 nuance.',
    highlights: [
      'Japanese script paired with Romaji reading help across 100 lessons',
      'Polite vs. casual register coaching tailored for A1 through B2',
      'JLPT oral prep, pitch-friendly voice playback & cultural stories',
    ],
    sampleEnglish: 'Hello! Today let us practice speaking Japanese together.',
    scriptTip: 'Japanese script paired with Romaji so you can speak right away',
  },
  chinese: {
    headline: '你好！Build confident Mandarin tones from day one to HSK fluency.',
    subtitle:
      'Hear clear four-tone pronunciation paired with Pinyin and Hanzi characters, moving smoothly from tea-house greetings to B2 discussions.',
    highlights: [
      'Hanzi characters always paired with clear tone-marked Pinyin support',
      '50 A1–A2 starter lessons inside a full 100-step HSK-ready path',
      'HSK-aligned conversation drills, tone audio & vocabulary flashcards',
    ],
    sampleEnglish: 'Hello! Today let us practice speaking Mandarin together.',
    scriptTip: 'Paired Hanzi & tone-marked Pinyin help you nail tones fast',
  },
  german: {
    headline: 'Hallo! Speak German naturally from Berlin cafés to confident B2 debates.',
    subtitle:
      'Tackle everyday phrases, word order, and polite Sie/du register through practical Berlin & Munich roleplays matched to your level.',
    highlights: [
      '50 structured A1–A2 steps before 50 B1–B2 clauses, careers & debates',
      'Gentle coaching on articles (der/die/das) and verb placement',
      'Goethe-aligned speaking practice, live calls & listening transcripts',
    ],
    sampleEnglish: 'Hello! Today we are practicing German together step by step.',
    scriptTip: 'Practical coaching on word order, articles & Sie/du register',
  },
  italian: {
    headline: 'Ciao! Speak Italian from lively piazzas to expressive B2 storytelling.',
    subtitle:
      'Pick up natural melody, everyday expressions, and confident conversation from Florence espresso bars to CILS oral mastery.',
    highlights: [
      '50 warm A1–A2 beginner lessons inside a 100-step CILS-aligned roadmap',
      'Live AI phrasing adapts cleanly across A1, A2, B1, and B2',
      'CILS speaking prep, expressive audio playback & story immersion',
    ],
    sampleEnglish: 'Hello! Today we practice Italian together step by step.',
    scriptTip: 'Expressive audio slows down on A1–A2 for effortless shadowing',
  },
};

const SESSION_LENGTH_CHOICES: Array<{ id: SessionLength; label: string; hint: string }> = [
  { id: '5 mins', label: '5 mins / day', hint: 'Quick warm-up' },
  { id: '10 mins', label: '10 mins / day', hint: 'Light habit' },
  { id: '15 mins', label: '15 mins / day', hint: 'Steady progress' },
  { id: '30 mins or more', label: '30+ mins / day', hint: 'Deep fluency' },
];

const FREQUENCY_CHOICES: Array<{ id: PracticeFrequency; title: string; subtitle: string }> = [
  { id: 'Daily (5-7 days/week)', title: 'Daily', subtitle: '5–7 days / week' },
  { id: 'Every other day', title: 'Regular', subtitle: 'Every other day' },
  { id: '1-2 times per week', title: 'Relaxed', subtitle: '1–2 days / week' },
];

function getFriendlyAuthError(err: unknown): { message: string; setupHint?: string } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  const rawMsg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';

  switch (code) {
    case 'auth/operation-not-allowed':
      return {
        message: 'Email & password sign-in is not turned on yet for this project.',
        setupHint:
          'You can sign in right away with Continue with Google. To turn on email/password later, open Firebase Console → Authentication → Sign-in method → enable Email/Password.',
      };
    case 'auth/email-already-in-use':
      return { message: 'An account with that email already exists. Try switching to Log In.' };
    case 'auth/invalid-email':
      return { message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return { message: 'Password must be at least 6 characters long.' };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { message: 'Incorrect email or password. Please check and try again.' };
    case 'auth/too-many-requests':
      return { message: 'Too many attempts. Please wait a minute and try again.' };
    case 'auth/popup-closed-by-user':
      return { message: 'Sign-in window was closed before finishing.' };
    case 'auth/popup-blocked':
      return { message: 'Pop-up was blocked by your browser. Allow pop-ups and try again.' };
    default:
      return { message: rawMsg };
  }
}

export function AuthOnboarding({
  mode,
  initialStep = 'auth',
  initialAuthTab = 'signup',
  profile,
  authUser,
  onCompleteSetup,
  onExistingUserSignedIn,
  onClose,
}: AuthOnboardingProps) {
  const startStep: OnboardingStep =
    initialStep === 'setup' || Boolean(authUser) ? 'language' : 'auth';
  const [step, setStep] = useState<OnboardingStep>(startStep);
  const [authTab, setAuthTab] = useState<'signup' | 'login'>(initialAuthTab);

  useEffect(() => {
    if (authUser && step === 'auth' && !(mode === 'modal' && authTab === 'login')) {
      setStep('language');
    }
  }, [authUser, step, mode, authTab]);
  const [fullName, setFullName] = useState(
    authUser?.displayName || profile.name || ''
  );
  const [email, setEmail] = useState(authUser?.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authHint, setAuthHint] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const [hasChosenLanguage, setHasChosenLanguage] = useState<boolean>(
    initialStep === 'setup' || Boolean(profile.onboardingCompleted)
  );
  const [isPlayingSample, setIsPlayingSample] = useState(false);

  const [selectedLang, setSelectedLang] = useState<LanguageId>(profile.activeLanguage || 'hindi');
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(
    profile.onboardingCompleted ? profile.level : 'A1'
  );
  const [selectedGoal, setSelectedGoal] = useState<LearningGoal>(profile.goal || 'Travel');
  const [selectedLength, setSelectedLength] = useState<SessionLength>(
    profile.sessionLength || '15 mins'
  );
  const [selectedFrequency, setSelectedFrequency] = useState<PracticeFrequency>(
    profile.frequency || 'Daily (5-7 days/week)'
  );
  const langTutors = getTutorsForLanguage(selectedLang);
  const [selectedTutorId, setSelectedTutorId] = useState<string>(
    profile.languageTutors?.[selectedLang] || langTutors[0]?.id || 'ananya'
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const langMeta = getLanguageMeta(selectedLang);
  const langTheme = LANGUAGE_PERSONALIZATION[selectedLang];
  const activeTutor = langTutors.find((t) => t.id === selectedTutorId) || langTutors[0];

  const langPathTopics = useMemo(
    () =>
      getTopicsForLanguage(selectedLang)
        .filter((t) => typeof t.pathOrder === 'number')
        .sort((a, b) => (a.pathOrder ?? 0) - (b.pathOrder ?? 0)),
    [selectedLang]
  );

  const langStepCount = langPathTopics.length;
  const beginnerCount = langPathTopics.filter(
    (t) => t.level === 'A1' || t.level === 'A2'
  ).length;

  const firstTopicByLevel = useMemo(() => {
    const map = {} as Record<
      CefrLevel,
      { topic: (typeof langPathTopics)[number] | null; stepNumber: number; count: number }
    >;
    CEFR_ORDER.forEach((lvl) => {
      const idx = langPathTopics.findIndex((t) => t.level === lvl);
      const count = langPathTopics.filter((t) => t.level === lvl).length;
      map[lvl] = {
        topic: idx >= 0 ? langPathTopics[idx] : langPathTopics[0] || null,
        stepNumber: idx >= 0 ? idx + 1 : 1,
        count,
      };
    });
    return map;
  }, [langPathTopics]);

  const activeStartInfo = firstTopicByLevel[selectedLevel];
  const starterTopic = activeStartInfo?.topic || null;

  const goalOptions = useMemo<Array<{ id: LearningGoal; label: string; desc: string }>>(
    () => [
      { id: 'Travel', label: 'Travel', desc: 'Cafés, stations & hotels' },
      { id: 'Work / Career', label: 'Work & Career', desc: 'Meetings & interviews' },
      {
        id: 'Exams / Study',
        label: 'Exams & Study',
        desc: `${langMeta.examName} readiness`,
      },
      { id: 'Family / Friends', label: 'Family & Friends', desc: 'Daily warm chats' },
      { id: 'Living abroad / integration', label: 'Living Abroad', desc: 'Errands & local life' },
      { id: 'Fun / Personal Interest', label: 'Personal Interest', desc: 'Culture, film & stories' },
    ],
    [langMeta.examName]
  );

  const handleLanguagePick = (lang: LanguageId) => {
    stopSpeaking();
    setIsPlayingSample(false);
    setHasChosenLanguage(true);
    setSelectedLang(lang);
    const nextTutors = getTutorsForLanguage(lang);
    const preferred = profile.languageTutors?.[lang];
    const match = nextTutors.find((t) => t.id === preferred) || nextTutors[0];
    if (match) setSelectedTutorId(match.id);
  };

  const handlePlaySample = () => {
    if (isPlayingSample) {
      stopSpeaking();
      setIsPlayingSample(false);
      return;
    }
    unlockSpeechSynthesis();
    const ok = speakText(langMeta.sampleVoiceLine, {
      lang: langMeta.speechLocale,
      rate: CEFR_PROFILES[selectedLevel].speechRateHint,
      onStart: () => setIsPlayingSample(true),
      onEnd: () => setIsPlayingSample(false),
      onError: () => setIsPlayingSample(false),
    });
    if (!ok) setIsPlayingSample(false);
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setAuthHint(null);
    setInfoNotice(null);
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.displayName && !fullName.trim()) {
        setFullName(cred.user.displayName);
      }
      if (!profile.name && fullName.trim()) {
        onCompleteSetup({
          name: fullName.trim(),
          language: selectedLang,
          level: selectedLevel,
          goal: selectedGoal,
          frequency: selectedFrequency,
          sessionLength: selectedLength,
          tutorId: selectedTutorId,
        });
        return;
      }
      if (mode === 'modal' && authTab === 'login') {
        onExistingUserSignedIn?.();
        onClose?.();
        return;
      }
      setStep('language');
    } catch (err) {
      const parsed = getFriendlyAuthError(err);
      setAuthError(parsed.message);
      setAuthHint(parsed.setupHint || null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthHint(null);
    setInfoNotice(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('Please enter your email address.');
      return;
    }
    if (!password || password.length < 6) {
      setAuthError('Please enter a password of at least 6 characters.');
      return;
    }

    if (authTab === 'signup') {
      if (!fullName.trim()) {
        setAuthError('Please enter your name so tutors can greet you.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (authTab === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const cleanName = fullName.trim();
        setInfoNotice(
          'Account created! Choose your language, level, and practice plan below.'
        );
        setStep('language');
        // Run profile displayName update and verification email asynchronously so they never block setup
        if (cleanName) {
          void updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
        }
        void sendEmailVerification(cred.user)
          .then(() => {
            setInfoNotice(
              'Account created! A verification link was sent to your email for cross-device cloud sync.'
            );
          })
          .catch(() => {});
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        if (mode === 'modal') {
          onExistingUserSignedIn?.();
          onClose?.();
          return;
        }
        setStep('language');
      }
    } catch (err) {
      const parsed = getFriendlyAuthError(err);
      setAuthError(parsed.message);
      setAuthHint(parsed.setupHint || null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    setAuthError(null);
    setAuthHint(null);
    setInfoNotice(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('Enter your email address first, then click Forgot password.');
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfoNotice(`Password reset link sent to ${cleanEmail}. Check your inbox.`);
    } catch (err) {
      const parsed = getFriendlyAuthError(err);
      setAuthError(parsed.message);
      setAuthHint(parsed.setupHint || null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishSetup = (startFirstLesson: boolean) => {
    stopSpeaking();
    onCompleteSetup({
      name: fullName.trim() || authUser?.displayName || profile.name || '',
      language: selectedLang,
      level: selectedLevel,
      goal: selectedGoal,
      frequency: selectedFrequency,
      sessionLength: selectedLength,
      tutorId: activeTutor?.id || langTutors[0]?.id || 'ananya',
      startFirstLesson,
    });
  };

  const wizardSteps: Array<{ id: OnboardingStep; label: string }> =
    initialStep === 'setup'
      ? [
          { id: 'language', label: '01. Language' },
          { id: 'level', label: '02. Level' },
          { id: 'plan', label: '03. Practice Plan' },
        ]
      : [
          { id: 'auth', label: '01. Account' },
          { id: 'language', label: '02. Language' },
          { id: 'level', label: '03. Level' },
          { id: 'plan', label: '04. Practice Plan' },
        ];

  const showLanguagePersonalization = hasChosenLanguage || step !== 'auth';

  const cardBody = (
    <div
      className={`w-full bg-white ${
        mode === 'fullscreen'
          ? 'min-h-screen grid grid-cols-1 lg:grid-cols-12'
          : 'rounded-3xl border border-slate-200 shadow-2xl max-w-5xl max-h-[92vh] overflow-y-auto grid grid-cols-1 lg:grid-cols-12'
      }`}
    >
      {/* Left Editorial Hero Column — dynamically personalizes once a language is chosen */}
      <aside className="relative lg:col-span-5 bg-[#0F172A] text-white p-7 sm:p-10 flex flex-col justify-between gap-6 overflow-hidden min-h-[260px] lg:min-h-full">
        <img
          src="/src/assets/images/fluento_global_hero_1798742171594.jpg"
          alt="Friends conversing across languages at a sunlit café"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/85 via-[#0F172A]/82 to-[#0F172A]/96"
          aria-hidden="true"
        />
        {showLanguagePersonalization && (
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at 18% 22%, ${langMeta.accentHex}38 0%, transparent 58%)`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Brand header */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-xl text-white font-extrabold text-[16px] flex items-center justify-center shadow-md shrink-0 transition-colors"
              style={{
                backgroundColor: showLanguagePersonalization ? langMeta.accentHex : '#4F46E5',
              }}
            >
              {showLanguagePersonalization ? langMeta.brandBadge : 'U'}
            </span>
            <div className="min-w-0">
              <span className="text-[21px] font-extrabold tracking-tight leading-none">
                <span className="text-white">Uni</span>
                <span className="text-indigo-300">Speak</span>
              </span>
              {showLanguagePersonalization && (
                <div className="text-[11px] text-slate-300 font-medium truncate mt-0.5">
                  {langMeta.name} Studio · {langMeta.nativeName}
                </div>
              )}
            </div>
          </div>

          {showLanguagePersonalization && (
            <div className="hidden sm:flex items-center gap-2 text-[12px] text-slate-200 font-medium shrink-0">
              <LanguageFlag language={selectedLang} className="w-5 h-3.5 rounded-[2px]" />
              <span>{langMeta.examName}</span>
            </div>
          )}

          {mode === 'modal' && onClose && (
            <button
              onClick={onClose}
              className="lg:hidden w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Dynamic Personalized Copy + Interactive Audio & Starting Lesson Preview */}
        {!showLanguagePersonalization ? (
          <div className="relative z-10 py-6 lg:py-0 space-y-5">
            <h1
              className="text-[28px] sm:text-[33px] font-extrabold leading-[1.15] tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Start speaking from your very first word — A1 to B2.
            </h1>
            <p className="text-[14.5px] leading-relaxed text-slate-300 max-w-md">
              Create your account, then pick your language, starting level, and daily practice
              rhythm across 8 world languages.
            </p>

            <div className="pt-1 space-y-2.5 text-[13px] text-slate-200">
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Expanded A1 &amp; A2 beginner tracks built for zero-start learners</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>AI difficulty adapts live across A1, A2, B1, and B2</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Voice calls, teaching feedback, flashcards &amp; audio stories</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 space-y-5">
            <div className="space-y-2.5">
              <div className="text-[11.5px] font-semibold tracking-wide uppercase text-slate-300">
                {langMeta.countryLabel} · {langMeta.scriptName} Script · {langMeta.examName}
              </div>
              <h1
                className={`text-[25px] sm:text-[29px] font-extrabold leading-[1.16] tracking-tight text-white ${
                  selectedLang === 'hindi' ? 'font-hindi' : ''
                }`}
                style={{ textWrap: 'balance' }}
              >
                {langTheme.headline}
              </h1>
              <p className="text-[13.5px] leading-relaxed text-slate-300 max-w-md">
                {langTheme.subtitle}
              </p>
            </div>

            {/* Interactive Voice Greeting Preview */}
            <div className="rounded-2xl bg-white/[0.07] border border-white/15 p-4 space-y-2 backdrop-blur-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11.5px] font-semibold text-slate-300">
                  Hear {langMeta.name} at {selectedLevel} pace
                </span>
                <button
                  type="button"
                  onClick={handlePlaySample}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  {isPlayingSample ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </>
                  )}
                </button>
              </div>
              <div
                className={`text-[15.5px] font-semibold text-white leading-snug ${
                  selectedLang === 'hindi' ? 'font-hindi' : ''
                }`}
              >
                {langMeta.sampleVoiceLine}
              </div>
              <div className="text-[12px] text-slate-300">{langTheme.sampleEnglish}</div>
            </div>

            {/* Live Starting Lesson Preview */}
            {starterTopic && (
              <div className="rounded-2xl bg-slate-950/55 border border-white/12 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    Starts at Step {activeStartInfo?.stepNumber} · {selectedLevel}
                  </span>
                  <span className="tabular-nums">{starterTopic.estimatedMinutes} min</span>
                </div>
                <div>
                  <div className="text-[13.5px] font-bold text-white leading-snug">
                    {starterTopic.title}
                  </div>
                  <div
                    className={`text-[12px] text-slate-300 mt-0.5 ${
                      selectedLang === 'hindi' ? 'font-hindi' : ''
                    }`}
                  >
                    {starterTopic.titleHindi}
                  </div>
                </div>
                {starterTopic.keyVocab.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-white/10">
                    {starterTopic.keyVocab.slice(0, 3).map((v) => (
                      <div key={v.hindi} className="min-w-0">
                        <div
                          className={`text-[12px] font-bold text-white truncate ${
                            selectedLang === 'hindi' ? 'font-hindi' : ''
                          }`}
                        >
                          {v.hindi}
                        </div>
                        {v.romanized && v.romanized.toLowerCase() !== v.hindi.toLowerCase() && (
                          <div className="text-[10.5px] text-indigo-200 truncate">{v.romanized}</div>
                        )}
                        <div className="text-[10.5px] text-slate-400 truncate">{v.english}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer selection strip */}
        <div className="relative z-10 pt-4 border-t border-white/15 flex items-center justify-between gap-3">
          {!showLanguagePersonalization ? (
            <div className="text-[12px] text-slate-300 leading-snug">
              Next up: choose your language, level, and practice schedule.
            </div>
          ) : (
            <div className="flex items-center gap-3 min-w-0">
              <LanguageFlag language={selectedLang} className="w-8 h-5 rounded-[3px] shrink-0" />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-white truncate">
                  {langMeta.name} · {selectedLevel} · {selectedLength} · {selectedFrequency}
                </div>
                <div className="text-[11.5px] text-slate-300 truncate tabular-nums">
                  {beginnerCount} A1–A2 starter steps · {langStepCount} total lessons · Tutor:{' '}
                  {activeTutor?.name}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Right Interactive Auth / Setup Wizard Column */}
      <main className="lg:col-span-7 bg-[#F7F8FC] flex flex-col justify-center p-6 sm:p-10 lg:p-12 overflow-y-auto">
        <div className="w-full max-w-xl mx-auto space-y-6">
          {/* Clean step breadcrumb */}
          <div className="flex items-center justify-between gap-3">
            <nav aria-label="Onboarding steps" className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
              {wizardSteps.map((s, idx) => {
                const isCurrent = step === s.id;
                const canClick =
                  (s.id === 'auth' && !authUser) ||
                  (s.id === 'language' && step !== 'auth') ||
                  (s.id === 'level' && (step === 'level' || step === 'plan')) ||
                  (s.id === 'plan' && step === 'plan');
                return (
                  <div key={s.id} className="flex items-center gap-2">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-slate-300">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={!canClick}
                      onClick={() => setStep(s.id)}
                      className={`transition-colors ${
                        isCurrent
                          ? 'text-[#4F46E5]'
                          : canClick
                            ? 'text-slate-500 hover:text-slate-800'
                            : 'text-slate-400 cursor-default'
                      }`}
                    >
                      {s.label}
                    </button>
                  </div>
                );
              })}
            </nav>

            {mode === 'modal' && onClose && (
              <button
                onClick={onClose}
                className="hidden lg:flex w-8 h-8 rounded-lg hover:bg-slate-200/70 items-center justify-center text-slate-500 shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {step === 'auth' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-[24px] font-extrabold tracking-tight text-[#0F172A]">
                  {authTab === 'signup' ? 'Create your account' : 'Welcome back'}
                </h2>
                <p className="text-[13.5px] text-slate-500">
                  {authTab === 'signup'
                    ? 'Sign up to save your progress, then choose your language, level, and practice plan.'
                    : 'Log in to jump right back into your saved roadmap and sessions.'}
                </p>
              </div>

              {/* Segmented Sign Up / Log In tabs */}
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100"
                role="tablist"
                aria-label="Account mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'signup'}
                  onClick={() => {
                    setAuthTab('signup');
                    setAuthError(null);
                    setAuthHint(null);
                    setInfoNotice(null);
                  }}
                  className={`py-2 rounded-lg text-[13px] font-semibold transition-all ${
                    authTab === 'signup'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'login'}
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError(null);
                    setAuthHint(null);
                    setInfoNotice(null);
                  }}
                  className={`py-2 rounded-lg text-[13px] font-semibold transition-all ${
                    authTab === 'login'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Log In
                </button>
              </div>

              {/* Google Sign-In */}
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[13.5px] font-semibold text-slate-800 flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{authTab === 'signup' ? 'Sign up with Google' : 'Log in with Google'}</span>
              </button>

              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-slate-700">What should we call you?</span>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    autoComplete="name"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-[14px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-slate-700">What should we call you?</span>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    autoComplete="name"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-[14px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              </label>

              <div className="flex items-center gap-3 text-[11.5px] text-slate-400">
                <div className="flex-1 h-px bg-slate-200" />
                <span>or with email</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {authError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-[12.5px] text-rose-900 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold">{authError}</div>
                    {authHint && (
                      <p className="text-[12px] text-rose-800/90 leading-relaxed">{authHint}</p>
                    )}
                  </div>
                </div>
              )}

              {infoNotice && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-[12.5px] text-emerald-900 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{infoNotice}</span>
                </div>
              )}

              <form onSubmit={handleEmailAuth} className="space-y-3.5">
                {authTab === 'signup' && (
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-slate-700">Full name</span>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your name"
                        autoComplete="name"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-[14px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                      />
                    </div>
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-slate-700">Email address</span>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-[14px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-slate-700">Password</span>
                    {authTab === 'login' && (
                      <button
                        type="button"
                        onClick={handleResetPassword}
                        className="text-[11.5px] font-semibold text-[#4F46E5] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        authTab === 'signup' ? 'At least 6 characters' : 'Enter your password'
                      }
                      autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-[14px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                {authTab === 'signup' && (
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-slate-700">
                      Confirm password
                    </span>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        autoComplete="new-password"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-[14px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                      />
                    </div>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-xs"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {authTab === 'signup' ? 'Create Account & Continue' : 'Log In'}
                  </span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-center text-[12.5px]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab(authTab === 'signup' ? 'login' : 'signup');
                    setAuthError(null);
                    setAuthHint(null);
                  }}
                  className="font-medium text-slate-600 hover:text-slate-900"
                >
                  {authTab === 'signup' ? 'Already have an account? Log in' : 'New here? Sign up'}
                </button>
              </div>
            </div>
          )}

          {step === 'language' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#4F46E5]">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Choose your language</span>
                  </div>
                  <h2 className="text-[24px] font-extrabold tracking-tight text-[#0F172A]">
                    Which language do you want to learn?
                  </h2>
                  <p className="text-[13.5px] text-slate-500">
                    Pick a language to personalize your roadmap, audio speed, and AI tutor. You can
                    switch anytime.
                  </p>
                </div>
                {initialStep !== 'setup' && !authUser && (
                  <button
                    type="button"
                    onClick={() => setStep('auth')}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-slate-500 hover:text-slate-900 shrink-0 pt-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                )}
              </div>

              {infoNotice && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-[12px] text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{infoNotice}</span>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {LANGUAGE_LIST.map((lang) => {
                  const active = selectedLang === lang.id;
                  const totalSteps = getTopicsForLanguage(lang.id).filter(
                    (t) => typeof t.pathOrder === 'number'
                  ).length;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleLanguagePick(lang.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all ${
                        active
                          ? 'border-[#4F46E5] bg-indigo-50/75 ring-2 ring-[#4F46E5]/20 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <LanguageFlag language={lang.id} className="w-7 h-[18px] rounded-[3px] shrink-0" />
                        {active && <Check className="w-4 h-4 text-[#4F46E5]" />}
                      </div>
                      <div className="text-[14px] font-bold text-[#0F172A] leading-tight">
                        {lang.name}
                      </div>
                      <div className="text-[11.5px] text-slate-500 mt-0.5 truncate">
                        {lang.nativeName}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        {totalSteps} lessons · A1–B2
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3 text-[12.5px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <LanguageFlag language={selectedLang} className="w-6 h-4 rounded-[2px] shrink-0" />
                  <span className="font-semibold text-slate-800 truncate">
                    {langMeta.name} ({langMeta.nativeName})
                  </span>
                  <span className="text-slate-400 hidden sm:inline">·</span>
                  <span className="text-slate-500 hidden sm:inline truncate">
                    {langTheme.scriptTip}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setHasChosenLanguage(true);
                  setStep('level');
                }}
                className="w-full py-3.5 px-5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span>Continue with {langMeta.name}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          )}

          {step === 'level' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#4F46E5]">
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Starting level · {langMeta.name}</span>
                  </div>
                  <h2 className="text-[24px] font-extrabold tracking-tight text-[#0F172A]">
                    Where should we start your {langMeta.name}?
                  </h2>
                  <p className="text-[13.5px] text-slate-500">
                    Pick your current comfort level. You will start right from that section, and AI
                    replies adapt automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('language')}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-slate-500 hover:text-slate-900 shrink-0 pt-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {CEFR_ORDER.map((lvl) => {
                  const meta = CEFR_PROFILES[lvl];
                  const active = selectedLevel === lvl;
                  const info = firstTopicByLevel[lvl];
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedLevel(lvl)}
                      className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start justify-between gap-4 ${
                        active
                          ? 'border-[#4F46E5] bg-indigo-50/75 ring-2 ring-[#4F46E5]/15'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-bold" style={{ color: meta.badgeText }}>
                            {meta.label}
                          </span>
                          <span className="text-[12px] text-slate-400">·</span>
                          <span className="text-[12px] font-medium text-slate-500 tabular-nums">
                            {info.count} lessons
                          </span>
                        </div>
                        <p className="text-[12.5px] text-slate-600 leading-snug">
                          {meta.description}
                        </p>
                        {info.topic && (
                          <div className="pt-1 flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-700">
                            <MapPin className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                            <span className="truncate">
                              Starts at Step {info.stepNumber}: {info.topic.title}
                            </span>
                          </div>
                        )}
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setStep('plan')}
                className="w-full py-3.5 px-5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span>Next: Practice Commitment</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          )}

          {step === 'plan' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#4F46E5]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {langMeta.name} · {selectedLevel} Plan
                    </span>
                  </div>
                  <h2 className="text-[24px] font-extrabold tracking-tight text-[#0F172A]">
                    How much are you willing to practice?
                  </h2>
                  <p className="text-[13.5px] text-slate-500">
                    Set a realistic rhythm, pick your focus, and choose your {langMeta.name} tutor.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('level')}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-slate-500 hover:text-slate-900 shrink-0 pt-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>

              {!authUser && (
                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-slate-700">
                    What should {activeTutor?.name || 'your tutor'} call you?
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your first name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-[13.5px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </label>
              )}

              {/* Daily Time Commitment */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[13px] font-bold text-slate-900">
                  <Clock className="w-4 h-4 text-[#4F46E5]" />
                  <span>Daily session length</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SESSION_LENGTH_CHOICES.map((opt) => {
                    const active = selectedLength === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedLength(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          active
                            ? 'border-[#4F46E5] bg-indigo-50/75 ring-1 ring-[#4F46E5]/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="text-[13px] font-bold text-[#0F172A] leading-tight">
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{opt.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weekly Rhythm */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[13px] font-bold text-slate-900">
                  <Calendar className="w-4 h-4 text-[#4F46E5]" />
                  <span>Weekly rhythm</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {FREQUENCY_CHOICES.map((freq) => {
                    const active = selectedFrequency === freq.id;
                    return (
                      <button
                        key={freq.id}
                        type="button"
                        onClick={() => setSelectedFrequency(freq.id)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          active
                            ? 'border-[#4F46E5] bg-indigo-50/75 ring-1 ring-[#4F46E5]/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="text-[13px] font-bold text-[#0F172A] leading-tight">
                          {freq.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{freq.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main Goal */}
              <div className="space-y-2.5">
                <div className="text-[13px] font-bold text-slate-900">
                  Main focus in {langMeta.name}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {goalOptions.map((g) => {
                    const active = selectedGoal === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedGoal(g.id)}
                        className={`px-3 py-2.5 rounded-xl border text-left transition-all ${
                          active
                            ? 'border-[#4F46E5] bg-indigo-50/75 text-[#0F172A]'
                            : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <div className="text-[12.5px] font-bold leading-tight">{g.label}</div>
                        <div className="text-[10.5px] text-slate-500 mt-0.5 leading-snug">
                          {g.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tutor Selection */}
              <div className="space-y-2.5">
                <div className="text-[13px] font-bold text-slate-900">
                  Your {langMeta.name} tutor
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {langTutors.map((t) => {
                    const active = activeTutor?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTutorId(t.id)}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                          active
                            ? 'border-[#4F46E5] bg-indigo-50/75'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <TutorAvatar tutor={t} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-bold text-[#0F172A] truncate">
                            {t.name} · <span className="font-normal text-slate-500">{t.city}</span>
                          </div>
                          <div className="text-[11px] text-[#4F46E5] truncate">{t.style}</div>
                        </div>
                        {active && <Check className="w-4 h-4 text-[#4F46E5] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Launch Actions — jump straight into their chosen level lesson OR explore the roadmap */}
              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleFinishSetup(true)}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 transition-colors shadow-sm text-center"
                >
                  <span>
                    Start {langMeta.name} ({selectedLevel}) — Step {activeStartInfo?.stepNumber}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => handleFinishSetup(false)}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-semibold transition-colors"
                >
                  Open {langMeta.name} Roadmap at {selectedLevel} instead
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/60 backdrop-blur-[3px]">
        {cardBody}
      </div>
    );
  }

  return cardBody;
}
