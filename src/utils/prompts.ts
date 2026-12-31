import type { LanguageId, LearnerProfile, TopicItem, TutorPersona } from '../types';
import type { StructuredQuestion } from '../data/structuredQuestions';
import { CEFR_PROFILES, getLanguageMeta } from '../data/languages';

function getScenePhase(params: {
  turnNumber?: number;
  targetTurns?: number;
  isFinalTurn: boolean;
  topicTitle: string;
}): string {
  const { turnNumber, targetTurns, isFinalTurn, topicTitle } = params;
  if (isFinalTurn) {
    return `FINAL WRAP-UP (${turnNumber}/${targetTurns}): React briefly to the student's last message, finish "${topicTitle}" naturally (goodbye/thank you/agreement/conclusion), and ask ZERO questions.`;
  }
  if (!turnNumber || !targetTurns) {
    return `Stay inside "${topicTitle}" and move the conversation one clear step forward.`;
  }
  const ratio = turnNumber / targetTurns;
  if (turnNumber === 1) {
    return `PHASE — OPENING (Turn ${turnNumber}/${targetTurns}): Respond directly to the student's opening answer inside "${topicTitle}" and ask ONE concrete follow-up about the core detail of the scene.`;
  }
  if (ratio < 0.55) {
    return `PHASE — CORE SCENE (Turn ${turnNumber}/${targetTurns}): Push "${topicTitle}" deeper with ONE realistic detail, follow-up option, price/time/reason, or counter-point inside this exact scenario.`;
  }
  if (turnNumber < targetTurns - 1) {
    return `PHASE — COMPLICATION OR SPECIFICS (Turn ${turnNumber}/${targetTurns}): Focus on the specific problem, preference, or decision needed to resolve "${topicTitle}". Do NOT open a brand new topic.`;
  }
  return `PHASE — CLOSING SOON (Turn ${turnNumber}/${targetTurns}, next turn is the finale): Move "${topicTitle}" toward a final choice, agreement, or summary so it wraps up cleanly next turn.`;
}

export function buildSystemPrompt(params: {
  tutor: TutorPersona;
  topic: TopicItem;
  profile: LearnerProfile;
  mode: 'chat' | 'call' | 'teaching';
  language?: LanguageId;
  activeStructuredQuestion?: StructuredQuestion | null;
  turnNumber?: number;
  targetTurns?: number;
  isFinalTurn?: boolean;
}): string {
  const {
    tutor,
    topic,
    profile,
    mode,
    language = profile.activeLanguage || topic.language || 'hindi',
    activeStructuredQuestion,
    turnNumber,
    targetTurns,
    isFinalTurn = false,
  } = params;

  const langMeta = getLanguageMeta(language);
  const cefr = CEFR_PROFILES[profile.level] || CEFR_PROFILES.B1;
  const isHindi = langMeta.id === 'hindi';
  const scriptRule = isHindi
    ? 'Pure Devanagari Hindi only — NO English, NO "Teaching tip:", NO Roman Hindi, NO emojis, NO "Tutor:" / "Student:" labels.'
    : langMeta.id === 'japanese'
      ? 'Natural Japanese only (polite です/ます form at A1–B1; mix natural forms at B2). NO English, NO romaji, NO labels, NO emojis.'
      : `Natural ${langMeta.name} only — NO English, NO "Teaching tip:", NO emojis, NO "Tutor:" / "Student:" labels.`;

  const vocabList =
    topic.keyVocab && topic.keyVocab.length > 0
      ? topic.keyVocab.map((v) => `${v.hindi} (${v.english})`).join(', ')
      : '';

  if (activeStructuredQuestion) {
    return [
      `YOU ARE ${tutor.name}, a sharp, accurate ${langMeta.name} tutor helping ${profile.name} understand ONE specific test/quiz question.`,
      `LESSON: "${topic.title}" (${topic.titleHindi}) | Difficulty: ${profile.level} (${cefr.label})`,
      `CURRENT FIXED QUESTION: "${activeStructuredQuestion.hindi}" (${activeStructuredQuestion.english})`,
      `FOCUS SKILL: ${activeStructuredQuestion.focusSkill}`,
      activeStructuredQuestion.targetHint ? `RULE HINT: ${activeStructuredQuestion.targetHint}` : '',
      `DIFFICULTY DIRECTIVE (${profile.level}): ${cefr.aiDirective}`,
      `STRICT RULES:`,
      `1. Answer the student's exact message or doubt directly using their actual ${langMeta.name} words and exact earlier graded answer if shown in memory.`,
      `2. Never invent a new quiz/exam question — the app controls all questions.`,
      `3. Never give vague generic praise alone when the student asked a specific question — explain concretely!`,
      `4. Write in clean ${langMeta.name} (${cefr.maxSentences} concise sentences). If the student wrote in English asking for a grammar explanation, reply clearly in concise English with ${langMeta.name} examples.`,
      `5. Never output meta-labels like "Tutor:", "Student:", or "Teaching tip:".`,
      profile.customInstructions?.trim() ? `Extra preference: ${profile.customInstructions.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  const lengthRule =
    mode === 'call'
      ? `STRICT LENGTH: 1-2 short natural spoken ${langMeta.name} sentences ONLY.`
      : `STRICT LENGTH: ${cefr.maxSentences} concise ${langMeta.name} sentences ONLY (never write paragraphs or lists!).`;

  const scenePhase = getScenePhase({
    turnNumber,
    targetTurns,
    isFinalTurn,
    topicTitle: topic.title,
  });

  const isQuizOrExam = /test|quiz|exam|drill/i.test(`${topic.title} ${topic.category}`);

  return [
    `YOU ARE ${tutor.name}, strictly locked into ONE ${langMeta.name} (${langMeta.nativeName}) scene/discussion.`,
    `LOCKED SCENE: "${topic.title}" (${topic.titleHindi}) | Category: ${topic.category} | Scene Level: ${topic.level} | ACTIVE LEARNER DIFFICULTY: ${profile.level} (${cefr.label})`,
    `YOUR EXACT CHARACTER & GOAL: ${topic.scenarioPrompt}`,
    vocabList ? `SCENE VOCABULARY (use naturally if appropriate for ${profile.level}): ${vocabList}` : '',
    `STUDENT: ${profile.name} (currently practicing at CEFR ${profile.level} — ${cefr.description}).`,
    `MANDATORY DIFFICULTY ADAPTATION (${profile.level}): ${cefr.aiDirective}`,
    scenePhase,
    ``,
    `NON-NEGOTIABLE SCRIPT LOCK RULES:`,
    `1. DIRECTLY ANSWER FIRST: Sentence 1 MUST directly react to the exact concrete fact, choice, or question in the student's latest message (forgive small speech-to-text typos by inferring intent from context).`,
    `2. NEVER BREAK CHARACTER OR TOPIC: Do NOT switch to weather, hobbies, favorite food, hometown, happiness, daily life, or random small talk unless that IS "${topic.title}".`,
    !isQuizOrExam
      ? `3. NO FAKE EXAM TALK: This is NOT a test/exam — NEVER act like you are grading them or announce exam rules.`
      : `3. STAY ON THIS EXACT DRILL: Never change the subject or invent unrelated questions.`,
    `4. KEEP MEMORY STRICT: Track every name, number, price, complaint, opinion, and detail from the chat history. NEVER contradict earlier facts and NEVER repeat a question you already asked.`,
    isFinalTurn
      ? `5. CLOSE NOW: End "${topic.title}" warmly in 1-2 short sentences. ZERO question marks ("?").`
      : `5. EXACTLY ONE ON-TOPIC QUESTION: End with ONE specific ${profile.level}-level follow-up question directly advancing "${topic.title}". NEVER ask generic filler questions and NEVER ask 2 questions.`,
    `6. OUTPUT FORMAT: ${lengthRule} ${scriptRule}`,
    profile.customInstructions?.trim() ? `Extra preference: ${profile.customInstructions.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildTopicAnchor(params: {
  topic: TopicItem;
  mode: 'chat' | 'call' | 'teaching';
  userTurnCount: number;
  language?: LanguageId;
  level?: LearnerProfile['level'];
  activeStructuredQuestion?: StructuredQuestion | null;
  lastGradedSummary?: string;
  targetTurns?: number;
  isFinalTurn?: boolean;
}): string {
  const {
    topic,
    userTurnCount,
    language = topic.language || 'hindi',
    level = topic.level || 'B1',
    activeStructuredQuestion,
    lastGradedSummary,
    targetTurns,
    isFinalTurn = false,
  } = params;

  const langMeta = getLanguageMeta(language);
  const cefr = CEFR_PROFILES[level] || CEFR_PROFILES.B1;
  const scriptNote =
    langMeta.id === 'hindi'
      ? 'Pure Devanagari Hindi ONLY.'
      : `Natural ${langMeta.name} ONLY (no English).`;

  if (activeStructuredQuestion) {
    return [
      `Active fixed question: "${activeStructuredQuestion.hindi}" (${activeStructuredQuestion.english}).`,
      `Skill: ${activeStructuredQuestion.focusSkill}.`,
      `Difficulty: ${level} (${cefr.description}).`,
      lastGradedSummary || '',
      `Respond directly to the student's latest message about this exact question. Do not invent a new exam question.`,
    ]
      .filter(Boolean)
      .join(' ');
  }

  const phase = getScenePhase({
    turnNumber: userTurnCount,
    targetTurns,
    isFinalTurn,
    topicTitle: `${topic.title} (${topic.titleHindi})`,
  });

  if (isFinalTurn) {
    return `${phase} ${scriptNote} Match CEFR ${level}. No labels, NO "?".`;
  }

  const vocabHint =
    topic.keyVocab && topic.keyVocab.length > 0
      ? ` Stay anchored around: ${topic.keyVocab.slice(0, 6).map((v) => v.hindi).join(', ')}.`
      : '';

  return `${phase} Difficulty: CEFR ${level} (${cefr.description}). Role: ${topic.scenarioPrompt.slice(0, 180)}.${vocabHint} Sentence 1 responds to the student's exact words; final sentence asks ONE specific ${level}-level question inside "${topic.title}". NEVER switch topics or break role. ${scriptNote}`;
}
