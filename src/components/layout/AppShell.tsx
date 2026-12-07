import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChartNoAxesColumn,
  FolderOpen,
  GraduationCap,
  Home,
  Moon,
  PenLine,
  Settings2,
  Sparkles,
  Sun,
  UserRound,
} from 'lucide-react';
import { Logo, LogoMark } from '../Logo';
import { useSettings } from '../../store/settings';
import { useData } from '../../store/data';
import { aiAvailability } from '../../lib/ai';
import { resolveTheme } from '../../lib/theme';
import { cn } from '../../lib/utils';
import { Badge, Spinner } from '../ui';

export const NAV_ITEMS = [
  { to: '/', label: 'Startseite', icon: Home, end: true },
  { to: '/lernen', label: 'Lernen', icon: GraduationCap, end: false },
  { to: '/erstellen', label: 'Erstellen', icon: PenLine, end: false },
  { to: '/dokumente', label: 'Dokumente', icon: FolderOpen, end: false },
  { to: '/fortschritt', label: 'Fortschritt', icon: ChartNoAxesColumn, end: false },
  { to: '/profil', label: 'Profil', icon: UserRound, end: false },
] as const;

const MOBILE_ITEMS = NAV_ITEMS.filter((item) => item.to !== '/profil');

function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

export function AppShell({ children }: { children?: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const ai = useSettings((state) => state.ai);
  const theme = useSettings((state) => state.theme);
  const setTheme = useSettings((state) => state.setTheme);
  const profile = useSettings((state) => state.profile);
  const init = useData((state) => state.init);
  const loading = useData((state) => state.loading);
  const initialized = useData((state) => state.initialized);
  const error = useData((state) => state.error);
  const availability = aiAvailability(ai);
  const online = useOnline();
  const resolved = resolveTheme(theme);
  const initials = (profile.name.trim() || 'Lernende:r')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  const toggleTheme = () => setTheme(resolved === 'dark' ? 'light' : 'dark');

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Hauptnavigation">
        <div className="sidebar-top">
          <NavLink to="/" className="sidebar-brand" aria-label="ZENEX study Startseite">
            <Logo />
          </NavLink>
          <nav className="nav-list">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('nav-item', isActive && 'nav-item-active')}>
                <Icon size={19} strokeWidth={1.9} aria-hidden />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <button type="button" className="ai-status" onClick={() => navigate('/profil?tab=ki')}>
            <span className={cn('ai-dot', availability.ready ? 'ai-dot-ready' : 'ai-dot-offline')} aria-hidden />
            <span className="ai-status-copy">
              <strong>{availability.ready ? 'KI verbunden' : 'Offline-Modus'}</strong>
              <small>{availability.ready ? availability.label : 'Vorlagen ohne KI'}</small>
            </span>
            <Settings2 size={15} aria-hidden />
          </button>
          <p className="sidebar-note">
            {online ? 'Daten bleiben auf diesem Gerät.' : 'Du bist offline – lokale Funktionen bleiben verfügbar.'}
          </p>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-brand">
            <LogoMark size={30} />
            <span>ZENEX <b>study</b></span>
          </div>
          <div className="topbar-actions">
            <Badge tone={availability.ready ? 'success' : 'neutral'} dot className="topbar-ai">
              {availability.ready ? availability.label : 'Offline'}
            </Badge>
            <button type="button" className="topbar-icon" onClick={toggleTheme} aria-label={resolved === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'} title="Design wechseln">
              {resolved === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <NavLink to="/profil" className="avatar-button" aria-label="Profil und Einstellungen">
              {initials || <UserRound size={18} />}
            </NavLink>
          </div>
        </header>

        <main className="app-content" id="main">
          {!initialized && loading ? <div className="page-loading"><Spinner label="Lokale Daten werden geladen …" /></div> : null}
          {error ? (
            <div className="inline-note note-warning" role="alert">
              <Sparkles size={17} className="note-icon" aria-hidden />
              <div>
                <strong className="note-title">Lokale Daten konnten nicht vollständig geladen werden</strong>
                <div className="note-body">{error}. Die App bleibt nutzbar; neue Daten werden gespeichert, sobald der Speicher verfügbar ist.</div>
              </div>
            </div>
          ) : null}
          <div className="page-shell">{children ?? <Outlet />}</div>
        </main>

        <nav className="bottom-nav" aria-label="Hauptnavigation mobil">
          {MOBILE_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn('bottom-item', isActive && 'bottom-item-active', to === '/erstellen' && 'bottom-item-create')}
            >
              <span className="bottom-icon"><Icon size={to === '/erstellen' ? 21 : 20} strokeWidth={1.9} aria-hidden /></span>
              <span className="bottom-label">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
