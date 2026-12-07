import type { AiConfig } from '../types';
import { loadApiKey } from '../crypto';
import { useSettings, PROVIDER_META } from '../../store/settings';
import { extractJson } from '../utils';
import { callProvider } from './providers';
import { AiError, type AiImage, type AiMessage, type AiResult, type ChatOptions } from './types';
import type { PromptPair } from './prompts';

export { AiError } from './types';
export type { AiMessage, AiImage, AiResult };

export interface AiAvailability {
  ready: boolean;
  provider: AiConfig['provider'];
  label: string;
  reason: string;
}

export function aiAvailability(config: AiConfig = useSettings.getState().ai): AiAvailability {
  const meta = PROVIDER_META[config.provider];
  if (config.provider === 'offline') {
    return { ready: false, provider: 'offline', label: meta.label, reason: 'Vorlagenbasierter Modus ohne KI. Für freie Themen einen Anbieter verbinden.' };
  }
  if (config.provider !== 'ollama' && !config.hasKey) {
    return { ready: false, provider: config.provider, label: meta.label, reason: 'Kein API-Schlüssel hinterlegt.' };
  }
  return { ready: true, provider: config.provider, label: meta.label, reason: `${meta.label}${config.model ? ` · ${config.model}` : ''}` };
}

export function isAiReady(config: AiConfig = useSettings.getState().ai): boolean {
  return aiAvailability(config).ready;
}

export async function aiChat(messages: AiMessage[], options: ChatOptions = {}): Promise<AiResult> {
  const config = useSettings.getState().ai;
  if (config.provider === 'offline') {
    throw new AiError('Offline-Modus aktiv. Bitte zuerst einen KI-Anbieter in den Einstellungen verbinden.', 'config');
  }
  const key = await loadApiKey(config.provider);
  if (config.provider !== 'ollama' && !key) {
    throw new AiError('Kein API-Schlüssel gefunden. Bitte in den Einstellungen hinterlegen.', 'no-key');
  }
  return callProvider(config, key, messages, {
    temperature: config.temperature,
    ...options,
  });
}

export async function aiJson<T>(prompt: PromptPair, options: ChatOptions = {}): Promise<{ data: T; result: AiResult }> {
  const baseMessages: AiMessage[] = [
    { role: 'system', content: `${prompt.system}\n\nAntworte ausschließlich mit gültigem JSON. Keine Erklärungen außerhalb des JSON.` },
    { role: 'user', content: prompt.user },
  ];
  const first = await aiChat(baseMessages, { ...options, json: true });
  const parsed = extractJson<T>(first.text);
  if (parsed) return { data: parsed, result: first };

  // One repair attempt – some OpenAI-compatible endpoints ignore response_format.
  const repair = await aiChat(
    [
      ...baseMessages,
      { role: 'assistant', content: first.text.slice(0, 4000) },
      { role: 'user', content: 'Deine Antwort war kein gültiges JSON. Liefere jetzt NUR das korrekte JSON-Objekt, ohne Markdown, ohne Kommentare.' },
    ],
    { ...options, json: true },
  );
  const repaired = extractJson<T>(repair.text);
  if (!repaired) {
    throw new AiError('Die KI-Antwort konnte nicht als JSON gelesen werden. Bitte erneut versuchen oder ein anderes Modell wählen.', 'parse', true);
  }
  return { data: repaired, result: repair };
}

export async function testAiConnection(): Promise<{ ok: boolean; message: string; ms: number }> {
  const started = performance.now();
  try {
    const result = await aiChat(
      [
        { role: 'system', content: 'Antworte knapp auf Deutsch.' },
        { role: 'user', content: 'Antworte nur mit dem Wort: verbunden' },
      ],
      { maxTokens: 20, timeoutMs: 45_000 },
    );
    const ms = Math.round(performance.now() - started);
    return { ok: true, message: `Verbindung erfolgreich (${result.model}) in ${ms} ms.`, ms };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unbekannter Fehler';
    return { ok: false, message, ms: Math.round(performance.now() - started) };
  }
}

export async function fetchAiText(prompt: PromptPair, options: ChatOptions = {}): Promise<AiResult> {
  return aiChat(
    [
      { role: 'system', content: prompt.system },
      { role: 'user', content: prompt.user },
    ],
    options,
  );
}

export function imageMessage(dataUrl: string): AiImage {
  const mime = dataUrl.match(/^data:([^;]+);base64,/)?.[1] ?? 'image/jpeg';
  return { dataUrl, mime };
}
