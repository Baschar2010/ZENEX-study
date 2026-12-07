import type { AiConfig } from '../types';

export interface AiImage {
  dataUrl: string;
  mime: string;
}

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  images?: AiImage[];
}

export interface AiResult {
  text: string;
  model: string;
  provider: AiConfig['provider'];
  usage?: { input?: number; output?: number };
}

export class AiError extends Error {
  readonly code: 'no-key' | 'auth' | 'rate' | 'network' | 'timeout' | 'server' | 'config' | 'parse';
  readonly retryable: boolean;
  constructor(message: string, code: AiError['code'], retryable = false) {
    super(message);
    this.name = 'AiError';
    this.code = code;
    this.retryable = retryable;
  }
}

export interface ChatOptions {
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}
