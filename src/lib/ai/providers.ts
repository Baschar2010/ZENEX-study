import type { AiConfig } from '../types';
import { AiError, type AiMessage, type AiResult, type ChatOptions } from './types';

const DEFAULT_TIMEOUT = 120_000;

function cleanBase(base: string): string {
  return base.trim().replace(/\/+$/, '');
}

function dataUrlParts(dataUrl: string): { mime: string; base64: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return { mime: 'image/jpeg', base64: dataUrl };
  return { mime: match[1], base64: match[2] };
}

async function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, timeoutMs: number, external?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Zeitüberschreitung', 'TimeoutError')), timeoutMs);
  const onAbort = () => controller.abort(external?.reason);
  external?.addEventListener('abort', onAbort, { once: true });
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
    external?.removeEventListener('abort', onAbort);
  }
}

async function readError(response: Response): Promise<string> {
  let detail = '';
  try {
    const text = await response.text();
    const parsed = JSON.parse(text) as { error?: { message?: string } | string; message?: string };
    if (typeof parsed.error === 'string') detail = parsed.error;
    else if (parsed.error?.message) detail = parsed.error.message;
    else if (parsed.message) detail = parsed.message;
    else detail = text.slice(0, 300);
  } catch {
    detail = response.statusText;
  }
  return detail.trim();
}

function mapHttpError(status: number, detail: string): AiError {
  if (status === 401 || status === 403) {
    return new AiError(`Zugriff verweigert (${status}). Bitte API-Schlüssel und Modellrechte prüfen. ${detail}`, 'auth');
  }
  if (status === 429) {
    return new AiError(`Anbieter-Limit erreicht (429). Bitte später erneut versuchen oder ein anderes Modell wählen. ${detail}`, 'rate', true);
  }
  if (status === 404) {
    return new AiError(`Endpunkt oder Modell nicht gefunden (404). Base-URL/Modell prüfen. ${detail}`, 'config');
  }
  if (status >= 500) {
    return new AiError(`Der KI-Anbieter meldet einen Serverfehler (${status}). ${detail}`, 'server', true);
  }
  return new AiError(`KI-Anfrage fehlgeschlagen (${status}). ${detail}`, 'server');
}

function networkError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  if (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
    return new AiError('Die KI-Anfrage hat zu lange gedauert und wurde abgebrochen.', 'timeout', true);
  }
  const message = error instanceof Error ? error.message : String(error);
  return new AiError(
    `Netzwerkfehler${message ? ` (${message})` : ''}. Prüfe Internetverbindung, Base-URL und CORS-Freigaben des Anbieters.`,
    'network',
    true,
  );
}

async function requestJson(url: string, init: RequestInit, timeoutMs: number, signal?: AbortSignal): Promise<unknown> {
  return withTimeout(async (innerSignal) => {
    const response = await fetch(url, { ...init, signal: innerSignal });
    if (!response.ok) throw mapHttpError(response.status, await readError(response));
    try {
      return await response.json();
    } catch {
      throw new AiError('Der Anbieter hat keine gültige JSON-Antwort geliefert.', 'server');
    }
  }, timeoutMs, signal);
}

function openAiMessages(messages: AiMessage[]) {
  return messages.map((message) => {
    if (!message.images?.length) return { role: message.role, content: message.content };
    const parts: unknown[] = [];
    if (message.content) parts.push({ type: 'text', text: message.content });
    for (const image of message.images) {
      parts.push({ type: 'image_url', image_url: { url: image.dataUrl } });
    }
    return { role: message.role, content: parts };
  });
}

async function callOpenAiCompatible(config: AiConfig, key: string | null, messages: AiMessage[], options: ChatOptions): Promise<AiResult> {
  const base = cleanBase(config.baseUrl) || 'https://api.openai.com/v1';
  const model = config.model.trim() || 'gpt-5.2-chat-latest';
  if (!key && !/localhost|127\.0\.0\.1|192\.168\.|10\./.test(base)) {
    throw new AiError('Für diesen Anbieter ist ein API-Schlüssel erforderlich.', 'no-key');
  }
  const body: Record<string, unknown> = {
    model,
    messages: openAiMessages(messages),
    temperature: options.temperature ?? config.temperature,
  };
  if (options.maxTokens) body.max_tokens = options.maxTokens;
  if (options.json) body.response_format = { type: 'json_object' };
  const payload = (await requestJson(
    `${base}/chat/completions`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify(body),
    },
    options.timeoutMs ?? DEFAULT_TIMEOUT,
    options.signal,
  )) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = payload.choices?.[0]?.message?.content ?? '';
  if (!text) throw new AiError('Der Anbieter hat eine leere Antwort geliefert.', 'server');
  return { text, model, provider: config.provider, usage: { input: payload.usage?.prompt_tokens, output: payload.usage?.completion_tokens } };
}

async function callGemini(config: AiConfig, key: string | null, messages: AiMessage[], options: ChatOptions): Promise<AiResult> {
  if (!key) throw new AiError('Für Gemini ist ein API-Schlüssel erforderlich.', 'no-key');
  const base = cleanBase(config.baseUrl) || 'https://generativelanguage.googleapis.com/v1beta';
  const model = config.model.trim() || 'gemini-3.5-flash';
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [
        ...(message.content ? [{ text: message.content }] : []),
        ...(message.images ?? []).map((image) => {
          const parts = dataUrlParts(image.dataUrl);
          return { inline_data: { mime_type: parts.mime, data: parts.base64 } };
        }),
      ],
    }));
  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: options.temperature ?? config.temperature,
      ...(options.maxTokens ? { maxOutputTokens: options.maxTokens } : {}),
      ...(options.json ? { responseMimeType: 'application/json' } : {}),
    },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  const payload = (await requestJson(
    `${base}/models/${encodeURIComponent(model)}:generateContent`,
    { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) },
    options.timeoutMs ?? DEFAULT_TIMEOUT,
    options.signal,
  )) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    promptFeedback?: { blockReason?: string };
  };
  if (payload.promptFeedback?.blockReason) {
    throw new AiError(`Gemini hat die Anfrage blockiert (${payload.promptFeedback.blockReason}).`, 'server');
  }
  const text = payload.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text) throw new AiError('Gemini hat eine leere Antwort geliefert.', 'server');
  return {
    text,
    model,
    provider: config.provider,
    usage: { input: payload.usageMetadata?.promptTokenCount, output: payload.usageMetadata?.candidatesTokenCount },
  };
}

async function callAnthropic(config: AiConfig, key: string | null, messages: AiMessage[], options: ChatOptions): Promise<AiResult> {
  if (!key) throw new AiError('Für Anthropic ist ein API-Schlüssel erforderlich.', 'no-key');
  const base = cleanBase(config.baseUrl) || 'https://api.anthropic.com/v1';
  const model = config.model.trim() || 'claude-sonnet-4-5-20250929';
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const converted = messages
    .filter((m) => m.role !== 'system')
    .map((message) => ({
      role: message.role === 'assistant' ? 'assistant' : 'user',
      content: [
        ...(message.content ? [{ type: 'text', text: message.content }] : []),
        ...(message.images ?? []).map((image) => {
          const parts = dataUrlParts(image.dataUrl);
          return { type: 'image', source: { type: 'base64', media_type: parts.mime, data: parts.base64 } };
        }),
      ],
    }));
  const body: Record<string, unknown> = {
    model,
    max_tokens: options.maxTokens ?? 4096,
    temperature: options.temperature ?? config.temperature,
    messages: converted,
  };
  if (system) body.system = system;
  if (options.json) body.system = `${system}\n\nAntworte ausschließlich mit gültigem JSON ohne Markdown-Zäune.`;
  const payload = (await requestJson(
    `${base}/messages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
    },
    options.timeoutMs ?? DEFAULT_TIMEOUT,
    options.signal,
  )) as { content?: { type: string; text?: string }[]; usage?: { input_tokens?: number; output_tokens?: number } };
  const text = payload.content?.filter((c) => c.type === 'text').map((c) => c.text ?? '').join('') ?? '';
  if (!text) throw new AiError('Anthropic hat eine leere Antwort geliefert.', 'server');
  return {
    text,
    model,
    provider: config.provider,
    usage: { input: payload.usage?.input_tokens, output: payload.usage?.output_tokens },
  };
}

async function callOllama(config: AiConfig, messages: AiMessage[], options: ChatOptions): Promise<AiResult> {
  const base = cleanBase(config.baseUrl) || 'http://localhost:11434';
  const model = config.model.trim() || 'llama3.1:8b';
  const body: Record<string, unknown> = {
    model,
    stream: false,
    messages: messages.map((message) => ({
      role: message.role,
      content: message.content,
      ...(message.images?.length ? { images: message.images.map((image) => dataUrlParts(image.dataUrl).base64) } : {}),
    })),
    options: { temperature: options.temperature ?? config.temperature },
  };
  if (options.json) body.format = 'json';
  const payload = (await requestJson(
    `${base}/api/chat`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    options.timeoutMs ?? DEFAULT_TIMEOUT,
    options.signal,
  )) as { message?: { content?: string } };
  const text = payload.message?.content ?? '';
  if (!text) throw new AiError('Ollama hat eine leere Antwort geliefert. Läuft das Modell?', 'server');
  return { text, model, provider: config.provider };
}

export async function callProvider(
  config: AiConfig,
  key: string | null,
  messages: AiMessage[],
  options: ChatOptions = {},
): Promise<AiResult> {
  try {
    switch (config.provider) {
      case 'openai':
        return await callOpenAiCompatible(config, key, messages, options);
      case 'gemini':
        return await callGemini(config, key, messages, options);
      case 'anthropic':
        return await callAnthropic(config, key, messages, options);
      case 'ollama':
        return await callOllama(config, messages, options);
      case 'offline':
        throw new AiError('Der Offline-Modus nutzt keine externe KI. Bitte in den Einstellungen einen Anbieter wählen.', 'config');
      default:
        throw new AiError('Unbekannter KI-Anbieter.', 'config');
    }
  } catch (error) {
    throw networkError(error);
  }
}
