const CONV_STORAGE_KEY = 'linguaspeak_a1b2_momen_conv_ids_v1';

export interface StoredMomenMeta {
  conversationId: number;
  level?: string;
  language?: string;
}

export interface MomenStartInput {
  tutorName: string;
  topicTitle: string;
  topicTitleHindi: string;
  category: string;
  level: string;
  scenarioInstructions: string;
  targetVocab: string;
  studentName: string;
  currentTurn: number;
  targetTurns: number;
  firstMessage: string;
}

export interface MomenResultPayload {
  conversationId: number;
  status: string;
  data: string | null;
}

function readConvMap(): Record<string, StoredMomenMeta> {
  try {
    const raw = window.localStorage.getItem(CONV_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, StoredMomenMeta> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        clean[k] = { conversationId: v };
      } else if (v && typeof v === 'object') {
        const obj = v as Record<string, unknown>;
        const cid = Number(obj.conversationId);
        if (Number.isFinite(cid) && cid > 0) {
          clean[k] = {
            conversationId: cid,
            level: typeof obj.level === 'string' ? obj.level : undefined,
            language: typeof obj.language === 'string' ? obj.language : undefined,
          };
        }
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function writeConvMap(map: Record<string, StoredMomenMeta>): void {
  try {
    // Keep most recent 200 session mappings
    const entries = Object.entries(map).slice(-200);
    window.localStorage.setItem(CONV_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoredMomenMeta(sessionId: string): StoredMomenMeta | null {
  const map = readConvMap();
  return map[sessionId] ?? null;
}

export function setStoredMomenMeta(
  sessionId: string,
  meta: StoredMomenMeta
): void {
  const map = readConvMap();
  map[sessionId] = meta;
  writeConvMap(map);
}

export function getStoredMomenConversationId(sessionId: string): number | null {
  const map = readConvMap();
  return map[sessionId]?.conversationId ?? null;
}

export function setStoredMomenConversationId(
  sessionId: string,
  conversationId: number,
  meta?: { level?: string; language?: string }
): void {
  const map = readConvMap();
  map[sessionId] = {
    conversationId,
    level: meta?.level ?? map[sessionId]?.level,
    language: meta?.language ?? map[sessionId]?.language,
  };
  writeConvMap(map);
}

export function deleteStoredMomenConversationId(sessionId: string): void {
  const map = readConvMap();
  if (sessionId in map) {
    delete map[sessionId];
    writeConvMap(map);
  }
}

export async function startMomenConversation(input: MomenStartInput): Promise<number> {
  const res = await fetch('/api/momen/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    throw new Error(json.error || `Failed to start practice session (HTTP ${res.status}).`);
  }
  const convId = Number(json.conversationId);
  if (!Number.isFinite(convId) || convId <= 0) {
    throw new Error('Momen did not return a valid conversationId.');
  }
  return convId;
}

export async function continueMomenConversation(conversationId: number, text: string): Promise<void> {
  const res = await fetch('/api/momen/continue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversationId, text }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    throw new Error(json.error || `Failed to send follow-up message (HTTP ${res.status}).`);
  }
}

export async function pollMomenReply(
  conversationId: number,
  options?: {
    intervalMs?: number;
    timeoutMs?: number;
    signal?: AbortSignal;
    previousReply?: string | null;
  }
): Promise<string> {
  const intervalMs = options?.intervalMs ?? 450;
  const timeoutMs = options?.timeoutMs ?? 60000;
  const signal = options?.signal;
  const previousReply = options?.previousReply ?? null;
  const deadline = Date.now() + timeoutMs;
  let sawInFlight = false;
  let consecutiveErrors = 0;
  const MAX_CONSECUTIVE_ERRORS = 4;

  while (Date.now() < deadline) {
    if (signal?.aborted) {
      throw new DOMException('Polling cancelled', 'AbortError');
    }

    const waitMs =
      consecutiveErrors > 0
        ? Math.min(4000, intervalMs + consecutiveErrors * 800)
        : intervalMs;

    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, waitMs);
      const onAbort = () => {
        window.clearTimeout(timer);
        reject(new DOMException('Polling cancelled', 'AbortError'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });
    });

    let res: Response;
    try {
      res = await fetch('/api/momen/result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({ conversationId }),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      consecutiveErrors += 1;
      if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
        throw new Error('Lost connection while reading the tutor reply. Please try sending again.');
      }
      continue;
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      const isTransient =
        res.status === 429 ||
        res.status === 500 ||
        res.status === 502 ||
        res.status === 503 ||
        res.status === 504;
      if (isTransient && consecutiveErrors < MAX_CONSECUTIVE_ERRORS - 1) {
        consecutiveErrors += 1;
        continue;
      }
      throw new Error(json.error || `Failed to read tutor reply (HTTP ${res.status}).`);
    }

    consecutiveErrors = 0;

    const status = String(json.status || '').toUpperCase();
    const data = typeof json.data === 'string' ? json.data.trim() : '';

    if (status === 'IN_PROGRESS' || status === 'PENDING' || status === 'STREAMING' || status === 'QUEUED') {
      sawInFlight = true;
      continue;
    }

    if (status === 'FAILED' || status === 'CANCELED' || status === 'CANCELLED') {
      throw new Error(`Tutor reply ${status.toLowerCase()}.`);
    }

    if (status === 'COMPLETED') {
      // Avoid accidentally re-appending the previous turn's completed reply right after sending a follow-up
      if (previousReply && data === previousReply && !sawInFlight && Date.now() < deadline - timeoutMs + 10000) {
        continue;
      }
      if (!data) {
        throw new Error('The tutor returned an empty reply. Please try again.');
      }
      return data;
    }
  }

  throw new Error('Timed out waiting for the tutor reply. Please try again.');
}
