import { useEffect, type ReactNode } from 'react';
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AppShell } from './components/layout/AppShell';
import { ToastProvider } from './components/ui';
import { useSettings } from './store/settings';
import { HomePage } from './pages/Home';
import { LearnPage } from './pages/Learn';
import { TutorPage } from './pages/Tutor';
import { DecksPage } from './pages/Decks';
import { DeckDetailPage } from './pages/DeckDetail';
import { QuizListPage } from './pages/QuizList';
import { QuizTakePage } from './pages/QuizTake';
import { CreatePage } from './pages/Create';
import { GeneratedDocPage } from './pages/GeneratedDoc';
import { DocumentsPage } from './pages/Documents';
import { DocumentViewerPage } from './pages/DocumentViewer';
import { ProgressPage } from './pages/Progress';
import { ProfilePage } from './pages/Profile';
import { OnboardingPage } from './pages/Onboarding';
import { UpdateBanner } from './components/UpdateBanner';
import { UPDATE_CHECK_INTERVAL_MS, useUpdateStore } from './lib/updates';

function UpdateManager() {
  const check = useUpdateStore((state) => state.check);
  useEffect(() => {
    void check();
    const timer = window.setInterval(() => void check(), UPDATE_CHECK_INTERVAL_MS);
    let removeListener: (() => void) | undefined;
    let disposed = false;
    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) void check();
      }).then((handle) => {
        if (disposed) void handle.remove();
        else removeListener = () => { void handle.remove(); };
      });
    }
    return () => {
      disposed = true;
      window.clearInterval(timer);
      removeListener?.();
    };
  }, [check]);
  return <UpdateBanner />;
}

function OnboardingGate({ children }: { children: ReactNode }) {
  const onboarded = useSettings((state) => state.onboarded);
  const location = useLocation();
  if (!onboarded && location.pathname !== '/willkommen') {
    return <Navigate to="/willkommen" replace />;
  }
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <div className="not-found">
      <span className="not-found-code">404</span>
      <h1>Diese Seite gibt es nicht.</h1>
      <p className="muted">Vielleicht wurde der Link geändert oder das Material gelöscht.</p>
      <Link to="/" className="btn btn-primary btn-md">Zur Startseite</Link>
    </div>
  );
}

export default function App() {
  const compactMode = useSettings((state) => state.compactMode);

  useEffect(() => {
    document.documentElement.classList.toggle('compact', compactMode);
  }, [compactMode]);

  return (
    <ToastProvider>
      <UpdateManager />
      <HashRouter>
        <Routes>
          <Route path="/willkommen" element={<OnboardingPage />} />
          <Route
            element={
              <OnboardingGate>
                <AppShell />
              </OnboardingGate>
            }
          >
            <Route path="/" element={<HomePage />} />
            <Route path="/lernen" element={<LearnPage />} />
            <Route path="/lernen/chat" element={<TutorPage />} />
            <Route path="/lernen/karten" element={<DecksPage />} />
            <Route path="/lernen/karten/:deckId" element={<DeckDetailPage />} />
            <Route path="/lernen/quiz" element={<QuizListPage />} />
            <Route path="/lernen/quiz/:quizId" element={<QuizTakePage />} />
            <Route path="/erstellen" element={<CreatePage />} />
            <Route path="/erstellen/dok/:docId" element={<GeneratedDocPage />} />
            <Route path="/dokumente" element={<DocumentsPage />} />
            <Route path="/dokumente/:docId" element={<DocumentViewerPage />} />
            <Route path="/fortschritt" element={<ProgressPage />} />
            <Route path="/profil" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </ToastProvider>
  );
}
