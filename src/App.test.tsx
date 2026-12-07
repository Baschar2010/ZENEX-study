import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { defaultSettings, useSettings } from './store/settings';

describe('onboarding flow', () => {
  beforeEach(() => {
    cleanup();
    useSettings.setState({ ...defaultSettings, onboarded: false });
  });

  it('starts with the welcome step when no profile exists', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Schön, dass du da bist.' })).toBeInTheDocument();
    expect(screen.getAllByRole('combobox')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Weiter' })).toBeInTheDocument();
  });

  it('moves to the appearance step and can finish onboarding', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Weiter' }));
    expect(await screen.findByRole('heading', { name: 'Wie soll ZENEX aussehen?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Dunkel/ }));
    await user.click(screen.getByRole('button', { name: /ZENEX starten/ }));
    expect(await screen.findByRole('heading', { name: /Guten (Morgen|Tag|Abend)/ })).toBeInTheDocument();
    expect(useSettings.getState().onboarded).toBe(true);
    expect(useSettings.getState().theme).toBe('dark');
  }, 20_000);
});
