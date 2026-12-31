import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import dns from 'node:dns/promises';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const geminiAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

type ApiFormat = 'auto' | 'ollama-chat' | 'ollama-generate' | 'openai' | 'custom';

interface ChatMessagePayload {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function isPrivateIpAddress(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  if (normalized.startsWith('::ffff:')) {
    return isPrivateIpAddress(normalized.slice(7));
  }
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80')) return true;
    return false;
  }
  return false;
}

async function validateTunnelUrl(rawUrl: unknown): Promise<{ ok: true; baseUrl: string } | { ok: false; error: string }> {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'Please enter your Cloudflare tunnel URL.' };
  }
  let candidate = rawUrl.trim();
  if (!candidate.startsWith('http://') && !candidate.startsWith('https://')) {
    candidate = `https://${candidate}`;
  }
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'Invalid URL format. Paste a link like https://your-tunnel.trycloudflare.com' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Tunnel URL must use HTTPS (for example https://your-tunnel.trycloudflare.com).' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Tunnel URL cannot include embedded credentials.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (host.endsWith('.ai.studio')) {
    return {
      ok: false,
      error: 'That is this app’s own web address, not your Kaggle tunnel. Paste the https://....trycloudflare.com link printed in your Kaggle notebook.',
    };
  }
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { ok: false, error: 'Local or internal hostnames are not permitted.' };
  }
  if (net.isIP(host) && isPrivateIpAddress(host)) {
    return { ok: false, error: 'Private or loopback IP addresses are not permitted.' };
  }
  if (!net.isIP(host)) {
    try {
      const addresses = await dns.lookup(host, { all: true });
      for (const addr of addresses) {
        if (isPrivateIpAddress(addr.address)) {
          return { ok: false, error: 'That hostname resolves to a restricted internal address.' };
        }
      }
    } catch {
      // Allow DNS failure to bubble up with a clear connection error during fetch
    }
  }
  // Keep origin + optional clean pathname (strip trailing slash)
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  return { ok: true, baseUrl: `${parsed.origin}${cleanPath}` };
}

function splitDeepSeekThinking(rawText: string): { reply: string; thinking: string } {
  if (!rawText) return { reply: '', thinking: '' };
  const thoughts: string[] = [];
  let cleaned = rawText.replace(/<think>([\s\S]*?)<\/think>/gi, (_match, inner: string) => {
    const trimmed = inner.trim();
    if (trimmed) thoughts.push(trimmed);
    return '';
  });
  // Handle truncated unclosed <think> block gracefully
  const unclosedIdx = cleaned.toLowerCase().indexOf('<think>');
  if (unclosedIdx !== -1) {
    const rest = cleaned.slice(unclosedIdx + 7).trim();
    if (rest) thoughts.push(rest);
    cleaned = cleaned.slice(0, unclosedIdx);
  }
  return {
    reply: cleaned.trim(),
    thinking: thoughts.join('\n\n').trim(),
  };
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const { reply } = splitDeepSeekThinking(text);
  const fenced = reply.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : reply).trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      redirect: 'error',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'UniSpeak-Language-Tutor/1.0',
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function buildPlainPrompt(messages: ChatMessagePayload[]): string {
  return messages
    .map((m) => {
      if (m.role === 'system') return `System Instructions:\n${m.content}`;
      if (m.role === 'assistant') return `Tutor: ${m.content}`;
      return `Student: ${m.content}`;
    })
    .join('\n\n')
    .concat('\n\nTutor:');
}

function mergeAlternatingMessages(messages: ChatMessagePayload[]): ChatMessagePayload[] {
  const merged: ChatMessagePayload[] = [];
  for (const m of messages) {
    const content = m.content.trim();
    if (!content) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.role === m.role) {
      prev.content = `${prev.content}\n\n${content}`;
    } else {
      merged.push({ role: m.role, content });
    }
  }
  return merged;
}

function stripMetaLeaks(text: string): string {
  let cleaned = text
    .replace(/\n?\s*teaching tip\s*:[\s\S]*$/i, '')
    .replace(/^\s*\[(?:INSTRUCTIONS|END INSTRUCTIONS|ACTIVE TOPIC|STRUCTURED QUESTION|SCENE|MEMORY)[^\]]*\]\s*/gim, '')
    .replace(/^\s*\((?:Stay in role|Context:|Remember:)[^)]*\)\s*/gim, '')
    .replace(/^\s*(?:Tutor|Assistant|AI|Character|Roleplay)\s*:\s*/i, '')
    .trim();
  // Remove accidental echoed divider lines
  cleaned = cleaned.replace(/^[-—=]{3,}\s*/gm, '').trim();
  return cleaned;
}

function normalizeForSimilarity(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s।.,!?;:'"()\-–—]/g, '')
    .trim();
}

// Fast server-side lookup cache so hovered words never hit Ollama twice
const quickLookupCache = new Map<string, { english: string; romanized: string; partOfSpeech: string }>();

function splitHindiSentences(text: string): string[] {
  return text
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function capSentences(text: string, maxSentences: number): string {
  const parts = splitHindiSentences(text);
  if (parts.length <= maxSentences) return text.trim();
  return parts.slice(0, maxSentences).join(' ').trim();
}

function enforceQuestionLimit(text: string, maxQuestions: number): string {
  const parts = splitHindiSentences(text);
  if (parts.length === 0) return text.trim();
  if (maxQuestions === 0) {
    const nonQuestions = parts.filter((p) => !p.includes('?'));
    return (nonQuestions.length > 0 ? nonQuestions : parts.slice(0, 1).map((p) => p.replace(/\?/g, '।'))).join(' ').trim();
  }
  const kept: string[] = [];
  let qCount = 0;
  for (const part of parts) {
    if (part.includes('?')) {
      if (qCount < maxQuestions) {
        kept.push(part);
        qCount++;
      }
      // Once we have asked our 1 follow-up question, stop talking so the user gets their turn!
      break;
    }
    kept.push(part);
  }
  return kept.join(' ').trim() || text.trim();
}

const OFF_SCRIPT_FILLERS = [
  'मौसम कैसा है',
  'आपका पसंदीदा खाना क्या है',
  'आप कहाँ रहते हैं',
  'और क्या हाल है',
  'और सुनाइए',
  'अपना शौक बताइए',
  'किसी और चीज़ के बारे में',
  'कोई और चीज़',
  'आपका दिन कैसा',
  'कोई और विषय',
  'किसी और विषय',
  'कुछ और बताइए',
  'और कुछ बताइए',
  'जो आपको खुशी देती है',
  'पढ़ाने में सबसे ज्यादा',
  'आपको क्या पसंद है',
  'अपने बारे में बताइए',
];

const ROLE_BREAK_PHRASES = [
  'अगला सवाल',
  'अगले सवाल',
  'दूसरा सवाल',
  'परीक्षा के नियम',
  'परीक्षा का नियम',
  'सही प्रश्न',
  'अगला प्रश्न',
  'यह सही प्रश्न नहीं',
  'सवाल तुम्हें बहुत पसंद',
  'विचारों को अच्छी तरह व्यक्त किया',
  'आपने अच्छी कोशिश की है',
  'छात्र',
  'विद्यार्थी',
];

const GENERIC_HINDI_STOPWORDS = new Set([
  'है', 'हैं', 'हूँ', 'था', 'थी', 'थे', 'और', 'की', 'का', 'के', 'में', 'पर', 'से', 'को',
  'तो', 'भी', 'ही', 'यह', 'वह', 'ये', 'वे', 'क्या', 'कैसे', 'कब', 'कहाँ', 'क्यों', 'कौन',
  'आप', 'मैं', 'हम', 'तुम', 'ने', 'नहीं', 'हाँ', 'जी', 'एक', 'बहुत', 'अच्छा', 'अच्छी',
  'अच्छे', 'बढ़िया', 'बिल्कुल', 'ठीक', 'मेरा', 'मेरी', 'मेरे', 'आपका', 'आपकी', 'आपके',
  'तुम्हारा', 'तुम्हारी', 'हमारा', 'हमारी', 'हो', 'कर', 'करना', 'करते', 'करती', 'किया',
  'रहा', 'रही', 'रहे', 'कि', 'या', 'लेकिन', 'लिए', 'साथ', 'बारे', 'सकता', 'सकती', 'सकते',
  'बात', 'चीज़', 'समय', 'जवाब', 'सवाल', 'विषय', 'तरीके', 'तरह', 'सही', 'गलत', 'लोग',
  'लोगों', 'दिन', 'काम', 'घर', 'पसंद', 'खुशी', 'मुझे', 'तुम्हें', 'आपको', 'कुछ', 'कोई',
  'सब', 'जब', 'तब', 'फिर', 'अभी', 'अब', 'यहाँ', 'वहाँ', 'होता', 'होती', 'होते', 'दिया',
  'बताइए', 'बताओ', 'लगता', 'लगती', 'जा', 'जाता', 'जाती', 'आता', 'आती', 'दे', 'ले',
]);

function extractQuestions(text: string): string[] {
  return splitHindiSentences(text).filter((s) => s.includes('?'));
}

function countEnglishWords(text: string): number {
  const matches = text.match(/\b[A-Za-z]{3,}\b/g);
  return matches ? matches.length : 0;
}

function isOffScriptPhraseMatch(reply: string, topicTitle: string, isQuizOrExam: boolean): string | null {
  const titleLower = topicTitle.toLowerCase();
  const allowSmallTalk = /weather|food|hobby|interest|intro|greet|daily|home|routine|feeling|happy/.test(titleLower);
  if (!allowSmallTalk) {
    for (const filler of OFF_SCRIPT_FILLERS) {
      if (reply.includes(filler)) {
        return `Drifted into generic off-script filler "${filler}".`;
      }
    }
  }
  if (!isQuizOrExam) {
    for (const phrase of ROLE_BREAK_PHRASES) {
      if (reply.includes(phrase)) {
        return `Broke roleplay character using meta/exam phrase "${phrase}".`;
      }
    }
  }
  return null;
}

function detectDeterministicDrift(params: {
  reply: string;
  lastUserText: string;
  prevAssistantLines: string[];
  topicKeywords: string[];
  topicTitle: string;
  isFinalTurn: boolean;
  isQuizOrExam: boolean;
}): { drifted: boolean; hardFail: boolean; reason: string; suspicious: boolean } {
  const { reply, lastUserText, prevAssistantLines, topicKeywords, topicTitle, isFinalTurn, isQuizOrExam } = params;
  if (!reply || !/[\u0900-\u097F]/.test(reply)) {
    return { drifted: true, hardFail: true, reason: 'Reply was empty or not in Hindi Devanagari.', suspicious: true };
  }
  if (countEnglishWords(reply) >= 3) {
    return { drifted: true, hardFail: true, reason: 'Reply leaked English words instead of pure Devanagari Hindi.', suspicious: true };
  }
  const phraseIssue = isOffScriptPhraseMatch(reply, topicTitle, isQuizOrExam);
  if (phraseIssue) {
    return { drifted: true, hardFail: true, reason: phraseIssue, suspicious: true };
  }
  const prevLatest = prevAssistantLines[prevAssistantLines.length - 1] || '';
  if (prevLatest && isTooSimilar(reply, prevLatest)) {
    return { drifted: true, hardFail: true, reason: 'Reply repeated the previous tutor line.', suspicious: true };
  }
  // Check if any question in the reply repeats a question already asked in recent turns
  const replyQuestions = extractQuestions(reply);
  if (isFinalTurn && replyQuestions.length > 0) {
    return { drifted: true, hardFail: false, reason: 'Final turn must close the scene with ZERO questions.', suspicious: true };
  }
  if (!isFinalTurn && replyQuestions.length > 1) {
    return { drifted: true, hardFail: false, reason: 'Reply asked more than one question at once.', suspicious: true };
  }
  if (replyQuestions.length > 0) {
    const priorQuestions = prevAssistantLines.flatMap(extractQuestions);
    for (const rq of replyQuestions) {
      for (const pq of priorQuestions) {
        if (isTooSimilar(rq, pq)) {
          return { drifted: true, hardFail: true, reason: `Repeated an earlier question: "${pq.slice(0, 70)}".`, suspicious: true };
        }
      }
    }
  }

  const devWords = (s: string) =>
    new Set(
      s
        .replace(/[.,?!।—"'()[\]:;…]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 2 && /[\u0900-\u097F]/.test(w) && !GENERIC_HINDI_STOPWORDS.has(w))
    );
  const replyWords = devWords(reply);
  let topicOverlap = 0;
  for (const kw of topicKeywords) {
    const clean = kw.trim();
    if (clean.length >= 2 && !GENERIC_HINDI_STOPWORDS.has(clean) && reply.includes(clean)) topicOverlap++;
  }
  let userOverlap = 0;
  for (const uw of devWords(lastUserText)) {
    if (replyWords.has(uw)) userOverlap++;
  }

  const sentences = splitHindiSentences(reply);
  const suspicious = topicOverlap === 0 || userOverlap === 0 || sentences.length >= 4;
  return {
    drifted: false,
    hardFail: false,
    reason: topicOverlap === 0 ? 'Reply has low overlap with the active scene vocabulary.' : '',
    suspicious,
  };
}

function isTooSimilar(a: string, b: string): boolean {
  const na = normalizeForSimilarity(a);
  const nb = normalizeForSimilarity(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.length < 15 || nb.length < 15) return false;
  const wordsA = new Set(a.split(/\s+/).filter((w) => w.length > 1));
  const wordsB = new Set(b.split(/\s+/).filter((w) => w.length > 1));
  if (wordsA.size === 0 || wordsB.size === 0) return false;
  let shared = 0;
  for (const w of wordsA) if (wordsB.has(w)) shared++;
  return shared / Math.max(wordsA.size, wordsB.size) >= 0.72;
}

function buildConversationMemoryBrief(params: {
  history: ChatMessagePayload[];
  topicTitle?: string;
  scenarioPrompt?: string;
  isQuizOrExam?: boolean;
}): string {
  const { history, topicTitle, scenarioPrompt, isQuizOrExam = false } = params;
  // Exclude the very latest user message because it is already sent directly right below
  const lastUserIdx = (() => {
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].role === 'user') return i;
    }
    return -1;
  })();
  const prior = lastUserIdx >= 0 ? history.slice(0, lastUserIdx) : history;
  if (prior.length === 0) return '';

  const clip = (s: string, max = 140) => {
    const clean = s.replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max)}…` : clean;
  };

  const priorUserFacts = prior
    .filter((m) => m.role === 'user')
    .slice(-8)
    .map((m, i) => `  - Student turn ${i + 1}: "${clip(m.content, 130)}"`);

  // Skip obviously drifted past tutor lines so the model stops imitating earlier mistakes
  const cleanPriorTutor = prior
    .filter((m) => m.role === 'assistant')
    .filter((m) => !isOffScriptPhraseMatch(m.content, topicTitle || '', isQuizOrExam));

  const alreadyAskedQuestions = cleanPriorTutor
    .flatMap((m) => extractQuestions(m.content))
    .slice(-5)
    .map((q) => `  - "${clip(q, 110)}"`);

  const lines: string[] = ['CONVERSATION MEMORY (do NOT forget or repeat):'];
  if (topicTitle) lines.push(`LOCKED SCENE: "${topicTitle}"`);
  if (scenarioPrompt) lines.push(`YOUR EXACT ROLE: ${clip(scenarioPrompt, 200)}`);
  if (priorUserFacts.length > 0) {
    lines.push('Facts the student already told you:');
    lines.push(...priorUserFacts);
  }
  if (alreadyAskedQuestions.length > 0) {
    lines.push('Questions ALREADY ASKED (DO NOT ask these again):');
    lines.push(...alreadyAskedQuestions);
  }
  return lines.join('\n');
}

function formatMessagesForModel(
  modelName: string,
  messages: ChatMessagePayload[],
  topicAnchor?: string,
  memoryBrief?: string
): ChatMessagePayload[] {
  const isGemma = modelName.toLowerCase().includes('gemma');
  let systemText = '';
  const rawConvo: ChatMessagePayload[] = [];

  for (const m of messages) {
    if (m.role === 'system') {
      systemText = systemText ? `${systemText}\n\n${m.content}` : m.content;
    } else {
      rawConvo.push({ role: m.role, content: m.content });
    }
  }

  // Strictly alternating user/assistant turns keep Gemma 2 and smaller local models sharply coherent
  const convo = mergeAlternatingMessages(rawConvo);

  // Append a concise memory + scene grounding block separated cleanly from the student's actual words
  const reminderParts: string[] = [];
  if (memoryBrief && memoryBrief.trim()) reminderParts.push(memoryBrief.trim());
  if (topicAnchor && topicAnchor.trim()) reminderParts.push(topicAnchor.trim());

  if (reminderParts.length > 0) {
    for (let i = convo.length - 1; i >= 0; i--) {
      if (convo[i].role === 'user') {
        convo[i] = {
          role: 'user',
          content: `[STUDENT'S LATEST MESSAGE]\n${convo[i].content}\n\n[SCENE & MEMORY GUIDE — follow silently, do not echo]\n${reminderParts.join('\n\n')}`,
        };
        break;
      }
    }
  }

  // Gemma 2 has no native system role in Ollama; folding instructions into turn 0 enforces the role reliably
  if (isGemma && systemText) {
    const header = `${systemText}\n\nStart staying strictly in this role and remembering every turn from here on.`;
    if (convo.length > 0 && convo[0].role === 'user') {
      convo[0] = {
        role: 'user',
        content: `${header}\n\n---\n${convo[0].content}`,
      };
      return mergeAlternatingMessages(convo);
    }
    return mergeAlternatingMessages([{ role: 'user', content: header }, ...convo]);
  }

  return systemText ? [{ role: 'system', content: systemText }, ...convo] : convo;
}

async function callModelEndpoint(params: {
  baseUrl: string;
  apiFormat: ApiFormat;
  model: string;
  messages: ChatMessagePayload[];
  temperature: number;
  maxTokens: number;
  jsonMode?: boolean;
  timeoutMs?: number;
  topP?: number;
  topK?: number;
  stop?: string[];
}): Promise<{ reply: string; thinking: string; endpointUsed: string; modelUsed: string; rawLatencyMs: number }> {
  const {
    baseUrl,
    apiFormat,
    model,
    messages,
    temperature,
    maxTokens,
    jsonMode = false,
    timeoutMs = 90000,
    topP = 0.8,
    topK = 25,
    stop,
  } = params;
  const started = Date.now();
  const modelName = model.trim() || 'gemma2:9b';

  const attempts: ApiFormat[] =
    apiFormat === 'auto'
      ? ['ollama-chat', 'openai', 'ollama-generate', 'custom']
      : [apiFormat];

  const errors: string[] = [];

  for (const format of attempts) {
    try {
      if (format === 'ollama-chat') {
        const res = await fetchWithTimeout(
          `${baseUrl}/api/chat`,
          {
            method: 'POST',
            body: JSON.stringify({
              model: modelName,
              messages,
              stream: false,
              keep_alive: '30m',
              ...(jsonMode ? { format: 'json' } : {}),
              options: {
                temperature,
                top_p: topP,
                top_k: topK,
                repeat_penalty: 1.06,
                num_ctx: 8192,
                num_predict: maxTokens,
                ...(stop && stop.length > 0 ? { stop } : {}),
              },
            }),
          },
          timeoutMs
        );
        if (!res.ok) {
          errors.push(`Ollama /api/chat returned HTTP ${res.status}`);
          continue;
        }
        const data = (await res.json()) as {
          model?: string;
          message?: { content?: string; thinking?: string };
          response?: string;
        };
        const rawContent = data?.message?.content ?? data?.response ?? '';
        const separated = splitDeepSeekThinking(rawContent);
        const thinking = [data?.message?.thinking?.trim(), separated.thinking].filter(Boolean).join('\n\n');
        if (!separated.reply && !thinking) {
          errors.push('Ollama /api/chat returned an empty response');
          continue;
        }
        return {
          reply: separated.reply || 'माफ़ कीजिए, मैं अभी जवाब नहीं दे सकी। कृपया फिर से बोलें।',
          thinking,
          endpointUsed: '/api/chat (Ollama)',
          modelUsed: data?.model || modelName,
          rawLatencyMs: Date.now() - started,
        };
      }

      if (format === 'openai') {
        const res = await fetchWithTimeout(
          `${baseUrl}/v1/chat/completions`,
          {
            method: 'POST',
            body: JSON.stringify({
              model: modelName,
              messages,
              temperature,
              top_p: topP,
              frequency_penalty: 0.18,
              presence_penalty: 0.12,
              max_tokens: maxTokens,
              stream: false,
              ...(stop && stop.length > 0 ? { stop } : {}),
            }),
          },
          timeoutMs
        );
        if (!res.ok) {
          errors.push(`OpenAI /v1/chat/completions returned HTTP ${res.status}`);
          continue;
        }
        const data = (await res.json()) as {
          model?: string;
          choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
        };
        const rawContent = data?.choices?.[0]?.message?.content ?? '';
        const reasoning = data?.choices?.[0]?.message?.reasoning_content?.trim() ?? '';
        const separated = splitDeepSeekThinking(rawContent);
        const thinking = [reasoning, separated.thinking].filter(Boolean).join('\n\n');
        if (!separated.reply && !thinking) {
          errors.push('OpenAI /v1/chat/completions returned an empty response');
          continue;
        }
        return {
          reply: separated.reply || 'माफ़ कीजिए, मैं अभी जवाब नहीं दे सकी। कृपया फिर से बोलें।',
          thinking,
          endpointUsed: '/v1/chat/completions (OpenAI-compatible)',
          modelUsed: data?.model || modelName,
          rawLatencyMs: Date.now() - started,
        };
      }

      if (format === 'ollama-generate') {
        const res = await fetchWithTimeout(
          `${baseUrl}/api/generate`,
          {
            method: 'POST',
            body: JSON.stringify({
              model: modelName,
              prompt: buildPlainPrompt(messages),
              stream: false,
              keep_alive: '30m',
              ...(jsonMode ? { format: 'json' } : {}),
              options: {
                temperature,
                top_p: topP,
                top_k: topK,
                repeat_penalty: 1.06,
                num_ctx: 8192,
                num_predict: maxTokens,
                ...(stop && stop.length > 0 ? { stop } : {}),
              },
            }),
          },
          timeoutMs
        );
        if (!res.ok) {
          errors.push(`Ollama /api/generate returned HTTP ${res.status}`);
          continue;
        }
        const data = (await res.json()) as { model?: string; response?: string; thinking?: string };
        const separated = splitDeepSeekThinking(data?.response ?? '');
        const thinking = [data?.thinking?.trim(), separated.thinking].filter(Boolean).join('\n\n');
        if (!separated.reply && !thinking) {
          errors.push('Ollama /api/generate returned an empty response');
          continue;
        }
        return {
          reply: separated.reply,
          thinking,
          endpointUsed: '/api/generate (Ollama)',
          modelUsed: data?.model || modelName,
          rawLatencyMs: Date.now() - started,
        };
      }

      if (format === 'custom') {
        const plainPrompt = buildPlainPrompt(messages);
        const customPaths = ['/chat', '/generate', '/api/v1/chat'];
        for (const subPath of customPaths) {
          try {
            const res = await fetchWithTimeout(
              `${baseUrl}${subPath}`,
              {
                method: 'POST',
                body: JSON.stringify({
                  model: modelName,
                  messages,
                  prompt: plainPrompt,
                  temperature,
                  max_tokens: maxTokens,
                }),
              },
              90000
            );
            if (!res.ok) continue;
            const data = (await res.json()) as {
              reply?: string;
              response?: string;
              text?: string;
              output?: string;
              message?: { content?: string };
            };
            const raw =
              data?.reply ??
              data?.response ??
              data?.text ??
              data?.output ??
              data?.message?.content ??
              '';
            const separated = splitDeepSeekThinking(raw);
            if (separated.reply || separated.thinking) {
              return {
                reply: separated.reply,
                thinking: separated.thinking,
                endpointUsed: `${subPath} (Custom FastAPI)`,
                modelUsed: modelName,
                rawLatencyMs: Date.now() - started,
              };
            }
          } catch {
            // Try next custom path
          }
        }
        errors.push('No custom endpoint (/chat, /generate) responded');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('abort') || msg.includes('AbortError')) {
        errors.push(`${format} timed out after 90s (${modelName} may still be loading into Kaggle GPU VRAM)`);
      } else {
        errors.push(`${format} failed: ${msg}`);
      }
    }
  }

  const summary = errors.join(' · ') || 'Could not reach Kaggle tunnel endpoint.';
  const all404 = errors.length > 0 && errors.every((e) => e.includes('404') || e.includes('No custom endpoint'));
  if (all404) {
    throw new Error(
      `${summary} — Double-check that your Chat Settings URL is the active https://....trycloudflare.com link from Kaggle and that Ollama has finished downloading ${modelName}.`
    );
  }
  throw new Error(summary);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/kaggle/test', async (req: Request, res: Response) => {
    const validation = await validateTunnelUrl(req.body?.tunnelUrl);
    if (!validation.ok) {
      res.status(400).json({ connected: false, error: validation.error });
      return;
    }

    const baseUrl = validation.baseUrl;
    const started = Date.now();
    const detectedModels: string[] = [];

    // 1. Try Ollama /api/tags
    try {
      const tagsRes = await fetchWithTimeout(`${baseUrl}/api/tags`, { method: 'GET' }, 10000);
      const tagsContentType = (tagsRes.headers.get('content-type') || '').toLowerCase();
      if (tagsRes.ok && !tagsContentType.includes('text/html')) {
        const data = (await tagsRes.json()) as { models?: Array<{ name?: string; model?: string }> };
        if (Array.isArray(data?.models)) {
          for (const m of data.models) {
            const name = m?.name || m?.model;
            if (name) detectedModels.push(name);
          }
          const preferred =
            detectedModels.find((m) => m.toLowerCase().startsWith('gemma2:9b')) ||
            detectedModels.find((m) => m.toLowerCase().includes('gemma2')) ||
            detectedModels.find((m) => m.toLowerCase().includes('gemma3')) ||
            detectedModels.find((m) => m.toLowerCase().includes('qwen2.5')) ||
            detectedModels[0] ||
            'gemma2:9b';
          res.json({
            connected: true,
            backendType: 'ollama-chat',
            backendLabel:
              detectedModels.length > 0
                ? 'Ollama Server (Cloudflare Tunnel)'
                : 'Ollama Server (Connected — waiting for model download)',
            models: detectedModels,
            selectedModel: preferred,
            latencyMs: Date.now() - started,
          });
          return;
        }
      }
    } catch {
      // Fall through to OpenAI-compatible check
    }

    // 2. Try OpenAI-compatible /v1/models
    try {
      const modelsRes = await fetchWithTimeout(`${baseUrl}/v1/models`, { method: 'GET' }, 10000);
      const modelsContentType = (modelsRes.headers.get('content-type') || '').toLowerCase();
      if (modelsRes.ok && !modelsContentType.includes('text/html')) {
        const data = (await modelsRes.json()) as { data?: Array<{ id?: string }> };
        if (Array.isArray(data?.data)) {
          for (const m of data.data) {
            if (m?.id) detectedModels.push(m.id);
          }
          const preferred =
            detectedModels.find((m) => m.toLowerCase().includes('gemma2')) ||
            detectedModels.find((m) => m.toLowerCase().includes('gemma3')) ||
            detectedModels.find((m) => m.toLowerCase().includes('qwen2.5')) ||
            detectedModels[0] ||
            'gemma2:9b';
          res.json({
            connected: true,
            backendType: 'openai',
            backendLabel: 'OpenAI-Compatible Server (vLLM / llama.cpp)',
            models: detectedModels,
            selectedModel: preferred,
            latencyMs: Date.now() - started,
          });
          return;
        }
      }
    } catch {
      // Fall through to generic health probe
    }

    // 3. Try /health and root (strictly reject HTML pages so web apps never look like Ollama)
    let sawHtmlPage = false;
    for (const healthPath of ['/health', '/']) {
      try {
        const healthRes = await fetchWithTimeout(
          `${baseUrl}${healthPath}`,
          { method: 'GET', headers: { Accept: 'application/json, text/plain' } },
          8000
        );
        if (healthRes.ok) {
          const contentType = (healthRes.headers.get('content-type') || '').toLowerCase();
          const text = await healthRes.text();
          const trimmedLower = text.trim().toLowerCase();
          const isHtml =
            contentType.includes('text/html') ||
            trimmedLower.startsWith('<!doctype html') ||
            trimmedLower.startsWith('<html');

          if (isHtml) {
            sawHtmlPage = true;
            continue;
          }

          if (trimmedLower === 'ollama is running' || trimmedLower.startsWith('ollama is running')) {
            res.json({
              connected: true,
              backendType: 'ollama-chat',
              backendLabel: 'Ollama Server (Ready)',
              models: [],
              selectedModel: 'gemma2:9b',
              latencyMs: Date.now() - started,
            });
            return;
          }

          if (healthPath === '/health' && (contentType.includes('application/json') || trimmedLower.length <= 120)) {
            res.json({
              connected: true,
              backendType: 'custom',
              backendLabel: 'Custom Tunnel Endpoint (Reachable)',
              models: [],
              selectedModel: 'gemma2:9b',
              latencyMs: Date.now() - started,
            });
            return;
          }
        }
        if (healthRes.status === 530 || healthRes.status === 502) {
          res.json({
            connected: false,
            error: `Cloudflare returned HTTP ${healthRes.status}: your Kaggle notebook tunnel is offline or restarted. Paste your latest trycloudflare.com URL.`,
            latencyMs: Date.now() - started,
          });
          return;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (healthPath === '/') {
          res.json({
            connected: false,
            error: msg.includes('abort')
              ? 'Connection timed out reaching your Kaggle Cloudflare tunnel.'
              : 'Could not reach that Cloudflare tunnel. Make sure your Kaggle cell is running and paste the active URL.',
            latencyMs: Date.now() - started,
          });
          return;
        }
      }
    }

    res.json({
      connected: false,
      error: sawHtmlPage
        ? 'That link returned a web page instead of an Ollama API server. Paste the https://....trycloudflare.com link printed in your Kaggle notebook.'
        : 'Tunnel did not respond on Ollama, OpenAI, or health endpoints. Check that your Kaggle notebook is running.',
      latencyMs: Date.now() - started,
    });
  });

  app.post('/api/kaggle/chat', async (req: Request, res: Response) => {
    const validation = await validateTunnelUrl(req.body?.tunnelUrl);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const systemPrompt = typeof req.body?.systemPrompt === 'string' ? req.body.systemPrompt.trim() : '';
    const model = typeof req.body?.model === 'string' ? req.body.model : 'gemma2:9b';
    const apiFormatRaw = typeof req.body?.apiFormat === 'string' ? req.body.apiFormat : 'auto';
    const allowedFormats: ApiFormat[] = ['auto', 'ollama-chat', 'ollama-generate', 'openai', 'custom'];
    const apiFormat: ApiFormat = allowedFormats.includes(apiFormatRaw as ApiFormat)
      ? (apiFormatRaw as ApiFormat)
      : 'auto';
    const requestedTemp =
      typeof req.body?.temperature === 'number' && Number.isFinite(req.body.temperature)
        ? Math.min(Math.max(req.body.temperature, 0.1), 1.0)
        : 0.25;
    const maxTokens =
      typeof req.body?.maxTokens === 'number' && Number.isFinite(req.body.maxTokens)
        ? Math.min(Math.max(Math.round(req.body.maxTokens), 120), 1400)
        : 650;
    const topicAnchor = typeof req.body?.topicAnchor === 'string' ? req.body.topicAnchor.trim() : '';
    const topicTitle = typeof req.body?.topicTitle === 'string' ? req.body.topicTitle.trim() : '';
    const scenarioPrompt = typeof req.body?.scenarioPrompt === 'string' ? req.body.scenarioPrompt.trim() : '';
    const topicKeywords = Array.isArray(req.body?.topicKeywords)
      ? req.body.topicKeywords.filter((k: unknown): k is string => typeof k === 'string' && k.trim().length >= 2).slice(0, 40)
      : [];
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'teaching';
    const language = typeof req.body?.language === 'string' && req.body.language.trim()
      ? req.body.language.trim().toLowerCase()
      : 'hindi';
    const isHindi = language === 'hindi';
    const isFinalTurn = Boolean(req.body?.isFinalTurn);
    const isQuizOrExam = Boolean(req.body?.isStructuredQuestion) || /test|quiz|exam|drill/i.test(topicTitle);
    const maxSentences = mode === 'call' ? 2 : isFinalTurn ? 2 : 3;
    // Tighter temperature & sampling cap keeps roleplay locked tightly on script on 9B models
    const temperature = topicAnchor ? Math.min(requestedTemp, 0.2) : requestedTemp;
    const scriptStopTokens = ['\nStudent:', '\nTutor:', '\nTeaching tip:', '\n[STUDENT', '\n[SCENE'];

    const validHistory: ChatMessagePayload[] = [];
    for (const m of rawMessages) {
      if (m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string') {
        const content = m.content.trim();
        if (content) validHistory.push({ role: m.role, content });
      }
    }
    // Keep the opening scene message plus up to the last 24 turns inside num_ctx=8192,
    // filtering out older drifted tutor lines so the model stops imitating earlier off-script mistakes!
    const historyWithoutOldDrift = validHistory.filter((m, idx) => {
      if (!isHindi || m.role !== 'assistant' || idx === 0 || idx >= validHistory.length - 2) return true;
      return !isOffScriptPhraseMatch(m.content, topicTitle, isQuizOrExam);
    });
    const trimmedHistory =
      historyWithoutOldDrift.length > 25
        ? [historyWithoutOldDrift[0], ...historyWithoutOldDrift.slice(-24)]
        : historyWithoutOldDrift;

    const rawConvo: ChatMessagePayload[] = [];
    if (systemPrompt) {
      rawConvo.push({ role: 'system', content: systemPrompt });
    }
    rawConvo.push(...trimmedHistory);

    if (rawConvo.length === 0) {
      res.status(400).json({ error: 'No messages provided.' });
      return;
    }

    const lastUserText =
      [...trimmedHistory].reverse().find((m) => m.role === 'user')?.content || '';
    const prevAssistantLines = trimmedHistory
      .filter((m) => m.role === 'assistant')
      .map((m) => m.content)
      .slice(-4);
    const prevAssistantText = prevAssistantLines[prevAssistantLines.length - 1] || '';
    const userAskedInEnglishOnly =
      lastUserText.length > 0 && !/[\u0900-\u097F]/.test(lastUserText) && /[a-zA-Z]{3,}/.test(lastUserText);
    const expectsHindi = isHindi && Boolean(topicAnchor) && !userAskedInEnglishOnly;

    const memoryBrief = buildConversationMemoryBrief({
      history: trimmedHistory,
      topicTitle: topicTitle || undefined,
      scenarioPrompt: scenarioPrompt || undefined,
      isQuizOrExam,
    });

    const messages = formatMessagesForModel(model, rawConvo, topicAnchor, memoryBrief);

    try {
      let result = await callModelEndpoint({
        baseUrl: validation.baseUrl,
        apiFormat,
        model,
        messages,
        temperature,
        topP: topicAnchor ? 0.7 : 0.8,
        topK: topicAnchor ? 18 : 25,
        maxTokens: isFinalTurn ? 200 : Math.min(maxTokens, mode === 'call' ? 180 : 260),
        stop: scriptStopTokens,
      });
      result.reply = stripMetaLeaks(result.reply);
      let selfCorrected = false;

      if (expectsHindi) {
        const check = detectDeterministicDrift({
          reply: result.reply,
          lastUserText,
          prevAssistantLines,
          topicKeywords,
          topicTitle,
          isFinalTurn,
          isQuizOrExam,
        });

        let shouldSelfCorrect = check.drifted;
        let correctionReason = check.reason;

        // ALWAYS run the lightweight LLM script QA judge on open roleplays/discussions (not just when overlap==0!)
        if (!shouldSelfCorrect && topicTitle && (!isQuizOrExam || check.suspicious)) {
          try {
            const priorQuestionsText = prevAssistantLines
              .flatMap(extractQuestions)
              .slice(-3)
              .map((q) => `"${q.slice(0, 80)}"`)
              .join(' | ');
            const judgeMessages = formatMessagesForModel(model, [
              {
                role: 'system',
                content: `You are a STRICT script-lock QA judge for a Hindi roleplay.
Check the tutor's draft reply against ALL criteria:
1. onScript: stays 100% inside "${topicTitle}" (${scenarioPrompt.slice(0, 180)}) — NO random switch to weather, food, hobbies, happiness, exams, or unrelated topics.
2. answeredUser: directly reacts to what the student just said.
3. staysInRole: acts as the exact scene character (never breaks character, never acts like an exam proctor unless this IS a test/quiz).
4. ${isFinalTurn ? 'closesCleanly: warmly ends the scene with ZERO questions.' : `advancesTopic: ends with ONE new on-topic question (does NOT repeat: ${priorQuestionsText || 'none'}).`}
Return ONLY valid JSON: {"onScript":true,"answeredUser":true,"staysInRole":true,"advancesTopic":true,"fixHint":"short 1-line reason if any field is false"}`,
              },
              {
                role: 'user',
                content: `Student said: "${lastUserText.slice(0, 240)}"\nDraft reply: "${result.reply.slice(0, 320)}"`,
              },
            ]);
            const judgeRes = await callModelEndpoint({
              baseUrl: validation.baseUrl,
              apiFormat,
              model,
              messages: judgeMessages,
              temperature: 0.0,
              topP: 0.5,
              topK: 10,
              maxTokens: 75,
              jsonMode: true,
              timeoutMs: 12000,
            });
            const judged = extractJsonObject(judgeRes.reply);
            if (
              judged &&
              (judged.onScript === false ||
                judged.answeredUser === false ||
                judged.staysInRole === false ||
                judged.advancesTopic === false ||
                judged.closesCleanly === false)
            ) {
              shouldSelfCorrect = true;
              correctionReason =
                typeof judged.fixHint === 'string' && judged.fixHint.trim()
                  ? judged.fixHint.trim()
                  : 'Draft drifted off-script, broke role, or ignored the student.';
            }
          } catch {
            // Proceed gracefully if fast judge call times out on a loaded tunnel
          }
        }

        if (shouldSelfCorrect) {
          selfCorrected = true;
          const forbiddenQs = prevAssistantLines
            .flatMap(extractQuestions)
            .slice(-3)
            .map((q) => `"${q.slice(0, 80)}"`)
            .join('; ');
          const rewriteDirective = `Student just said: "${lastUserText}"\n\nOFF-SCRIPT ERROR DETECTED: Your draft ("${result.reply.slice(0, 180)}") failed because: ${correctionReason}\nRewrite it NOW in EXACTLY 2 short Devanagari Hindi sentences strictly inside "${topicTitle || 'the active roleplay'}" (${scenarioPrompt.slice(0, 180)}).\n- Sentence 1 MUST directly answer "${lastUserText}".\n${
            isFinalTurn
              ? '- Sentence 2 MUST warmly close the scene with ZERO questions ("?").'
              : `- Sentence 2 MUST ask ONE brand-new question directly about "${topicTitle || 'this exact scene'}". NEVER repeat: ${forbiddenQs || prevAssistantText.slice(0, 80) || 'none'}.`
          }\n- Pure Devanagari Hindi ONLY. No English, no exam/quiz talk, no labels.`;

          const rewriteMessages = formatMessagesForModel(
            model,
            [
              ...rawConvo.slice(0, -1),
              { role: 'user', content: rewriteDirective },
            ],
            topicAnchor,
            memoryBrief
          );

          try {
            const retryResult = await callModelEndpoint({
              baseUrl: validation.baseUrl,
              apiFormat,
              model,
              messages: rewriteMessages,
              temperature: 0.08,
              topP: 0.65,
              topK: 15,
              maxTokens: isFinalTurn ? 180 : 220,
              stop: scriptStopTokens,
              timeoutMs: 30000,
            });
            let candidate = stripMetaLeaks(retryResult.reply);
            const verify = detectDeterministicDrift({
              reply: candidate,
              lastUserText,
              prevAssistantLines,
              topicKeywords,
              topicTitle,
              isFinalTurn,
              isQuizOrExam,
            });

            // Pass 2 clean-slate anchor rewrite (zero noisy history!) if Pass 1 still failed a hard check
            if (verify.hardFail) {
              const cleanSlateMessages = formatMessagesForModel(model, [
                {
                  role: 'system',
                  content: `You are playing ONE strict roleplay character inside "${topicTitle}". Role: ${scenarioPrompt.slice(0, 220)}. Output EXACTLY 2 short pure Devanagari Hindi sentences ONLY. No English, no labels, no generic fillers, no exam talk.`,
                },
                {
                  role: 'user',
                  content: `The student said: "${lastUserText}".\nReply in character: Sentence 1 directly reacts to "${lastUserText}". ${
                    isFinalTurn
                      ? 'Sentence 2 warmly ends the scene with ZERO questions.'
                      : `Sentence 2 asks ONE specific new question inside "${topicTitle}".`
                  }`,
                },
              ]);
              const lastResort = await callModelEndpoint({
                baseUrl: validation.baseUrl,
                apiFormat,
                model,
                messages: cleanSlateMessages,
                temperature: 0.0,
                topP: 0.5,
                topK: 10,
                maxTokens: 180,
                stop: scriptStopTokens,
                timeoutMs: 25000,
              });
              const cleanLast = stripMetaLeaks(lastResort.reply);
              if (cleanLast && /[\u0900-\u097F]/.test(cleanLast)) {
                candidate = cleanLast;
                result = { ...lastResort, reply: candidate };
              }
            } else if (candidate && /[\u0900-\u097F]/.test(candidate)) {
              result = { ...retryResult, reply: candidate };
            }
          } catch {
            // Keep original reply if self-correction times out
          }
        }

        // Enforce strict turn brevity & question count so the AI never rambles or refuses to wrap up
        result.reply = enforceQuestionLimit(result.reply, isFinalTurn ? 0 : 1);
        result.reply = capSentences(result.reply, maxSentences);
      } else if (isFinalTurn) {
        result.reply = capSentences(enforceQuestionLimit(result.reply, 0), 2);
      }

      res.json({ ...result, selfCorrected });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to reach Kaggle Ollama tunnel (gemma2:9b).',
      });
    }
  });

  app.post('/api/kaggle/analyze', async (req: Request, res: Response) => {
    const validation = await validateTunnelUrl(req.body?.tunnelUrl);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const task = typeof req.body?.task === 'string' ? req.body.task : 'correct';
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const context = typeof req.body?.context === 'string' ? req.body.context.trim() : '';
    const languageRaw = typeof req.body?.language === 'string' ? req.body.language.trim().toLowerCase() : 'hindi';
    const levelRaw = typeof req.body?.level === 'string' ? req.body.level.trim().toUpperCase() : 'B1';
    const level = ['A1', 'A2', 'B1', 'B2'].includes(levelRaw) ? levelRaw : 'B1';
    const langLabels: Record<string, string> = {
      hindi: 'Hindi',
      french: 'French',
      spanish: 'Spanish',
      russian: 'Russian',
      chinese: 'Mandarin Chinese',
      german: 'German',
      japanese: 'Japanese',
      italian: 'Italian',
    };
    const langName = langLabels[languageRaw] || 'Hindi';
    const isHindi = languageRaw === 'hindi';
    const model = typeof req.body?.model === 'string' ? req.body.model : 'gemma2:9b';
    const apiFormatRaw = typeof req.body?.apiFormat === 'string' ? req.body.apiFormat : 'auto';
    const allowedFormats: ApiFormat[] = ['auto', 'ollama-chat', 'ollama-generate', 'openai', 'custom'];
    const apiFormat: ApiFormat = allowedFormats.includes(apiFormatRaw as ApiFormat)
      ? (apiFormatRaw as ApiFormat)
      : 'auto';

    let systemPrompt = '';
    let userPrompt = '';

    if (task === 'correct') {
      systemPrompt = isHindi
        ? `You are a strict but fair Hindi ${level} grammar coach.
Fix ONLY genuine Hindi grammar errors (especially gender agreement का/की/के, postpositions ने/को/से/में/पर, and verb agreement) appropriate for CEFR ${level}.
CRITICAL RULES:
- Possessives (का/की/के, मेरा/मेरी/मेरे, उसका/उसकी/उसके) ALWAYS match the gender & number of the noun AFTER them, NEVER the owner.
  Common noun genders: कंप्यूटर (m.→का), फ़ोन (m.→का), कमरा/रूम (m.→का), घर (m.→का), नाम (m.→का), स्कूल (m.→का), गाड़ी (f.→की), किताब (f.→की), कहानी (f.→की), फ़िल्म (f.→की), मदद (f.→की), बहन (f.→की), माँ (f.→की), पिताजी (m. resp.→के), दोस्त (m.→का/के).
- Keep the student's natural words and loanwords (e.g. keep ऑफिस, रूम, फ़ोन, कंप्यूटर — do NOT replace them with कार्यालय, कक्ष, etc.).
- Ignore minor speech-to-text typos or missing punctuation.
- Return ONLY valid JSON:
{
  "hasError": boolean,
  "corrected": "corrected Hindi in Devanagari keeping the student's exact vocabulary",
  "romanized": "transliteration in Roman script",
  "englishMeaning": "short English meaning",
  "explanation": "1-2 clear English sentences explaining the exact fix (or compliment if already accurate)",
  "grammarTag": "Pick EXACTLY ONE: Gender Agreement | Postpositions | Verb Tense | Vocabulary | Sentence Order | Natural!"
}
RULE: If hasError is true, NEVER include "Natural!" in grammarTag.`
        : `You are a strict but fair ${langName} CEFR ${level} grammar coach.
Fix ONLY genuine ${langName} grammar, agreement, conjugation, or word-order errors suitable for a ${level} learner. Keep the student's natural intent and vocabulary.
Ignore minor speech-to-text typos or missing punctuation.
Return ONLY valid JSON:
{
  "hasError": boolean,
  "corrected": "corrected sentence in natural ${langName}",
  "romanized": "${languageRaw === 'japanese' ? 'romaji pronunciation' : languageRaw === 'chinese' ? 'pinyin with tone marks' : languageRaw === 'russian' ? 'phonetic Latin transliteration' : 'pronunciation guide or same text'}",
  "englishMeaning": "short English meaning",
  "explanation": "1-2 clear English sentences explaining the exact fix (or compliment if already accurate)",
  "grammarTag": "Pick EXACTLY ONE: Gender Agreement | Conjugation | Prepositions | Word Order | Vocabulary | Natural!"
}
RULE: If hasError is true, NEVER include "Natural!" in grammarTag.`;
      userPrompt = `Student ${langName} sentence (target level ${level}): "${text}"\nConversation context: ${context || `General ${level} ${langName} chat`}`;
    } else if (task === 'grade') {
      const qHindi = typeof req.body?.questionHindi === 'string' ? req.body.questionHindi.trim() : '';
      const qEnglish = typeof req.body?.questionEnglish === 'string' ? req.body.questionEnglish.trim() : '';
      const focusSkill = typeof req.body?.focusSkill === 'string' ? req.body.focusSkill.trim() : '';
      const targetHint = typeof req.body?.targetHint === 'string' ? req.body.targetHint.trim() : '';
      systemPrompt = `You are a STRICT, ACCURATE Hindi ${level} exam grader.
Grade the student's answer ONLY on:
  (A) Whether they actually answered the exact question on-topic.
  (B) Errors directly related to the Focus Skill: "${focusSkill || `General ${level} Hindi`}".

CRITICAL GRADING RULES (MUST OBEY):
1. IGNORE small unrelated things! Do NOT deduct points for:
   - Natural spoken loanwords (keep ऑफिस, फ़ोन, कंप्यूटर, रूम, स्कूल, ट्रेन — NEVER rewrite them to कार्यालय, कक्ष, etc.!).
   - Minor speech-to-text typos, missing danda (।), commas, or small spacing errors.
   - Minor unrelated wording choices that do NOT violate the Focus Skill.
2. BE STRICT about the Focus Skill itself! Every real mistake in "${focusSkill || 'the target grammar'}" MUST be caught accurately and listed in "focusChecks".
3. Hindi possessive & gender accuracy rule (NEVER get this backwards!):
   का / की / के and मेरा / मेरी / मेरे and उसका / उसकी / उसके and उनका / उनकी / उनके ALWAYS match the gender & number of the NOUN THAT FOLLOWS IT — NEVER the person who owns it!
   Gender cheat-sheet:
   - Masculine singular (use का / मेरा / उसका / उनका): कंप्यूटर, फ़ोन, कमरा, रूम, घर, नाम, स्कूल, ऑफिस, भाई, गाना, काम, शहर, खाना, पानी
   - Feminine singular (use की / मेरी / उसकी / उनकी): गाड़ी, किताब, कहानी, फ़िल्म, बहन, माँ, कुर्सी, मेज़, चाय, रोटी, जगह, भाषा, मदद, बारिश, छुट्टी
   - Plural / respectful masculine (use के / मेरे / उसके / उनके): पिताजी, दोस्त (pl.), बच्चे, माता-पिता, कपड़े, लोग
   Example:
   - "मेरी माँ का कंप्यूटर" (NOT "की कंप्यूटर" because कंप्यूटर is masculine!)
   - "मेरी बहन का फ़ोन" (NOT "की फोन" because फ़ोन is masculine!)
   - "मेरे पापा की गाड़ी" (NOT "का गाड़ी" or "उनके गाड़ी" because गाड़ी is feminine!)
4. Scoring Rubric (based strictly on task completion + Focus Skill ONLY):
   - 5/5 (Strong ${level}): Answered the question completely + 0 mistakes in Focus Skill (ignore small STT/loanword things!).
   - 4/5 (Good): Answered the question + 1 real mistake in Focus Skill.
   - 3/5 (Developing): Answered the question + 2 real mistakes in Focus Skill.
   - 2/5 (Needs Work): Partially answered OR 3+ real mistakes in Focus Skill.
   - 1/5 (Needs Work): Off-topic or did not answer the question.
5. In "corrected", ONLY fix the Focus Skill mistakes — keep the rest of the student's words intact!
6. Do NOT invent a new exam question. "replyHindi" must be 1-2 short warm sentences with ZERO question marks.

Return ONLY valid JSON:
{
  "score": 1,
  "verdict": "Needs Work | Developing | Good | Strong ${level}",
  "onTopic": true,
  "hasError": true,
  "corrected": "student's sentence with ONLY Focus Skill errors fixed (keep their exact nouns like कंप्यूटर, फ़ोन, रूम, गाड़ी, ऑफिस)",
  "romanized": "short transliteration",
  "englishMeaning": "short English meaning",
  "explanation": "1 crisp English sentence summarizing ONLY the Focus Skill performance and score",
  "focusChecks": [
    { "original": "exact wrong phrase from student", "better": "exact corrected phrase", "reason": "short exact reason in English" }
  ],
  "grammarTag": "Pick EXACTLY ONE: Gender Agreement | Postpositions | Verb Tense | Vocabulary | Sentence Order | Natural!",
  "replyHindi": "1-2 warm Devanagari Hindi sentences reacting briefly to their answer. ZERO questions!"
}`;
      userPrompt = `Fixed Test Topic: ${context || `Hindi ${level} Practice`}
Focus Skill (ONLY grade this + task completion): ${focusSkill || `General ${level} Hindi`}
Exact Question (Hindi): ${qHindi}
Exact Question (English): ${qEnglish}
${targetHint ? `Focus Rule Hint: ${targetHint}\n` : ''}Student's Hindi Answer: "${text}"`;
    } else if (task === 'quick-lookup') {
      const cacheKey = `${languageRaw}:${text.trim().toLowerCase()}`;
      const cached = quickLookupCache.get(cacheKey);
      if (cached) {
        res.json({ data: cached, thinking: '', modelUsed: 'cache' });
        return;
      }
      systemPrompt = `${langName}-to-English quick tooltip for a CEFR ${level} learner. Return ONLY compact JSON:
{"english":"2-4 word meaning","romanized":"pronunciation","partOfSpeech":"Noun|Verb|Adj|Adv|Prep|Expression"}`;
      userPrompt = `${langName} word: "${text}"`;
    } else if (task === 'lookup') {
      systemPrompt = `You are a ${langName}-to-English learner dictionary for a CEFR ${level} student. Return ONLY valid JSON:
{
  "hindi": "the word in ${langName}",
  "romanized": "pronunciation guide${languageRaw === 'japanese' ? ' (romaji)' : languageRaw === 'chinese' ? ' (pinyin with tone marks)' : languageRaw === 'russian' ? ' (phonetic transliteration)' : ''}",
  "english": "concise English meaning",
  "partOfSpeech": "Noun / Verb / Adjective / Preposition / Adverb / Expression",
  "exampleHindi": "natural ${level} ${langName} example sentence",
  "exampleEnglish": "English translation of the example"
}`;
      userPrompt = `${langName} word or phrase to explain: "${text}"\nSentence context: "${context}"`;
    } else if (task === 'translate') {
      systemPrompt = `Translate the given ${langName} text into natural, clear American English. Reply with ONLY the English translation, no notes.`;
      userPrompt = text;
    } else if (task === 'report') {
      systemPrompt = `You are a ${langName} speaking evaluator assessing CEFR ${level} performance (scale A1 → B2). Review the conversation transcript and return ONLY valid JSON:
{
  "overallSummary": "2-3 warm encouraging sentences in English summarizing strengths, fluency, and what will lift them to the next CEFR level",
  "b1LevelCheck": "A1 Foundations | Developing A2 | Solid ${level} | Ready for Next Level",
  "strengths": ["point 1", "point 2"],
  "focusAreas": ["specific grammar or vocab focus 1", "focus 2"],
  "suggestedDrills": ["topic/grammar drill suggestion 1", "suggestion 2"],
  "keyMistakes": [{"original": "...", "better": "...", "why": "..."}]
}`;
      userPrompt = `Topic / Test: ${context || `General ${level} ${langName} practice`}\nTranscript:\n${text}`;
    } else if (task === 'story') {
      systemPrompt = `You are a ${langName} storyteller writing a short, engaging dialogue/story (110-180 words) suited for a CEFR ${level} learner. Weave in the requested vocabulary words naturally. Return ONLY valid JSON:
{
  "titleHindi": "short title in ${langName}",
  "titleEnglish": "English title",
  "hindiStory": "paragraph text in ${langName}",
  "englishTranslation": "natural English translation",
  "comprehensionQuestion": "1 ${level}-level question in ${langName} with English hint"
}`;
      userPrompt = `Include these ${langName} vocabulary words: ${text}\nTheme: ${context || `Everyday ${langName} culture`}`;
    } else {
      res.status(400).json({ error: 'Unknown analysis task.' });
      return;
    }

    try {
      const formattedMessages = formatMessagesForModel(model, [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ]);
      const result = await callModelEndpoint({
        baseUrl: validation.baseUrl,
        apiFormat,
        model,
        messages: formattedMessages,
        temperature:
          task === 'story' ? 0.55 : task === 'grade' ? 0.05 : task === 'quick-lookup' ? 0.0 : 0.12,
        maxTokens:
          task === 'story' || task === 'report'
            ? 950
            : task === 'grade'
              ? 560
              : task === 'quick-lookup'
                ? 90
                : 420,
        jsonMode: task !== 'translate',
      });

      if (task === 'translate') {
        res.json({ translation: result.reply, thinking: result.thinking, modelUsed: result.modelUsed });
        return;
      }

      const parsed = extractJsonObject(result.reply);
      if (parsed && task === 'quick-lookup' && typeof parsed.english === 'string' && parsed.english.trim()) {
        const entry = {
          english: parsed.english.trim(),
          romanized: typeof parsed.romanized === 'string' ? parsed.romanized.trim() : '',
          partOfSpeech: typeof parsed.partOfSpeech === 'string' ? parsed.partOfSpeech.trim() : '',
        };
        if (quickLookupCache.size > 1500) quickLookupCache.clear();
        quickLookupCache.set(`${languageRaw}:${text.trim().toLowerCase()}`, entry);
        res.json({ data: entry, thinking: '', modelUsed: result.modelUsed });
        return;
      }
      if (parsed) {
        if (task === 'correct' || task === 'grade') {
          const hasError = Boolean(parsed.hasError);
          const rawTag = typeof parsed.grammarTag === 'string' ? parsed.grammarTag : '';
          if (!hasError) {
            parsed.grammarTag = 'Natural!';
          } else {
            const cleanedTags = rawTag
              .split(/[,/|]+/)
              .map((t) => t.trim())
              .filter((t) => t.length > 0 && !/^natural!?$/i.test(t));
            parsed.grammarTag = cleanedTags[0] || 'Grammar Fix';
          }
          if (task === 'grade') {
            if (Array.isArray(parsed.focusChecks)) {
              parsed.focusChecks = parsed.focusChecks
                .filter(
                  (fc: unknown): fc is { original: string; better: string; reason: string } =>
                    Boolean(fc && typeof fc === 'object') &&
                    typeof (fc as Record<string, unknown>).original === 'string' &&
                    typeof (fc as Record<string, unknown>).better === 'string'
                )
                .slice(0, 5)
                .map((fc) => ({
                  original: fc.original.trim(),
                  better: fc.better.trim(),
                  reason: typeof fc.reason === 'string' ? fc.reason.trim() : '',
                }))
                .filter((fc) => fc.original && fc.better && fc.original !== fc.better);
            } else {
              parsed.focusChecks = [];
            }

            const numScore = Number(parsed.score);
            const safeScore = Number.isFinite(numScore)
              ? Math.min(5, Math.max(1, Math.round(numScore)))
              : hasError
                ? 3
                : 5;
            parsed.score = safeScore;
            if (typeof parsed.verdict !== 'string' || !parsed.verdict.trim()) {
              parsed.verdict =
                safeScore >= 5 ? 'Strong B1/B2' : safeScore >= 4 ? 'Good' : safeScore >= 3 ? 'Developing' : 'Needs Work';
            }
            if (typeof parsed.replyHindi === 'string') {
              // Strip accidental trailing question sentences so Gemma never invents a random next exam question
              const cleaned = parsed.replyHindi
                .split(/(?<=[।.!?\n])\s+/)
                .filter((s) => !s.includes('?') && s.trim().length > 0)
                .join(' ')
                .trim();
              parsed.replyHindi = cleaned || 'अच्छा प्रयास है! मैंने आपका उत्तर जाँच लिया है।';
            }
          }
        }
        res.json({ data: parsed, thinking: result.thinking, modelUsed: result.modelUsed });
      } else {
        res.json({ data: null, rawReply: result.reply, thinking: result.thinking, modelUsed: result.modelUsed });
      }
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to reach Kaggle Ollama tunnel (gemma2:9b).',
      });
    }
  });

  // =========================================================================
  // Momen Deployed AI Agent GraphQL Proxy (anonymous runtime API, no admin token)
  // =========================================================================
  const MOMEN_GRAPHQL_ENDPOINT = 'https://villa.momen.app/zero/NyndxPePql7/api/graphql-v2';
  const MOMEN_AGENT_ID = 'jl9723q6n';

  async function callMomenGraphQL<T>(
    query: string,
    variables: Record<string, unknown>,
    timeoutMs = 20000
  ): Promise<T> {
    const res = await fetchWithTimeout(
      MOMEN_GRAPHQL_ENDPOINT,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ query, variables }),
      },
      timeoutMs
    );

    const payload = (await res.json().catch(() => null)) as {
      data?: T;
      errors?: Array<{ message?: string }>;
    } | null;

    if (!res.ok) {
      const msg = payload?.errors?.map((e) => e.message).filter(Boolean).join('; ');
      throw new Error(msg || `Momen API returned HTTP ${res.status}.`);
    }

    // Check GraphQL errors array even when HTTP returns 200
    if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
      const msg = payload.errors.map((e) => e.message || 'Unknown GraphQL error').join('; ');
      throw new Error(`Momen GraphQL error: ${msg}`);
    }

    if (!payload?.data) {
      throw new Error('Momen API returned an empty data payload.');
    }

    return payload.data;
  }

  function asCleanString(val: unknown, maxLen: number, fallback = ''): string {
    if (typeof val !== 'string') return fallback;
    return val.trim().slice(0, maxLen);
  }

  app.post('/api/momen/start', async (req: Request, res: Response) => {
    const body = req.body || {};
    const firstMessage = asCleanString(body.firstMessage, 2000);
    if (!firstMessage) {
      res.status(400).json({ error: 'firstMessage is required.' });
      return;
    }

    const inputArgs = {
      chpjsk3t6: asCleanString(body.tutorName, 80, 'मीरा'),
      l38ev075y: asCleanString(body.topicTitle, 200, 'Hindi Conversation'),
      j5r37hhxf: asCleanString(body.topicTitleHindi, 200, 'हिंदी बातचीत'),
      os5o9r2e3: asCleanString(body.category, 80, 'Everyday Life'),
      fkvpq027q: asCleanString(body.level, 16, 'B1'),
      y8huo1i67: asCleanString(body.scenarioInstructions, 2000, 'Hold a natural Hindi conversation.'),
      s5ck2wtza: asCleanString(body.targetVocab, 500, ''),
      pzla9mnvu: asCleanString(body.studentName, 80, 'Student'),
      f542bm3j7: String(Math.max(1, Number(body.currentTurn) || 1)),
      mqvtr2ty1: String(Math.max(1, Number(body.targetTurns) || 5)),
      kqjjyd23y: firstMessage,
    };

    try {
      const data = await callMomenGraphQL<{ fz_zai_create_conversation?: number | string }>(
        `mutation StartHindiPractice($agentId: String!, $inputArgs: Map_String_ObjectScalar!) {
          fz_zai_create_conversation(zaiConfigId: $agentId, inputArgs: $inputArgs)
        }`,
        {
          agentId: MOMEN_AGENT_ID,
          inputArgs,
        }
      );

      const conversationId = Number(data.fz_zai_create_conversation);
      if (!Number.isFinite(conversationId) || conversationId <= 0) {
        res.status(502).json({ error: 'Momen did not return a valid conversationId.' });
        return;
      }

      res.json({ conversationId });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to start Momen Hindi practice session.',
      });
    }
  });

  app.post('/api/momen/continue', async (req: Request, res: Response) => {
    const conversationId = Number(req.body?.conversationId);
    const text = asCleanString(req.body?.text, 2000);
    if (!Number.isFinite(conversationId) || conversationId <= 0) {
      res.status(400).json({ error: 'Valid conversationId is required.' });
      return;
    }
    if (!text) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }

    try {
      const data = await callMomenGraphQL<{ fz_zai_send_ai_message?: number | string | null }>(
        `mutation ContinueHindiPractice($conversationId: Long!, $text: String) {
          fz_zai_send_ai_message(conversationId: $conversationId, text: $text)
        }`,
        {
          conversationId,
          text,
        }
      );

      res.json({ ok: true, messageId: data.fz_zai_send_ai_message ?? null });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to send message to Momen tutor.',
      });
    }
  });

  app.post('/api/momen/result', async (req: Request, res: Response) => {
    const conversationId = Number(req.body?.conversationId);
    if (!Number.isFinite(conversationId) || conversationId <= 0) {
      res.status(400).json({ error: 'Valid conversationId is required.' });
      return;
    }

    try {
      const data = await callMomenGraphQL<{
        fz_zai_conversation_result?: {
          conversationId?: number | string;
          status?: string;
          data?: string | null;
        } | null;
      }>(
        `query ReadHindiReply($conversationId: Long!) {
          fz_zai_conversation_result(conversationId: $conversationId) {
            conversationId
            status
            data
          }
        }`,
        { conversationId }
      );

      const result = data.fz_zai_conversation_result;
      if (!result) {
        res.status(502).json({ error: 'No conversation result returned by Momen.' });
        return;
      }

      res.json({
        conversationId: Number(result.conversationId) || conversationId,
        status: result.status || 'UNKNOWN',
        data: result.data ?? null,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to fetch reply from Momen tutor.',
      });
    }
  });

  // =========================================================================
  // Personalized Session Feedback Report & Inline Turn Grammar Check (Gemini)
  // =========================================================================
  const REPORT_LANG_LABELS: Record<string, string> = {
    hindi: 'Hindi',
    french: 'French',
    spanish: 'Spanish',
    russian: 'Russian',
    chinese: 'Mandarin Chinese',
    german: 'German',
    japanese: 'Japanese',
    italian: 'Italian',
  };

  app.post('/api/report', async (req: Request, res: Response) => {
    if (!geminiAi) {
      res.status(500).json({
        error: 'Feedback evaluation service is not configured. Check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const cleanedMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    for (const m of rawMessages) {
      if (m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string') {
        const text = m.content.trim();
        if (text) cleanedMessages.push({ role: m.role, content: text });
      }
    }

    const studentMessages = cleanedMessages.filter((m) => m.role === 'user');
    if (studentMessages.length === 0) {
      res.status(400).json({
        error: 'Send at least one reply in the conversation before generating a feedback report.',
      });
      return;
    }

    const languageRaw =
      typeof req.body?.language === 'string' ? req.body.language.trim().toLowerCase() : 'hindi';
    const langName = REPORT_LANG_LABELS[languageRaw] || 'Hindi';
    const levelRaw =
      typeof req.body?.level === 'string' ? req.body.level.trim().toUpperCase() : 'A1';
    const level = ['A1', 'A2', 'B1', 'B2'].includes(levelRaw) ? levelRaw : 'A1';
    const topicTitle = asCleanString(req.body?.topicTitle, 200, `${level} ${langName} Practice`);
    const topicCategory = asCleanString(req.body?.topicCategory, 80, 'Conversation');
    const scenarioPrompt = asCleanString(req.body?.scenarioPrompt, 600, '');
    const targetVocab = asCleanString(req.body?.targetVocab, 400, '');

    const transcriptLines = cleanedMessages
      .slice(-40)
      .map((m, i) => `${i + 1}. ${m.role === 'user' ? 'STUDENT' : 'TUTOR'}: ${m.content}`)
      .join('\n');

    const studentAuditList = studentMessages
      .slice(-20)
      .map((m, i) => `Student Turn ${i + 1}: "${m.content}"`)
      .join('\n');

    const systemInstruction = `You are a rigorous, honest ${langName} language evaluator assessing a CEFR ${level} learner.
Your job is to produce a deeply personalized, accurate Feedback Report based STRICTLY on what the STUDENT actually wrote in the transcript.

CRITICAL EVALUATION RULES:
1. NO GENERIC PRAISE OR EMPTY REPORTS: Never give cookie-cutter compliments ("stayed focused on the scenario", "review unfamiliar words"). Every single strength, focus area, drill, and correction MUST directly reference real phrases, words, or grammar patterns from the STUDENT turns below.
2. CATCH EVERY REAL MISTAKE: Carefully inspect EVERY Student Turn verbatim for:
   - Grammar & agreement errors (gender, plural/number, articles, cases, postpositions/prepositions, verb conjugation/tense/aspect, word order).
   - Vocabulary, wrong word choice, script/spelling/transliteration mistakes that distort meaning or break grammar.
   - Unnatural English fallback words mixed in where ${langName} is expected (unless minor natural loanwords like "phone", "train", "metro", "bus", "coffee", "hotel" that native speakers commonly use).
   - Register/politeness mismatches (tu/vous, Sie/du, है/हैं, です/ます) or off-topic/fragmented replies that fail to answer what the Tutor asked.
3. VERBATIM QUOTES IN "keyMistakes":
   - Each entry's "original" MUST copy the exact problematic phrase or sentence from the Student Turn verbatim (never paraphrase or invent text the student didn't write).
   - "better" MUST show the natural corrected ${langName} sentence preserving the student's intended meaning at CEFR ${level}.
   - "why" MUST explain the exact grammar, agreement, vocabulary, or phrasing rule in crisp plain English (1–2 sentences).
   - Include up to 8 highest-impact mistakes. Only return an empty keyMistakes array if EVERY Student Turn is genuinely accurate and natural for CEFR ${level}.
4. HONEST CEFR LEVEL CHECK: Set "b1LevelCheck" to an accurate verdict relative to target ${level}, such as "Needs ${level} Foundations", "Developing ${level}", "Solid ${level}", or "Ready for Next Level".
5. SPECIFIC DRILLS: "suggestedDrills" must contain 2–3 concrete mini-exercises using the exact grammar points or vocabulary the student struggled with in this session.`;

    const promptInput = `Target Language: ${langName}
Target CEFR Level: ${level}
Lesson Topic: ${topicTitle} (${topicCategory})
${scenarioPrompt ? `Scenario Goal: ${scenarioPrompt}\n` : ''}${targetVocab ? `Target Vocabulary: ${targetVocab}\n` : ''}
STUDENT TURNS TO AUDIT WORD-BY-WORD (${studentMessages.length} turns):
${studentAuditList}

FULL CONVERSATION TRANSCRIPT:
${transcriptLines}`;

    try {
      const interaction = await geminiAi.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: promptInput,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              overallSummary: {
                type: 'string',
                description:
                  '2-3 specific, honest English sentences summarizing performance, referencing actual student quotes/phrases, and naming the main thing to improve.',
              },
              b1LevelCheck: {
                type: 'string',
                description: `Concise CEFR verdict relative to ${level}, e.g. Developing ${level}, Solid ${level}, or Ready for Next Level.`,
              },
              strengths: {
                type: 'array',
                items: { type: 'string' },
                description:
                  '2-3 specific things the student did well, citing exact phrases or choices they wrote.',
              },
              focusAreas: {
                type: 'array',
                items: { type: 'string' },
                description:
                  '2-4 concrete grammar, vocabulary, agreement, or phrasing areas the student needs to fix based on this transcript.',
              },
              suggestedDrills: {
                type: 'array',
                items: { type: 'string' },
                description:
                  '2-3 specific practice tasks or example sentences directly targeting the errors observed in this chat.',
              },
              keyMistakes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    original: {
                      type: 'string',
                      description: 'Exact verbatim quote of what the student wrote that contains an error or sounds unnatural.',
                    },
                    better: {
                      type: 'string',
                      description: `Natural corrected sentence in ${langName}.`,
                    },
                    why: {
                      type: 'string',
                      description: 'Clear English explanation of the exact error and rule.',
                    },
                  },
                  required: ['original', 'better', 'why'],
                },
                description: 'Specific grammar, vocabulary, agreement, or phrasing mistakes found in the student messages.',
              },
            },
            required: [
              'overallSummary',
              'b1LevelCheck',
              'strengths',
              'focusAreas',
              'suggestedDrills',
              'keyMistakes',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      const parsed = extractJsonObject(rawText);
      if (!parsed) {
        res.status(502).json({
          error: 'Could not parse the evaluation report returned by AI. Please try again.',
        });
        return;
      }

      const toCleanList = (val: unknown, max = 5): string[] =>
        Array.isArray(val)
          ? val
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .map((x) => x.trim())
              .slice(0, max)
          : [];

      const rawMistakes = Array.isArray(parsed.keyMistakes) ? parsed.keyMistakes : [];
      const seenOriginals = new Set<string>();
      const keyMistakes = rawMistakes
        .filter(
          (km): km is { original: string; better: string; why: string } =>
            Boolean(km && typeof km === 'object') &&
            typeof (km as Record<string, unknown>).original === 'string' &&
            typeof (km as Record<string, unknown>).better === 'string' &&
            typeof (km as Record<string, unknown>).why === 'string'
        )
        .map((km) => ({
          original: km.original.trim(),
          better: km.better.trim(),
          why: km.why.trim(),
        }))
        .filter((km) => {
          if (!km.original || !km.better || km.original === km.better) return false;
          const k = km.original.toLowerCase();
          if (seenOriginals.has(k)) return false;
          seenOriginals.add(k);
          return true;
        })
        .slice(0, 8);

      const report = {
        overallSummary:
          typeof parsed.overallSummary === 'string' && parsed.overallSummary.trim()
            ? parsed.overallSummary.trim()
            : `Evaluated ${studentMessages.length} ${langName} response(s) for ${topicTitle}.`,
        b1LevelCheck:
          typeof parsed.b1LevelCheck === 'string' && parsed.b1LevelCheck.trim()
            ? parsed.b1LevelCheck.trim()
            : `Developing ${level}`,
        strengths: toCleanList(parsed.strengths, 4),
        focusAreas: toCleanList(parsed.focusAreas, 4),
        suggestedDrills: toCleanList(parsed.suggestedDrills, 4),
        keyMistakes,
        generatedAt: new Date().toISOString(),
      };

      res.json({ report });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to evaluate session report.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/analyze-turn', async (req: Request, res: Response) => {
    if (!geminiAi) {
      res.status(500).json({ error: 'Grammar check service is not configured.' });
      return;
    }

    const studentText = asCleanString(req.body?.studentText, 1200);
    if (!studentText) {
      res.status(400).json({ error: 'studentText is required.' });
      return;
    }

    const languageRaw =
      typeof req.body?.language === 'string' ? req.body.language.trim().toLowerCase() : 'hindi';
    const langName = REPORT_LANG_LABELS[languageRaw] || 'Hindi';
    const levelRaw =
      typeof req.body?.level === 'string' ? req.body.level.trim().toUpperCase() : 'A1';
    const level = ['A1', 'A2', 'B1', 'B2'].includes(levelRaw) ? levelRaw : 'A1';
    const tutorPrompt = asCleanString(req.body?.tutorPrompt, 500, '');
    const topicTitle = asCleanString(req.body?.topicTitle, 180, `${level} ${langName}`);

    const systemInstruction = `You are a strict, helpful ${langName} CEFR ${level} grammar coach.
Check the student's single response for genuine ${langName} grammar, agreement, conjugation, postposition/preposition, word-order, or meaning-changing vocabulary errors (and check whether it makes sense in context of the tutor's prompt).
Keep natural spoken loanwords and minor punctuation/capitalization quirks intact unless grammatically wrong.
If hasError is true, NEVER use "Natural!" as grammarTag.`;

    const promptInput = `Topic: ${topicTitle}
${tutorPrompt ? `Tutor's preceding line: "${tutorPrompt}"\n` : ''}Student wrote: "${studentText}"`;

    try {
      const interaction = await geminiAi.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: promptInput,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              hasError: { type: 'boolean' },
              corrected: {
                type: 'string',
                description: `Corrected ${langName} sentence (or original sentence if already accurate).`,
              },
              romanized: {
                type: 'string',
                description: 'Concise pronunciation guide in Latin script.',
              },
              englishMeaning: {
                type: 'string',
                description: 'Concise English meaning of the corrected sentence.',
              },
              explanation: {
                type: 'string',
                description: '1-2 crisp English sentences explaining the exact fix or what made it accurate.',
              },
              grammarTag: {
                type: 'string',
                description:
                  'Exact category: Gender Agreement | Postpositions | Prepositions | Conjugation | Verb Tense | Word Order | Vocabulary | Natural!',
              },
            },
            required: ['hasError', 'corrected', 'romanized', 'englishMeaning', 'explanation', 'grammarTag'],
          },
        },
      });

      const parsed = extractJsonObject(interaction.output_text?.trim() || '');
      if (!parsed) {
        res.status(502).json({ error: 'Unable to parse grammar check response.' });
        return;
      }

      const hasError = Boolean(parsed.hasError);
      const rawTag = typeof parsed.grammarTag === 'string' ? parsed.grammarTag.trim() : '';
      const grammarTag = !hasError
        ? 'Natural!'
        : /^natural!?$/i.test(rawTag) || !rawTag
          ? 'Grammar Fix'
          : rawTag;

      res.json({
        correction: {
          hasError,
          corrected:
            typeof parsed.corrected === 'string' && parsed.corrected.trim()
              ? parsed.corrected.trim()
              : studentText,
          romanized: typeof parsed.romanized === 'string' ? parsed.romanized.trim() : '',
          englishMeaning:
            typeof parsed.englishMeaning === 'string' ? parsed.englishMeaning.trim() : '',
          explanation:
            typeof parsed.explanation === 'string' ? parsed.explanation.trim() : '',
          grammarTag,
        },
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to analyze turn right now.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`UniSpeak server listening on http://localhost:${port}`);
  });
}

startServer();
