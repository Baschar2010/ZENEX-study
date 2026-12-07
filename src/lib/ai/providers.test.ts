import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../../store/settings';
import { AiError } from './types';
import { callProvider } from './providers';

const messages = [{ role: 'system' as const, content: 'Antworte auf Deutsch.' }, { role: 'user' as const, content: 'Erkläre Prozentrechnung.' }];
const imageMessages = [{ role: 'user' as const, content: 'Lies das Blatt.', images: [{ dataUrl: 'data:image/png;base64,aGVsbG8=', mime: 'image/png' }] }];
const config = (provider: 'openai' | 'gemini' | 'anthropic' | 'ollama' | 'offline') => ({ ...defaultSettings.ai, provider, hasKey: provider !== 'offline' && provider !== 'ollama', model: 'test-model', baseUrl: `https://${provider}.example/v1` });
const jsonResponse = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('provider request contracts', () => {
  it('sends OpenAI-compatible chat with bearer auth and extracts answer and usage', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: 'Prozent bedeutet Hundertstel.' } }], usage: { prompt_tokens: 8, completion_tokens: 5 } }));
    vi.stubGlobal('fetch', fetch);
    const result = await callProvider(config('openai'), 'secret-test', messages);
    expect(String(fetch.mock.calls[0]?.[0])).toBe('https://openai.example/v1/chat/completions');
    expect(fetch.mock.calls[0]?.[1].headers.Authorization).toBe('Bearer secret-test');
    expect(JSON.parse(fetch.mock.calls[0]?.[1].body).messages).toEqual(messages);
    expect(result).toMatchObject({ text: 'Prozent bedeutet Hundertstel.', provider: 'openai', usage: { input: 8, output: 5 } });
  });

  it('sends Gemini API key only in the header and converts system and image content', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ candidates: [{ content: { parts: [{ text: 'Gemini-Antwort' }] } }], usageMetadata: { promptTokenCount: 6 } }));
    vi.stubGlobal('fetch', fetch);
    const result = await callProvider(config('gemini'), 'secret-test', [...messages, ...imageMessages]);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).not.toContain('secret-test');
    expect(init.headers['x-goog-api-key']).toBe('secret-test');
    const body = JSON.parse(init.body);
    expect(body.systemInstruction.parts[0].text).toBe('Antworte auf Deutsch.');
    expect(body.contents.at(-1).parts.at(-1).inline_data).toEqual({ mime_type: 'image/png', data: 'aGVsbG8=' });
    expect(result).toMatchObject({ text: 'Gemini-Antwort', provider: 'gemini', usage: { input: 6 } });
  });

  it('sends Anthropic messages with required version and image blocks', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ content: [{ type: 'text', text: 'Claude-Antwort' }], usage: { input_tokens: 4, output_tokens: 9 } }));
    vi.stubGlobal('fetch', fetch);
    const result = await callProvider(config('anthropic'), 'secret-test', [...messages, ...imageMessages]);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe('https://anthropic.example/v1/messages');
    expect(init.headers['x-api-key']).toBe('secret-test');
    expect(init.headers['anthropic-version']).toBe('2023-06-01');
    expect(JSON.parse(init.body).messages.at(-1).content.at(-1).source).toMatchObject({ media_type: 'image/png', data: 'aGVsbG8=' });
    expect(result).toMatchObject({ text: 'Claude-Antwort', provider: 'anthropic', usage: { input: 4, output: 9 } });
  });

  it('sends Ollama chat and image payload without API key', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ message: { content: 'Lokale Antwort' } }));
    vi.stubGlobal('fetch', fetch);
    const result = await callProvider(config('ollama'), null, imageMessages);
    expect(String(fetch.mock.calls[0]?.[0])).toBe('https://ollama.example/v1/api/chat');
    expect(JSON.parse(fetch.mock.calls[0]?.[1].body).messages[0].images).toEqual(['aGVsbG8=']);
    expect(result).toMatchObject({ text: 'Lokale Antwort', provider: 'ollama' });
  });

  it('rejects missing and invalid credentials and offline external calls truthfully', async () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    for (const provider of ['openai', 'gemini', 'anthropic'] as const) {
      await expect(callProvider(config(provider), null, messages)).rejects.toMatchObject({ code: 'no-key' });
    }
    await expect(callProvider(config('offline'), null, messages)).rejects.toMatchObject({ code: 'config' });
    fetch.mockResolvedValue(jsonResponse({ error: { message: 'invalid api key' } }, 401));
    await expect(callProvider(config('openai'), 'bad-key', messages)).rejects.toMatchObject({ code: 'auth' });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(AiError).toBeDefined();
  });

  it('maps rate limits into actionable retryable provider errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: { message: 'quota' } }, 429)));
    await expect(callProvider(config('gemini'), 'key', messages)).rejects.toMatchObject({ code: 'rate', retryable: true });
  });
});
