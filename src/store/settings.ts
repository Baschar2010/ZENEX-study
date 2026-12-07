import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AiProviderId, Settings, ThemeMode } from '../lib/types';
import { uid } from '../lib/utils';

export const PROVIDER_META: Record<AiProviderId, { label: string; defaultModel: string; defaultBaseUrl: string; keyUrl?: string; needsKey: boolean; docs: string }> = {
  offline: {
    label: 'Offline-Modus',
    defaultModel: '',
    defaultBaseUrl: '',
    needsKey: false,
    docs: 'Vorlagenbasierte Aufgaben ohne KI. Funktioniert immer, auch ohne Internet.',
  },
  openai: {
    label: 'OpenAI-kompatibel',
    defaultModel: 'gpt-5.2-chat-latest',
    defaultBaseUrl: 'https://api.openai.com/v1',
    keyUrl: 'https://platform.openai.com/api-keys',
    needsKey: true,
    docs: 'OpenAI, Azure-OpenAI-Gateways, OpenRouter, LM Studio, vLLM und andere kompatible Endpunkte.',
  },
  gemini: {
    label: 'Google Gemini',
    defaultModel: 'gemini-3.5-flash',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    keyUrl: 'https://aistudio.google.com/apikey',
    needsKey: true,
    docs: 'Google AI Studio API-Schlüssel. Gemini-Modelle unterstützen auch Bilder (Handschrift).',
  },
  anthropic: {
    label: 'Anthropic Claude',
    defaultModel: 'claude-sonnet-4-5-20250929',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    needsKey: true,
    docs: 'Anthropic API. Für Bildprüfung ein multimodales Claude-Modell wählen.',
  },
  ollama: {
    label: 'Ollama (lokal)',
    defaultModel: 'llama3.1:8b',
    defaultBaseUrl: 'http://localhost:11434',
    needsKey: false,
    docs: 'Lokaler Server ohne Cloud-Kosten. Auf Android nur erreichbar, wenn Ollama im selben Netzwerk läuft und CORS erlaubt ist.',
  },
};

export const defaultSettings: Settings = {
  theme: 'system',
  accent: 'iris',
  onboarded: false,
  compactMode: false,
  haptics: true,
  profile: {
    name: '',
    gradeLevel: 'Klasse 9',
    schoolType: 'Gymnasium',
    goal: '',
    createdAt: new Date().toISOString(),
  },
  ai: {
    provider: 'offline',
    model: '',
    baseUrl: '',
    hasKey: false,
    keyStorage: 'device',
    temperature: 0.4,
    rememberHistory: true,
  },
};

interface SettingsState extends Settings {
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: Settings['accent']) => void;
  updateProfile: (patch: Partial<Settings['profile']>) => void;
  updateAi: (patch: Partial<Settings['ai']>) => void;
  setProvider: (provider: AiProviderId) => void;
  completeOnboarding: () => void;
  resetSettings: () => void;
  toggleCompact: () => void;
  toggleHaptics: () => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...defaultSettings,
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      updateProfile: (patch) => set({ profile: { ...get().profile, ...patch } }),
      updateAi: (patch) => set({ ai: { ...get().ai, ...patch } }),
      setProvider: (provider) => {
        const meta = PROVIDER_META[provider];
        const previous = get().ai;
        set({
          ai: {
            ...previous,
            provider,
            model: meta.defaultModel,
            baseUrl: meta.defaultBaseUrl,
            hasKey: provider === 'offline' || provider === 'ollama' ? false : previous.hasKey && previous.provider === provider,
          },
        });
      },
      completeOnboarding: () => {
        const profile = get().profile;
        set({
          onboarded: true,
          profile: { ...profile, createdAt: profile.createdAt || new Date().toISOString(), name: profile.name.trim() },
        });
      },
      resetSettings: () => set({ ...defaultSettings, profile: { ...defaultSettings.profile, createdAt: new Date().toISOString() } }),
      toggleCompact: () => set({ compactMode: !get().compactMode }),
      toggleHaptics: () => set({ haptics: !get().haptics }),
    }),
    {
      name: 'zenex-settings-v1',
      version: 1,
      partialize: (state) => ({
        theme: state.theme,
        accent: state.accent,
        onboarded: state.onboarded,
        compactMode: state.compactMode,
        haptics: state.haptics,
        profile: state.profile,
        ai: state.ai,
      }),
    },
  ),
);

export function newProfileBase(): Settings['profile'] {
  return { ...defaultSettings.profile, createdAt: new Date().toISOString() };
}

export function apiKeyStorageLabel(): string {
  const config = useSettings.getState().ai;
  if (config.provider === 'offline') return 'Kein Schlüssel nötig';
  if (config.provider === 'ollama') return 'Kein Schlüssel nötig';
  return config.hasKey ? 'Schlüssel gespeichert' : 'Kein Schlüssel hinterlegt';
}

export function displayName(): string {
  const name = useSettings.getState().profile.name.trim();
  return name || 'Lernende:r';
}

export function ensureId(): string {
  return uid('tmp');
}
