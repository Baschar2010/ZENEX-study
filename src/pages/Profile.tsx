import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CloudOff,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Lock,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { useSettings, PROVIDER_META } from '../store/settings';
import { useData } from '../store/data';
import { aiAvailability, testAiConnection } from '../lib/ai';
import { deleteApiKey, loadApiKey, saveApiKey } from '../lib/crypto';
import { downloadBlob } from '../lib/utils';
import { GRADE_LEVELS, SCHOOL_TYPES, type AiProviderId, type ThemeMode } from '../lib/types';
import { Badge, Button, Card, ConfirmDialog, Field, InlineNote, Input, PageHeader, Segmented, Select, Switch, Tabs, Textarea, useToast } from '../components/ui';
import { cn, formatBytes, todayIso } from '../lib/utils';
import { CURRENT_VERSION } from '../lib/updates';
import { UpdatesSettings } from '../components/UpdatesSettings';

type ProfileTab = 'profil' | 'design' | 'ki' | 'daten' | 'updates' | 'info';

const TAB_ITEMS: { id: ProfileTab; label: string; icon: typeof UserRound }[] = [
  { id: 'profil', label: 'Profil', icon: UserRound },
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'ki', label: 'KI', icon: Sparkles },
  { id: 'daten', label: 'Daten', icon: Database },
  { id: 'updates', label: 'Updates', icon: RefreshCw },
  { id: 'info', label: 'Info', icon: Info },
];

const THEMES: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Hell', icon: Sun },
  { id: 'dark', label: 'Dunkel', icon: Moon },
];

const ACCENTS: { id: 'iris' | 'mint' | 'amber' | 'rose'; label: string; color: string }[] = [
  { id: 'iris', label: 'Iris', color: '#7c6bff' },
  { id: 'mint', label: 'Mint', color: '#14b8a6' },
  { id: 'amber', label: 'Amber', color: '#f59e0b' },
  { id: 'rose', label: 'Rose', color: '#f43f5e' },
];


export function ProfilePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const settings = useSettings();
  const exportAll = useData((state) => state.exportAll);
  const importAll = useData((state) => state.importAll);
  const resetAll = useData((state) => state.resetAll);
  const allDocuments = useData((state) => state.documents);
  const allDecks = useData((state) => state.decks);
  const allCards = useData((state) => state.cards);
  const allQuizzes = useData((state) => state.quizzes);
  const allAttempts = useData((state) => state.attempts);
  const allGenerated = useData((state) => state.generated);
  const allPlans = useData((state) => state.plans);
  const allCorrections = useData((state) => state.corrections);
  const allChats = useData((state) => state.chats);

  const counts = useMemo(() => ({
    documents: allDocuments.length,
    decks: allDecks.length,
    cards: allCards.length,
    quizzes: allQuizzes.length,
    attempts: allAttempts.length,
    generated: allGenerated.length,
    plans: allPlans.length,
    corrections: allCorrections.length,
    chats: allChats.length,
  }), [allDocuments, allDecks, allCards, allQuizzes, allAttempts, allGenerated, allPlans, allCorrections, allChats]);

  const tabParam = params.get('tab');
  const tab: ProfileTab = TAB_ITEMS.some((item) => item.id === tabParam) ? (tabParam as ProfileTab) : 'profil';
  const availability = aiAvailability(settings.ai);

  const [name, setName] = useState(settings.profile.name);
  const [gradeLevel, setGradeLevel] = useState(settings.profile.gradeLevel);
  const [schoolType, setSchoolType] = useState(settings.profile.schoolType);
  const [goal, setGoal] = useState(settings.profile.goal);
  const [profileSaved, setProfileSaved] = useState(false);

  const [provider, setProviderState] = useState<AiProviderId>(settings.ai.provider);
  const [model, setModel] = useState(settings.ai.model);
  const [baseUrl, setBaseUrl] = useState(settings.ai.baseUrl);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [keyStorage, setKeyStorage] = useState(settings.ai.keyStorage);
  const [temperature, setTemperature] = useState(settings.ai.temperature);
  const [rememberHistory, setRememberHistory] = useState(settings.ai.rememberHistory);
  const [hasKey, setHasKey] = useState(settings.ai.hasKey);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [keyBusy, setKeyBusy] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [settingsResetOpen, setSettingsResetOpen] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  const changeTab = (next: ProfileTab) => {
    setParams((current) => {
      const copy = new URLSearchParams(current);
      copy.set('tab', next);
      return copy;
    }, { replace: true });
  };

  useEffect(() => {
    let cancelled = false;
    setProviderState(settings.ai.provider);
    setModel(settings.ai.model);
    setBaseUrl(settings.ai.baseUrl);
    setKeyStorage(settings.ai.keyStorage);
    setTemperature(settings.ai.temperature);
    setRememberHistory(settings.ai.rememberHistory);
    if (settings.ai.provider === 'offline') {
      setHasKey(false);
      return;
    }
    void loadApiKey(settings.ai.provider).then((key) => {
      if (!cancelled) setHasKey(Boolean(key));
    });
    return () => { cancelled = true; };
  }, [settings.ai.provider, settings.ai.model, settings.ai.baseUrl, settings.ai.keyStorage, settings.ai.temperature, settings.ai.rememberHistory]);

  const changeProvider = (next: AiProviderId) => {
    settings.setProvider(next);
    setProviderState(next);
    const meta = PROVIDER_META[next];
    setModel(meta.defaultModel);
    setBaseUrl(meta.defaultBaseUrl);
    setApiKey('');
    setTestResult(null);
    setHasKey(false);
  };

  const saveProfile = (event?: FormEvent) => {
    event?.preventDefault();
    settings.updateProfile({ name: name.trim(), gradeLevel, schoolType, goal: goal.trim() });
    setProfileSaved(true);
    toast.push('Profil gespeichert.', 'success');
    window.setTimeout(() => setProfileSaved(false), 2200);
  };

  const saveKey = async () => {
    if (!apiKey.trim()) return;
    setKeyBusy(true);
    try {
      await saveApiKey(provider, apiKey.trim(), keyStorage === 'device');
      settings.updateAi({ hasKey: true, keyStorage });
      setHasKey(true);
      setApiKey('');
      setTestResult(null);
      toast.push(keyStorage === 'device' ? 'Schlüssel verschlüsselt auf diesem Gerät gespeichert.' : 'Schlüssel nur für diese Sitzung gespeichert.', 'success');
    } catch (cause) {
      toast.push(cause instanceof Error ? cause.message : 'Schlüssel konnte nicht gespeichert werden.', 'danger');
    } finally {
      setKeyBusy(false);
    }
  };

  const removeKey = async () => {
    setKeyBusy(true);
    try {
      await deleteApiKey(provider);
      settings.updateAi({ hasKey: false });
      setHasKey(false);
      setTestResult(null);
      toast.push('API-Schlüssel entfernt.', 'info');
    } finally {
      setKeyBusy(false);
    }
  };

  const runTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testAiConnection();
      setTestResult({ ok: result.ok, message: result.message });
      toast.push(result.message, result.ok ? 'success' : 'danger');
    } finally {
      setTesting(false);
    }
  };

  const persistAiSettings = () => {
    settings.updateAi({ provider, model: model.trim(), baseUrl: baseUrl.trim(), keyStorage, temperature, rememberHistory });
    toast.push('KI-Einstellungen gespeichert.', 'success');
  };

  const exportData = async () => {
    setExporting(true);
    try {
      const blob = await exportAll();
      downloadBlob(blob, `zenex-study-sicherung-${todayIso()}.json`);
      toast.push('Sicherung exportiert.', 'success');
    } catch (cause) {
      toast.push(cause instanceof Error ? cause.message : 'Export fehlgeschlagen.', 'danger');
    } finally {
      setExporting(false);
    }
  };

  const runImport = async () => {
    if (!importFile) return;
    setImporting(true);
    try {
      await importAll(importFile);
      toast.push('Sicherung importiert. Vorhandene Daten wurden ersetzt.', 'success');
      setImportFile(null);
    } catch (cause) {
      toast.push(cause instanceof Error ? cause.message : 'Import fehlgeschlagen.', 'danger');
    } finally {
      setImporting(false);
    }
  };

  const totalItems = useMemo(() => Object.values(counts).reduce((sum, value) => sum + value, 0), [counts]);
  const totalBytes = useMemo(() => allDocuments.reduce((sum, doc) => sum + doc.size, 0), [allDocuments]);

  return (
    <div className="profile-page">
      <PageHeader
        eyebrow="Deine App"
        title="Profil & Einstellungen"
        subtitle="Gastmodus, lokale Daten, Design und KI-Verbindung – du behältst die Kontrolle."
        actions={<Badge tone="success" dot><ShieldCheck size={13} /> Lokal & ohne Konto</Badge>}
      />

      <Tabs items={TAB_ITEMS.map(({ id, label, icon: Icon }) => ({ id, label, icon: <Icon size={16} /> }))} value={tab} onChange={changeTab} />

      {tab === 'profil' ? (
        <div className="profile-layout">
          <Card className="profile-card">
            <div className="profile-hero">
              <span className="profile-avatar">{(name.trim() || 'Lernende:r').split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')}</span>
              <div>
                <h2>{name.trim() || 'Gastmodus'}</h2>
                <p className="muted">{gradeLevel} · {schoolType}</p>
                <div className="doc-badges">
                  <Badge tone="success">Gastmodus</Badge>
                  <Badge tone="neutral">keine Anmeldung</Badge>
                  <Badge tone={availability.ready ? 'info' : 'neutral'}>{availability.ready ? 'KI verbunden' : 'Offline'}</Badge>
                </div>
              </div>
            </div>
            <form className="stack" onSubmit={saveProfile}>
              <Field label="Name oder Spitzname" optional hint="Wird nur lokal für Begrüßung und Profil verwendet.">
                <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Wie dürfen wir dich nennen?" />
              </Field>
              <div className="form-grid">
                <Field label="Klassenstufe">
                  <Select value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)}>
                    {GRADE_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
                  </Select>
                </Field>
                <Field label="Schulart">
                  <Select value={schoolType} onChange={(event) => setSchoolType(event.target.value)}>
                    {SCHOOL_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label="Lernziel" optional>
                <Textarea rows={3} value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="Was möchtest du erreichen?" />
              </Field>
              <div className="row-actions">
                <Button type="submit" variant="primary" icon={profileSaved ? <Check size={16} /> : <Save size={16} />}>{profileSaved ? 'Gespeichert' : 'Profil speichern'}</Button>
                <Button type="button" variant="ghost" onClick={() => navigate('/willkommen')}>Einführung erneut ansehen</Button>
              </div>
            </form>
          </Card>

          <aside className="profile-side">
            <Card>
              <h3 className="card-title"><Lock size={17} /> Privatsphäre</h3>
              <ul className="check-list">
                <li><CheckCircle2 size={15} /> Kein ZENEX-Konto nötig</li>
                <li><CheckCircle2 size={15} /> Keine Werbung, kein Tracking</li>
                <li><CheckCircle2 size={15} /> Daten in IndexedDB auf diesem Gerät</li>
                <li><CheckCircle2 size={15} /> KI nur mit deinem eigenen Schlüssel</li>
              </ul>
              <p className="muted small">Cloud-Synchronisierung ist bewusst nicht eingebaut. Du kannst Sicherungen als JSON exportieren.</p>
            </Card>
            <Card>
              <h3 className="card-title"><CloudOff size={17} /> Offline nutzbar</h3>
              <p className="muted small">Tutor (Wissensbasis), Karten, Quiz-Auswertung, Lernplan, Dokumentenverwaltung und Offline-Vorlagen funktionieren ohne Internet. KI-Funktionen und Bilderkennung benötigen einen erreichbaren Anbieter.</p>
            </Card>
          </aside>
        </div>
      ) : null}

      {tab === 'design' ? (
        <div className="settings-layout">
          <Card>
            <div className="card-header">
              <div>
                <h3 className="card-title"><Palette size={17} /> Erscheinungsbild</h3>
                <p className="card-subtitle">Wird sofort angewendet und auf diesem Gerät gespeichert.</p>
              </div>
            </div>
            <div className="theme-cards">
              {THEMES.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" className={cn('theme-card', settings.theme === id && 'theme-card-active')} onClick={() => settings.setTheme(id)}>
                  <span className="theme-card-preview" data-preview={id}><span /></span>
                  <span className="theme-card-copy"><Icon size={16} /><strong>{label}</strong></span>
                  {settings.theme === id ? <span className="theme-check"><Check size={13} /></span> : null}
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="card-title">Akzentfarbe</h3>
            <div className="accent-grid">
              {ACCENTS.map((accent) => (
                <button key={accent.id} type="button" className={cn('accent-swatch', settings.accent === accent.id && 'accent-swatch-active')} onClick={() => settings.setAccent(accent.id)} aria-label={`Akzent ${accent.label}`}>
                  <span style={{ background: accent.color }} />
                  <strong>{accent.label}</strong>
                  {settings.accent === accent.id ? <Check size={14} /> : null}
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="card-title">Darstellung</h3>
            <div className="setting-rows">
              <Switch checked={settings.compactMode} onChange={() => settings.toggleCompact()} label="Kompakte Ansicht" description="Etwas engere Abstände für kleinere Bildschirme und mehr Inhalt auf einen Blick." />
              <Switch checked={settings.haptics} onChange={() => settings.toggleHaptics()} label="Haptisches Feedback" description="Kurze Vibration auf unterstützten Android-Geräten bei ausgewählten Aktionen." />
            </div>
          </Card>

          <Card className="preview-panel">
            <span className="preview-label">Vorschau</span>
            <div className="preview-surface">
              <div className="preview-top"><span /><span /></div>
              <div className="preview-body">
                <div className="preview-side"><span /><span /><span /></div>
                <div className="preview-main"><div className="preview-hero" /><div className="preview-tiles"><span /><span /><span /></div><div className="preview-lines"><span /><span /></div></div>
              </div>
            </div>
            <p className="muted small">Theme und Akzent gelten in der gesamten App, inklusive Diagrammen, Buttons und Fokusrahmen.</p>
          </Card>
        </div>
      ) : null}

      {tab === 'ki' ? (
        <div className="settings-layout">
          <Card>
            <div className="card-header">
              <div>
                <h3 className="card-title"><Sparkles size={17} /> KI-Anbieter</h3>
                <p className="card-subtitle">Optional. Ohne Anbieter bleibt ZENEX im Offline-Modus nutzbar.</p>
              </div>
              <Badge tone={availability.ready ? 'success' : 'neutral'} dot>{availability.ready ? availability.label : 'Offline'}</Badge>
            </div>

            <div className="stack">
              <Field label="Anbieter" hint={PROVIDER_META[provider].docs}>
                <Select value={provider} onChange={(event) => changeProvider(event.target.value as AiProviderId)}>
                  {(Object.keys(PROVIDER_META) as AiProviderId[]).map((id) => <option key={id} value={id}>{PROVIDER_META[id].label}</option>)}
                </Select>
              </Field>

              {provider !== 'offline' ? (
                <>
                  <div className="form-grid">
                    <Field label="Modell" hint="Muss vom Anbieter angeboten werden.">
                      <Input value={model} onChange={(event) => setModel(event.target.value)} placeholder={PROVIDER_META[provider].defaultModel} />
                    </Field>
                    <Field label="Basis-URL" hint={provider === 'ollama' ? 'Lokaler Server inkl. Port.' : 'Für kompatible Gateways anpassbar.'}>
                      <Input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder={PROVIDER_META[provider].defaultBaseUrl} />
                    </Field>
                  </div>

                  {PROVIDER_META[provider].needsKey ? (
                    <div className="key-panel">
                      <div className="key-panel-head">
                        <span className="key-icon"><KeyRound size={17} /></span>
                        <div>
                          <strong>API-Schlüssel</strong>
                          <p>{hasKey ? 'Ein Schlüssel ist hinterlegt.' : 'Noch kein Schlüssel gespeichert.'}</p>
                        </div>
                        <Badge tone={hasKey ? 'success' : 'warning'}>{hasKey ? 'hinterlegt' : 'fehlt'}</Badge>
                      </div>
                      <div className="key-input-row">
                        <Input
                          type={showKey ? 'text' : 'password'}
                          value={apiKey}
                          onChange={(event) => setApiKey(event.target.value)}
                          placeholder={hasKey ? 'Neuen Schlüssel eingeben, um zu ersetzen …' : 'API-Schlüssel einfügen'}
                          autoComplete="off"
                          spellCheck={false}
                        />
                        <Button variant="ghost" icon={showKey ? <EyeOff size={16} /> : <Eye size={16} />} onClick={() => setShowKey((value) => !value)} aria-label={showKey ? 'Schlüssel verbergen' : 'Schlüssel anzeigen'}>{showKey ? 'Verbergen' : 'Anzeigen'}</Button>
                        <Button variant="primary" onClick={() => void saveKey()} loading={keyBusy} disabled={!apiKey.trim()}>Speichern</Button>
                      </div>
                      <div className="key-meta">
                        <Segmented
                          options={[
                            { id: 'device', label: 'Auf Gerät (verschlüsselt)' },
                            { id: 'session', label: 'Nur diese Sitzung' },
                          ]}
                          value={keyStorage}
                          onChange={(value) => setKeyStorage(value)}
                        />
                        {hasKey ? <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => void removeKey()} loading={keyBusy}>Schlüssel entfernen</Button> : null}
                      </div>
                      <p className="field-hint"><Lock size={13} /> Auf dem Gerät wird der Schlüssel mit AES-GCM verschlüsselt; der kryptografische Schlüssel ist nicht exportierbar. Das ist Gerätespeicher-Schutz, kein Hardware-Keystore. Im Sitzungsmodus wird er beim Schließen der App vergessen.</p>
                      {PROVIDER_META[provider].keyUrl ? (
                        <a className="external-link" href={PROVIDER_META[provider].keyUrl} target="_blank" rel="noreferrer noopener">Schlüssel beim Anbieter erstellen <ExternalLink size={13} /></a>
                      ) : null}
                    </div>
                  ) : (
                    <InlineNote tone="info" title="Kein Schlüssel nötig">
                      {provider === 'ollama' ? 'Ollama läuft lokal. Stelle sicher, dass der Server erreichbar ist und CORS für diese App erlaubt. Auf Android muss Ollama im selben Netzwerk laufen.' : 'Der Offline-Modus benötigt keinen Anbieter und keine Internetverbindung.'}
                    </InlineNote>
                  )}

                  <div className="form-grid">
                    <Field label={`Temperatur: ${temperature.toFixed(2)}`} hint="Niedriger = sachlicher, höher = kreativer.">
                      <input type="range" min={0} max={1} step={0.05} value={temperature} onChange={(event) => setTemperature(Number(event.target.value))} className="range" />
                    </Field>
                    <div className="setting-rows setting-rows-inline">
                      <Switch checked={rememberHistory} onChange={setRememberHistory} label="Letzte Chats als Kontext" description="Der Lernlehrer berücksichtigt frühere Gespräche. Abschaltbar." />
                    </div>
                  </div>

                  <div className="row-actions">
                    <Button variant="primary" icon={<Save size={16} />} onClick={persistAiSettings}>Einstellungen speichern</Button>
                    <Button variant="secondary" icon={<RefreshCw size={16} />} onClick={() => void runTest()} loading={testing} disabled={PROVIDER_META[provider].needsKey && !hasKey}>Verbindung testen</Button>
                  </div>

                  {testResult ? (
                    <InlineNote tone={testResult.ok ? 'success' : 'danger'} title={testResult.ok ? 'Verbindung erfolgreich' : 'Verbindung fehlgeschlagen'}>
                      {testResult.message}
                    </InlineNote>
                  ) : null}
                </>
              ) : (
                <InlineNote tone="info" title="Offline-Modus aktiv">
                  Der Lernlehrer nutzt eine lokale, kuratierte Wissensbasis. Generierte Materialien sind vorlagenbasiert und im Umfang begrenzt. Bilder, Handschrift und freie Themen benötigen einen KI-Anbieter.
                </InlineNote>
              )}
            </div>
          </Card>

          <aside className="settings-side">
            <Card>
              <h3 className="card-title"><ShieldCheck size={17} /> Kosten & Kontrolle</h3>
              <ul className="check-list">
                <li><CheckCircle2 size={15} /> Keine versteckten ZENEX-Kosten</li>
                <li><CheckCircle2 size={15} /> Anfragen gehen direkt an deinen Anbieter</li>
                <li><AlertTriangle size={15} /> Anbieter können pro Anfrage abrechnen</li>
                <li><AlertTriangle size={15} /> KI-Antworten können falsch sein</li>
              </ul>
              <p className="muted small">Setze ein Kostenlimit beim Anbieter und prüfe generierte Aufgaben vor dem Einsatz.</p>
            </Card>
            <Card>
              <h3 className="card-title"><KeyRound size={17} /> Wo liegt der Schlüssel?</h3>
              <p className="muted small">Nicht in Git, nicht in Exporten, nicht in Logs. „Auf Gerät“ speichert nur den verschlüsselten Geheimtext in IndexedDB. „Sitzung“ hält ihn ausschließlich im Arbeitsspeicher.</p>
              <p className="field-hint">Beim Löschen der Browser-/App-Daten ist der Schlüssel weg. Bewahre ihn beim Anbieter auf.</p>
            </Card>
          </aside>
        </div>
      ) : null}

      {tab === 'daten' ? (
        <div className="settings-layout">
          <Card>
            <div className="card-header">
              <div>
                <h3 className="card-title"><Database size={17} /> Lokale Daten</h3>
                <p className="card-subtitle">{totalItems} Einträge · {formatBytes(totalBytes)} Dokumente</p>
              </div>
              <Badge tone="neutral">IndexedDB</Badge>
            </div>
            <div className="data-stat-grid">
              <div><strong>{counts.documents}</strong><span>Dokumente</span></div>
              <div><strong>{counts.decks}</strong><span>Kartensets</span></div>
              <div><strong>{counts.cards}</strong><span>Karten</span></div>
              <div><strong>{counts.quizzes}</strong><span>Quizze</span></div>
              <div><strong>{counts.attempts}</strong><span>Versuche</span></div>
              <div><strong>{counts.generated}</strong><span>Materialien</span></div>
              <div><strong>{counts.plans}</strong><span>Lernziele</span></div>
              <div><strong>{counts.corrections}</strong><span>Prüfungen</span></div>
              <div><strong>{counts.chats}</strong><span>Lernchats</span></div>
            </div>

            <div className="setting-rows">
              <div className="data-action-row">
                <div><strong>Sicherung exportieren</strong><p>Alle Daten als JSON inklusive Dokumenten (Base64). API-Schlüssel sind nicht enthalten.</p></div>
                <Button variant="secondary" icon={<Download size={16} />} onClick={() => void exportData()} loading={exporting}>Exportieren</Button>
              </div>
              <div className="data-action-row">
                <div><strong>Sicherung importieren</strong><p>Ersetzt alle vorhandenen lokalen Daten. Nur ZENEX-Sicherungen verwenden.</p></div>
                <Button variant="secondary" icon={<Upload size={16} />} onClick={() => importRef.current?.click()}>Datei wählen</Button>
                <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={(event) => { const file = event.target.files?.[0] ?? null; setImportFile(file); event.target.value = ''; }} />
              </div>
              <div className="data-action-row data-danger">
                <div><strong>Alle Daten löschen</strong><p>Dokumente, Karten, Quizze, Pläne, Chats und Verläufe werden unwiderruflich entfernt. Einstellungen bleiben erhalten.</p></div>
                <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => setResetOpen(true)}>Daten löschen</Button>
              </div>
              <div className="data-action-row">
                <div><strong>Einstellungen zurücksetzen</strong><p>Profil, Design und KI-Konfiguration auf Standard setzen. Lokale Lerninhalte bleiben bestehen.</p></div>
                <Button variant="ghost" icon={<RefreshCw size={16} />} onClick={() => setSettingsResetOpen(true)}>Zurücksetzen</Button>
              </div>
            </div>
          </Card>

          <aside className="settings-side">
            <Card>
              <h3 className="card-title"><Smartphone size={17} /> Speicherhinweis</h3>
              <p className="muted small">Browser- und Android-WebView-Speicher kann vom System bereinigt werden, wenn Platz fehlt oder du App-Daten löschst. Exportiere regelmäßig eine Sicherung.</p>
            </Card>
            <Card>
              <h3 className="card-title"><CloudOff size={17} /> Kein Cloud-Zwang</h3>
              <p className="muted small">Es gibt keine ZENEX-Server und keine Synchronisierung. Das schützt deine Daten, bedeutet aber: kein automatischer Abgleich zwischen Geräten.</p>
            </Card>
          </aside>
        </div>
      ) : null}

      {tab === 'updates' ? <UpdatesSettings /> : null}

      {tab === 'info' ? (
        <div className="settings-layout">
          <Card className="about-card">
            <div className="about-head">
              <span className="about-mark">Z</span>
              <div><h2>ZENEX study</h2><p className="muted">Version {CURRENT_VERSION} · offline-first Lernplattform</p></div>
            </div>
            <p className="about-text">ZENEX study verbindet einen Lernlehrer, Materialgeneratoren, Dokumentenanalyse, Lernkarten mit verteilter Wiederholung, Quizze, Lernplanung und Lösungsprüfung in einer App. Alles ist als Gast nutzbar; Daten bleiben lokal.</p>
            <div className="about-badges">
              <Badge tone="primary">React + TypeScript</Badge>
              <Badge tone="neutral">Vite</Badge>
              <Badge tone="neutral">Capacitor Android</Badge>
              <Badge tone="neutral">IndexedDB</Badge>
              <Badge tone="neutral">jsPDF</Badge>
            </div>
          </Card>

          <Card>
            <h3 className="card-title"><CheckCircle2 size={17} /> Was funktioniert</h3>
            <ul className="check-list two-col">
              <li><CheckCircle2 size={15} /> Lernlehrer (KI oder Offline-Wissensbasis)</li>
              <li><CheckCircle2 size={15} /> Klassenarbeiten, Arbeitsblätter, Lernzettel</li>
              <li><CheckCircle2 size={15} /> PDF-Export mit Vorschau und Lösungen</li>
              <li><CheckCircle2 size={15} /> Lernkarten mit SRS</li>
              <li><CheckCircle2 size={15} /> Quizze mit Auswertung und Wiederholung</li>
              <li><CheckCircle2 size={15} /> Dokumente importieren und analysieren</li>
              <li><CheckCircle2 size={15} /> Lösungsprüfung (Text, Foto, PDF)</li>
              <li><CheckCircle2 size={15} /> Lernplan mit Wiederholung</li>
              <li><CheckCircle2 size={15} /> Sicherung exportieren/importieren</li>
              <li><CheckCircle2 size={15} /> Dark/Light/System + Akzente</li>
            </ul>
          </Card>

          <Card>
            <h3 className="card-title"><AlertTriangle size={17} /> Grenzen – ehrlich benannt</h3>
            <ul className="limit-list">
              <li><strong>Keine Cloud-/Konto-Synchronisierung.</strong> Geräteübergreifender Abgleich ist nicht implementiert.</li>
              <li><strong>KI ist optional und kostet beim Anbieter.</strong> ZENEX stellt keinen Schlüssel und kein Guthaben bereit.</li>
              <li><strong>Offline-Modus ist begrenzt.</strong> Freie Themen, Bilder und Handschrift brauchen einen multimodalen Anbieter.</li>
              <li><strong>Handschrifterkennung ist nie sicher.</strong> Unsichere Ergebnisse werden markiert statt als falsch bewertet.</li>
              <li><strong>Keine verbindliche Benotung.</strong> Lösungsprüfungen sind Lernhilfen, keine Lehrer:innen-Noten.</li>
              <li><strong>PDF nutzt Standardfonts.</strong> Sonderzeichen werden normalisiert; komplexe Formelsätze sind vereinfacht.</li>
              <li><strong>Lokaler Speicher kann verloren gehen.</strong> Regelmäßige JSON-Sicherung empfohlen.</li>
            </ul>
          </Card>

          <Card>
            <h3 className="card-title"><ShieldCheck size={17} /> Datenschutz in Kürze</h3>
            <p className="muted small">Dokumente, Chats, Ergebnisse und Einstellungen werden lokal gespeichert. Es gibt kein ZENEX-Backend. Wenn du KI-Funktionen nutzt, werden die benötigten Inhalte direkt an den von dir konfigurierten Anbieter gesendet – unter dessen Bedingungen. Bilder werden nur bei KI-Aktionen übertragen. API-Schlüssel werden nie in Exporte aufgenommen.</p>
            <p className="muted small">Lizenz: MIT · Erstellt als unabhängiges Lernprojekt. Nicht mit Schulen, Verlagen oder KI-Anbietern verbunden.</p>
          </Card>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(importFile)}
        title="Sicherung importieren?"
        message={`„${importFile?.name}“ ersetzt alle aktuellen lokalen Daten. Diese Aktion kann nicht rückgängig gemacht werden.`}
        confirmLabel="Importieren & ersetzen"
        onClose={() => setImportFile(null)}
        onConfirm={() => void runImport()}
        busy={importing}
      />

      <ConfirmDialog
        open={resetOpen}
        title="Alle Lerndaten löschen?"
        message="Dokumente, Karten, Quizze, Materialien, Lernziele, Prüfungen und Chats werden dauerhaft von diesem Gerät entfernt. Einstellungen bleiben erhalten."
        confirmLabel="Alles löschen"
        onClose={() => setResetOpen(false)}
        onConfirm={async () => {
          await resetAll();
          setResetOpen(false);
          toast.push('Alle Lerndaten gelöscht.', 'info');
        }}
      />

      <ConfirmDialog
        open={settingsResetOpen}
        title="Einstellungen zurücksetzen?"
        message="Profil, Design und KI-Verbindung werden auf Standard gesetzt. Der gespeicherte API-Schlüssel wird dabei nicht automatisch gelöscht – nutze dafür „Schlüssel entfernen“."
        confirmLabel="Einstellungen zurücksetzen"
        onClose={() => setSettingsResetOpen(false)}
        onConfirm={async () => {
          const providerId = settings.ai.provider;
          if (providerId !== 'offline') await deleteApiKey(providerId).catch(() => undefined);
          settings.resetSettings();
          setHasKey(false);
          setSettingsResetOpen(false);
          toast.push('Einstellungen zurückgesetzt.', 'info');
        }}
      />
    </div>
  );
}
