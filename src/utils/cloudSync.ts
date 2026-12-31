import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ChatSession,
  LearnerProfile,
  SavedStory,
  TopicItem,
  TunnelConfig,
  VocabItem,
} from '../types';
import { inferLanguageFromId } from '../data/languages';

const STATE_DOC_ID = 'settings';
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export interface CloudUserState {
  profile: Partial<LearnerProfile>;
  tunnel: Partial<TunnelConfig>;
  selectedTutorId: string;
  completedTopicIds: string[];
}

export interface LoadedCloudBundle {
  exists: boolean;
  state: CloudUserState | null;
  sessions: ChatSession[];
  vocab: VocabItem[];
  customTopics: TopicItem[];
  stories: SavedStory[];
}

export interface LocalMigrationBundle {
  profile: LearnerProfile;
  tunnel: TunnelConfig;
  selectedTutorId: string;
  completedTopicIds: string[];
  sessions: ChatSession[];
  vocab: VocabItem[];
  customTopics: TopicItem[];
  stories: SavedStory[];
}

// Track which doc IDs already exist in Firestore per signed-in user so edits use updateDoc
// (preserving immutable createdAt/ownerId/id fields required by firestore.rules).
interface KnownDocs {
  uid: string;
  stateExists: boolean;
  sessionIds: Set<string>;
  vocabIds: Set<string>;
  topicIds: Set<string>;
  storyIds: Set<string>;
}

let known: KnownDocs = {
  uid: '',
  stateExists: false,
  sessionIds: new Set(),
  vocabIds: new Set(),
  topicIds: new Set(),
  storyIds: new Set(),
};

function ensureKnownFor(uid: string): KnownDocs {
  if (known.uid !== uid) {
    known = {
      uid,
      stateExists: false,
      sessionIds: new Set(),
      vocabIds: new Set(),
      topicIds: new Set(),
      storyIds: new Set(),
    };
  }
  return known;
}

export function resetCloudSyncCache(): void {
  known = {
    uid: '',
    stateExists: false,
    sessionIds: new Set(),
    vocabIds: new Set(),
    topicIds: new Set(),
    storyIds: new Set(),
  };
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val : fallback;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, n));
}

function isValidDocId(id: string): boolean {
  return SAFE_ID_RE.test(id);
}

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (cleaned.length >= 1 && isValidDocId(cleaned)) return cleaned;
  return `${prefix}_${Date.now()}`;
}

function sanitizeValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeValue(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeValue(v);
      }
    }
    return out as T;
  }
  return value;
}

function buildStateFields(
  profile: LearnerProfile,
  tunnel: TunnelConfig,
  selectedTutorId: string,
  completedTopicIds: string[]
) {
  const cleanCompleted = Array.from(
    new Set(completedTopicIds.filter((id) => typeof id === 'string' && id.trim().length > 0))
  ).slice(0, 250);

  return {
    profile: sanitizeValue(profile),
    tunnel: sanitizeValue({
      url: clampString(tunnel.url, 500),
      model: clampString(tunnel.model, 120, 'gemma2:9b'),
      apiFormat: tunnel.apiFormat || 'auto',
      temperature: clampNumber(tunnel.temperature, 0, 2, 0.35),
      maxTokens: Math.round(clampNumber(tunnel.maxTokens, 64, 4096, 520)),
    }),
    selectedTutorId: clampString(selectedTutorId || 'ananya', 64, 'ananya'),
    completedTopicIds: cleanCompleted,
  };
}

function buildSessionMutableFields(session: ChatSession) {
  const safeMode =
    session.mode === 'call' || session.mode === 'teaching' ? session.mode : 'chat';
  const safeMessages = Array.isArray(session.messages)
    ? session.messages.slice(-200).map((m) =>
        sanitizeValue({
          id: clampString(m.id, 128, `msg_${Date.now()}`),
          role: m.role === 'user' ? 'user' : 'assistant',
          content: clampString(m.content, 12000),
          translation: m.translation !== undefined ? clampString(m.translation, 8000) : undefined,
          thinking: m.thinking !== undefined ? clampString(m.thinking, 8000) : undefined,
          timestamp: clampString(m.timestamp, 64, new Date().toISOString()),
          correction: m.correction ? sanitizeValue(m.correction) : undefined,
          isHint: typeof m.isHint === 'boolean' ? m.isHint : undefined,
          latencyMs: typeof m.latencyMs === 'number' ? Math.round(m.latencyMs) : undefined,
          endpointUsed: m.endpointUsed ? clampString(m.endpointUsed, 120) : undefined,
        })
      )
    : [];

  const fields: Record<string, unknown> = {
    topicId: clampString(session.topicId || 'free-chat', 128, 'free-chat'),
    topicTitle: clampString(session.topicTitle || 'Hindi Practice', 200, 'Hindi Practice'),
    topicCategory: clampString(session.topicCategory || 'Everyday Life', 80, 'Everyday Life'),
    tutorId: clampString(session.tutorId || 'ananya', 64, 'ananya'),
    mode: safeMode,
    sessionUpdatedAt: clampString(session.updatedAt || new Date().toISOString(), 64),
    durationSeconds: Math.round(clampNumber(session.durationSeconds, 0, 864000, 0)),
    wordsPracticed: Math.round(clampNumber(session.wordsPracticed, 0, 500000, 0)),
    messages: safeMessages,
  };

  if (typeof session.completed === 'boolean') {
    fields.completed = session.completed;
  }
  if (session.report !== undefined) {
    fields.report = session.report ? sanitizeValue(session.report) : null;
  }

  return fields;
}

function buildVocabMutableFields(item: VocabItem) {
  const fields: Record<string, unknown> = {
    hindi: clampString(item.hindi.trim(), 200),
    english: clampString(item.english.trim(), 400),
    ease: Number(clampNumber(item.ease, 1.0, 10.0, 2.5).toFixed(2)),
    interval: clampNumber(item.interval, 0, 36500, 1),
    reps: Math.round(clampNumber(item.reps, 0, 10000, 0)),
    nextReview: clampString(item.nextReview || new Date().toISOString(), 64),
  };

  if (item.romanized !== undefined) fields.romanized = clampString(item.romanized, 200);
  if (item.partOfSpeech !== undefined) fields.partOfSpeech = clampString(item.partOfSpeech, 100);
  if (item.exampleHindi !== undefined) fields.exampleHindi = clampString(item.exampleHindi, 600);
  if (item.exampleEnglish !== undefined) {
    fields.exampleEnglish = clampString(item.exampleEnglish, 600);
  }
  if (item.source !== undefined) fields.source = clampString(item.source, 200);
  if (typeof item.mastered === 'boolean') fields.mastered = item.mastered;

  return fields;
}

function buildCustomTopicMutableFields(topic: TopicItem) {
  const validLevel =
    topic.level === 'A1' || topic.level === 'A2' || topic.level === 'B2' ? topic.level : 'B1';
  const fields: Record<string, unknown> = {
    title: clampString(topic.title || 'Custom Topic', 200, 'Custom Topic'),
    category: clampString(topic.category || 'My Interests', 80, 'My Interests'),
    level: validLevel,
    estimatedMinutes: Math.round(clampNumber(topic.estimatedMinutes, 1, 240, 10)),
  };

  if (topic.titleHindi !== undefined) fields.titleHindi = clampString(topic.titleHindi, 200);
  if (topic.description !== undefined) fields.description = clampString(topic.description, 1000);
  if (topic.scenarioPrompt !== undefined) {
    fields.scenarioPrompt = clampString(topic.scenarioPrompt, 1500);
  }
  if (topic.openingMessageHindi !== undefined) {
    fields.openingMessageHindi = clampString(topic.openingMessageHindi, 800);
  }
  if (topic.openingMessageEnglish !== undefined) {
    fields.openingMessageEnglish = clampString(topic.openingMessageEnglish, 800);
  }
  if (topic.iconName !== undefined) fields.iconName = clampString(topic.iconName, 64);
  if (topic.ringBg !== undefined) fields.ringBg = clampString(topic.ringBg, 32);
  if (topic.accentHex !== undefined) fields.accentHex = clampString(topic.accentHex, 32);
  if (Array.isArray(topic.keyVocab)) {
    fields.keyVocab = topic.keyVocab.slice(0, 30).map((kv) => ({
      hindi: clampString(kv.hindi, 120),
      romanized: clampString(kv.romanized, 120),
      english: clampString(kv.english, 200),
    }));
  }

  return fields;
}

function buildStoryMutableFields(story: SavedStory) {
  const fields: Record<string, unknown> = {
    titleHindi: clampString(story.titleHindi || 'कहानी', 200, 'कहानी'),
    hindiStory: clampString(story.hindiStory || '', 6000),
  };

  if (story.titleEnglish !== undefined) fields.titleEnglish = clampString(story.titleEnglish, 200);
  if (story.englishTranslation !== undefined) {
    fields.englishTranslation = clampString(story.englishTranslation, 6000);
  }
  if (story.comprehensionQuestion !== undefined) {
    fields.comprehensionQuestion = clampString(story.comprehensionQuestion, 600);
  }
  if (Array.isArray(story.wordsUsed)) {
    fields.wordsUsed = story.wordsUsed.slice(0, 30).map((w) => clampString(w, 100));
  }

  return fields;
}

export async function loadCloudData(uid: string): Promise<LoadedCloudBundle> {
  const tracker = ensureKnownFor(uid);
  const statePath = `users/${uid}/state/${STATE_DOC_ID}`;

  let stateSnap;
  try {
    stateSnap = await getDoc(doc(db, 'users', uid, 'state', STATE_DOC_ID));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, statePath);
  }

  if (!stateSnap.exists()) {
    tracker.stateExists = false;
    return {
      exists: false,
      state: null,
      sessions: [],
      vocab: [],
      customTopics: [],
      stories: [],
    };
  }

  tracker.stateExists = true;
  const rawState = stateSnap.data() as Record<string, unknown>;
  const state: CloudUserState = {
    profile: (rawState.profile as Partial<LearnerProfile>) || {},
    tunnel: (rawState.tunnel as Partial<TunnelConfig>) || {},
    selectedTutorId:
      typeof rawState.selectedTutorId === 'string' ? rawState.selectedTutorId : 'ananya',
    completedTopicIds: Array.isArray(rawState.completedTopicIds)
      ? (rawState.completedTopicIds as string[])
      : [],
  };

  const [sessionsRes, vocabRes, topicsRes, storiesRes] = await Promise.all([
    getDocs(
      query(
        collection(db, 'users', uid, 'sessions'),
        where('ownerId', '==', uid),
        limit(100)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/sessions`)),
    getDocs(
      query(
        collection(db, 'users', uid, 'vocab'),
        where('ownerId', '==', uid),
        limit(300)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/vocab`)),
    getDocs(
      query(
        collection(db, 'users', uid, 'customTopics'),
        where('ownerId', '==', uid),
        limit(100)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/customTopics`)),
    getDocs(
      query(
        collection(db, 'users', uid, 'stories'),
        where('ownerId', '==', uid),
        limit(50)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/stories`)),
  ]);

  tracker.sessionIds.clear();
  const sessions: ChatSession[] = sessionsRes.docs
    .map((d) => {
      const data = d.data() as Record<string, unknown>;
      tracker.sessionIds.add(d.id);
      const topicId = String(data.topicId || 'free-chat');
      return {
        id: d.id,
        topicId,
        topicTitle: String(data.topicTitle || 'Conversation Practice'),
        topicCategory: String(data.topicCategory || 'Everyday Life') as ChatSession['topicCategory'],
        tutorId: String(data.tutorId || 'ananya'),
        language: inferLanguageFromId(d.id) !== 'hindi' ? inferLanguageFromId(d.id) : inferLanguageFromId(topicId),
        mode: (data.mode as ChatSession['mode']) || 'chat',
        startedAt: String(data.startedAt || new Date().toISOString()),
        updatedAt: String(data.sessionUpdatedAt || data.startedAt || new Date().toISOString()),
        durationSeconds: Number(data.durationSeconds || 0),
        wordsPracticed: Number(data.wordsPracticed || 0),
        completed: typeof data.completed === 'boolean' ? data.completed : undefined,
        messages: Array.isArray(data.messages) ? (data.messages as ChatSession['messages']) : [],
        report: (data.report as ChatSession['report']) ?? undefined,
      };
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  tracker.vocabIds.clear();
  const vocab: VocabItem[] = vocabRes.docs
    .map((d) => {
      const data = d.data() as Record<string, unknown>;
      tracker.vocabIds.add(d.id);
      return {
        id: d.id,
        language: inferLanguageFromId(d.id),
        hindi: String(data.hindi || ''),
        romanized: String(data.romanized || ''),
        english: String(data.english || ''),
        partOfSpeech: String(data.partOfSpeech || 'word'),
        exampleHindi: String(data.exampleHindi || ''),
        exampleEnglish: String(data.exampleEnglish || ''),
        source: String(data.source || 'Saved'),
        addedAt: String(data.addedAt || new Date().toISOString()),
        ease: Number(data.ease ?? 2.5),
        interval: Number(data.interval ?? 1),
        reps: Number(data.reps ?? 0),
        nextReview: String(data.nextReview || new Date().toISOString()),
        mastered: typeof data.mastered === 'boolean' ? data.mastered : undefined,
      };
    })
    .sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());

  tracker.topicIds.clear();
  const customTopics: TopicItem[] = topicsRes.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    tracker.topicIds.add(d.id);
    return {
      id: d.id,
      language: inferLanguageFromId(d.id),
      title: String(data.title || 'Custom Topic'),
      titleHindi: String(data.titleHindi || ''),
      category: String(data.category || 'My Interests') as TopicItem['category'],
      description: String(data.description || ''),
      scenarioPrompt: String(data.scenarioPrompt || ''),
      openingMessageHindi: String(data.openingMessageHindi || ''),
      openingMessageEnglish: String(data.openingMessageEnglish || ''),
      level: (data.level as TopicItem['level']) || 'B1',
      estimatedMinutes: Number(data.estimatedMinutes || 10),
      keyVocab: Array.isArray(data.keyVocab) ? (data.keyVocab as TopicItem['keyVocab']) : [],
      iconName: String(data.iconName || 'Sparkles'),
      isCustom: typeof data.isCustom === 'boolean' ? data.isCustom : true,
      ringBg: typeof data.ringBg === 'string' ? data.ringBg : undefined,
      accentHex: typeof data.accentHex === 'string' ? data.accentHex : undefined,
    };
  });

  tracker.storyIds.clear();
  const stories: SavedStory[] = storiesRes.docs
    .map((d) => {
      const data = d.data() as Record<string, unknown>;
      tracker.storyIds.add(d.id);
      return {
        id: d.id,
        language: inferLanguageFromId(d.id),
        titleHindi: String(data.titleHindi || 'Story'),
        titleEnglish: String(data.titleEnglish || ''),
        hindiStory: String(data.hindiStory || ''),
        englishTranslation: String(data.englishTranslation || ''),
        comprehensionQuestion: String(data.comprehensionQuestion || ''),
        wordsUsed: Array.isArray(data.wordsUsed) ? (data.wordsUsed as string[]) : [],
        createdAt: String(data.storyCreatedAt || new Date().toISOString()),
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    exists: true,
    state,
    sessions,
    vocab,
    customTopics,
    stories,
  };
}

export async function saveUserState(
  uid: string,
  profile: LearnerProfile,
  tunnel: TunnelConfig,
  selectedTutorId: string,
  completedTopicIds: string[]
): Promise<void> {
  const tracker = ensureKnownFor(uid);
  const path = `users/${uid}/state/${STATE_DOC_ID}`;
  const ref = doc(db, 'users', uid, 'state', STATE_DOC_ID);
  const fields = buildStateFields(profile, tunnel, selectedTutorId, completedTopicIds);

  try {
    if (tracker.stateExists) {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.stateExists = true;
    }
  } catch (err) {
    handleFirestoreError(
      err,
      tracker.stateExists ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function saveSessionToCloud(uid: string, session: ChatSession): Promise<void> {
  const tracker = ensureKnownFor(uid);
  const docId = sanitizeId(session.id, 'sess');
  const path = `users/${uid}/sessions/${docId}`;
  const ref = doc(db, 'users', uid, 'sessions', docId);
  const mutable = buildSessionMutableFields(session);

  try {
    if (tracker.sessionIds.has(docId)) {
      await updateDoc(ref, {
        ...mutable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: docId,
        startedAt: clampString(session.startedAt || new Date().toISOString(), 64),
        ...mutable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.sessionIds.add(docId);
    }
  } catch (err) {
    handleFirestoreError(
      err,
      tracker.sessionIds.has(docId) ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteSessionFromCloud(uid: string, sessionId: string): Promise<void> {
  const tracker = ensureKnownFor(uid);
  const docId = sanitizeId(sessionId, 'sess');
  const path = `users/${uid}/sessions/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sessions', docId));
    tracker.sessionIds.delete(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveVocabWordToCloud(uid: string, item: VocabItem): Promise<void> {
  if (!item.hindi.trim() || !item.english.trim()) return;
  const tracker = ensureKnownFor(uid);
  const docId = sanitizeId(item.id, 'w');
  const path = `users/${uid}/vocab/${docId}`;
  const ref = doc(db, 'users', uid, 'vocab', docId);
  const mutable = buildVocabMutableFields(item);

  try {
    if (tracker.vocabIds.has(docId)) {
      await updateDoc(ref, {
        ...mutable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: docId,
        addedAt: clampString(item.addedAt || new Date().toISOString(), 64),
        ...mutable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.vocabIds.add(docId);
    }
  } catch (err) {
    handleFirestoreError(
      err,
      tracker.vocabIds.has(docId) ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteVocabWordFromCloud(uid: string, wordId: string): Promise<void> {
  const tracker = ensureKnownFor(uid);
  const docId = sanitizeId(wordId, 'w');
  const path = `users/${uid}/vocab/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'vocab', docId));
    tracker.vocabIds.delete(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCustomTopicToCloud(uid: string, topic: TopicItem): Promise<void> {
  const tracker = ensureKnownFor(uid);
  const docId = sanitizeId(topic.id, 'custom');
  const path = `users/${uid}/customTopics/${docId}`;
  const ref = doc(db, 'users', uid, 'customTopics', docId);
  const mutable = buildCustomTopicMutableFields(topic);

  try {
    if (tracker.topicIds.has(docId)) {
      await updateDoc(ref, {
        ...mutable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: docId,
        isCustom: true,
        ...mutable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.topicIds.add(docId);
    }
  } catch (err) {
    handleFirestoreError(
      err,
      tracker.topicIds.has(docId) ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function saveStoryToCloud(uid: string, story: SavedStory): Promise<void> {
  if (!story.hindiStory.trim()) return;
  const tracker = ensureKnownFor(uid);
  const docId = sanitizeId(story.id, 'story');
  const path = `users/${uid}/stories/${docId}`;
  const ref = doc(db, 'users', uid, 'stories', docId);
  const mutable = buildStoryMutableFields(story);

  try {
    if (tracker.storyIds.has(docId)) {
      await updateDoc(ref, {
        ...mutable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: docId,
        storyCreatedAt: clampString(story.createdAt || new Date().toISOString(), 64),
        ...mutable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.storyIds.add(docId);
    }
  } catch (err) {
    handleFirestoreError(
      err,
      tracker.storyIds.has(docId) ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function migrateLocalDataToCloud(
  uid: string,
  bundle: LocalMigrationBundle
): Promise<void> {
  const tracker = ensureKnownFor(uid);
  let batch = writeBatch(db);
  let ops = 0;

  const commitIfFull = async () => {
    if (ops >= 400) {
      await batch.commit();
      batch = writeBatch(db);
      ops = 0;
    }
  };

  try {
    batch.set(doc(db, 'users', uid, 'state', STATE_DOC_ID), {
      ownerId: uid,
      ...buildStateFields(
        bundle.profile,
        bundle.tunnel,
        bundle.selectedTutorId,
        bundle.completedTopicIds
      ),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    ops += 1;

    for (const session of bundle.sessions.slice(0, 100)) {
      const docId = sanitizeId(session.id, 'sess');
      batch.set(doc(db, 'users', uid, 'sessions', docId), {
        ownerId: uid,
        id: docId,
        startedAt: clampString(session.startedAt || new Date().toISOString(), 64),
        ...buildSessionMutableFields(session),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.sessionIds.add(docId);
      ops += 1;
      await commitIfFull();
    }

    for (const item of bundle.vocab.slice(0, 200)) {
      if (!item.hindi.trim() || !item.english.trim()) continue;
      const docId = sanitizeId(item.id, 'w');
      batch.set(doc(db, 'users', uid, 'vocab', docId), {
        ownerId: uid,
        id: docId,
        addedAt: clampString(item.addedAt || new Date().toISOString(), 64),
        ...buildVocabMutableFields(item),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.vocabIds.add(docId);
      ops += 1;
      await commitIfFull();
    }

    for (const topic of bundle.customTopics.slice(0, 50)) {
      const docId = sanitizeId(topic.id, 'custom');
      batch.set(doc(db, 'users', uid, 'customTopics', docId), {
        ownerId: uid,
        id: docId,
        isCustom: true,
        ...buildCustomTopicMutableFields(topic),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.topicIds.add(docId);
      ops += 1;
      await commitIfFull();
    }

    for (const story of bundle.stories.slice(0, 50)) {
      if (!story.hindiStory.trim()) continue;
      const docId = sanitizeId(story.id, 'story');
      batch.set(doc(db, 'users', uid, 'stories', docId), {
        ownerId: uid,
        id: docId,
        storyCreatedAt: clampString(story.createdAt || new Date().toISOString(), 64),
        ...buildStoryMutableFields(story),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tracker.storyIds.add(docId);
      ops += 1;
      await commitIfFull();
    }

    if (ops > 0) {
      await batch.commit();
    }
    tracker.stateExists = true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

async function deleteAllDocsInSubcollection(uid: string, subcollectionName: string): Promise<void> {
  const path = `users/${uid}/${subcollectionName}`;
  const colRef = collection(db, 'users', uid, subcollectionName);

  while (true) {
    const snap = await getDocs(
      query(colRef, where('ownerId', '==', uid), limit(400))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, path));

    if (snap.empty) break;

    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit().catch((err) => handleFirestoreError(err, OperationType.DELETE, path));

    if (snap.size < 400) break;
  }
}

export async function deleteAllUserCloudData(uid: string): Promise<void> {
  const stateDocPath = `users/${uid}/state/${STATE_DOC_ID}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'state', STATE_DOC_ID));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, stateDocPath);
  }

  for (const sub of ['state', 'sessions', 'vocab', 'customTopics', 'stories']) {
    await deleteAllDocsInSubcollection(uid, sub);
  }

  resetCloudSyncCache();
}
