import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { cn } from '../lib/utils';

/* ---------------------------------------------------------------- Button */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  block?: boolean;
  icon?: ReactNode;
}

export function Button({ variant = 'secondary', size = 'md', loading, block, icon, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn('btn', `btn-${variant}`, `btn-${size}`, block && 'btn-block', className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 size={16} className="spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" className={cn('icon-btn', className)} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ Card */

export function Card({ className, children, as: Tag = 'div', ...rest }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' } & Record<string, unknown>) {
  return (
    <Tag className={cn('card', className)} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHeader({ title, subtitle, action, icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="card-header">
      <div className="card-heading">
        {icon ? <span className="card-icon">{icon}</span> : null}
        <div>
          <h3 className="card-title">{title}</h3>
          {subtitle ? <p className="card-subtitle">{subtitle}</p> : null}
        </div>
      </div>
      {action ? <div className="card-action">{action}</div> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- Badges */

type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export function Badge({ children, tone = 'neutral', className, dot }: { children: ReactNode; tone?: BadgeTone; className?: string; dot?: boolean }) {
  return (
    <span className={cn('badge', `badge-${tone}`, className)}>
      {dot ? <span className="badge-dot" aria-hidden /> : null}
      {children}
    </span>
  );
}

/* -------------------------------------------------------------- Progress */

export function Progress({ value, max = 100, tone = 'primary', label }: { value: number; max?: number; tone?: 'primary' | 'success' | 'warning' | 'danger'; label?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return (
    <div className={cn('progress', `progress-${tone}`)} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Fortschritt'}>
      <span className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ------------------------------------------------------------------ Form */

export function Field({ label, hint, error, htmlFor, children, optional }: { label?: ReactNode; hint?: ReactNode; error?: ReactNode; htmlFor?: string; children: ReactNode; optional?: boolean }) {
  return (
    <div className="field">
      {label ? (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
          {optional ? <span className="field-optional">optional</span> : null}
        </label>
      ) : null}
      {children}
      {error ? <p className="field-error" role="alert">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('input', className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('input', 'textarea', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="select-wrap">
      <select className={cn('input', 'select', className)} {...rest}>
        {children}
      </select>
    </div>
  );
}

export function Switch({ checked, onChange, label, description, id }: { checked: boolean; onChange: (checked: boolean) => void; label: ReactNode; description?: ReactNode; id?: string }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label className="switch-row" htmlFor={inputId}>
      <span className="switch-copy">
        <span className="switch-label">{label}</span>
        {description ? <span className="switch-description">{description}</span> : null}
      </span>
      <span className={cn('switch', checked && 'switch-on')}>
        <input id={inputId} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        <span className="switch-track"><span className="switch-thumb" /></span>
      </span>
    </label>
  );
}

/* ------------------------------------------------------------------ Tabs */

export interface TabItem<T extends string = string> {
  id: T;
  label: ReactNode;
  icon?: ReactNode;
  count?: number;
}

export function Tabs<T extends string>({ items, value, onChange, variant = 'pill', className }: { items: TabItem<T>[]; value: T; onChange: (value: T) => void; variant?: 'pill' | 'line'; className?: string }) {
  return (
    <div className={cn('tabs', `tabs-${variant}`, className)} role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          className={cn('tab', value === item.id && 'tab-active')}
          onClick={() => onChange(item.id)}
        >
          {item.icon}
          <span>{item.label}</span>
          {typeof item.count === 'number' ? <span className="tab-count">{item.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, className }: { options: { id: T; label: ReactNode }[]; value: T; onChange: (value: T) => void; className?: string }) {
  return (
    <div className={cn('segmented', className)} role="group">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={cn('segmented-item', value === option.id && 'segmented-active')}
          onClick={() => onChange(option.id)}
          aria-pressed={value === option.id}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- Modal */

export function Modal({ open, onClose, title, description, children, footer, size = 'md', sheet }: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  sheet?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className={cn('modal-backdrop', sheet && 'modal-backdrop-sheet')} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={cn('modal-card', `modal-${size}`, sheet && 'modal-sheet')} role="dialog" aria-modal="true" aria-labelledby={title ? 'modal-title' : undefined}>
        {(title || description) ? (
          <div className="modal-head">
            <div>
              {title ? <h2 id="modal-title" className="modal-title">{title}</h2> : null}
              {description ? <p className="modal-description">{description}</p> : null}
            </div>
            <IconButton label="Schließen" onClick={onClose}><X size={18} /></IconButton>
          </div>
        ) : null}
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Bestätigen', cancelLabel = 'Abbrechen', tone = 'danger', onConfirm, onClose, busy }: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{cancelLabel}</Button>
          <Button variant={tone} onClick={onConfirm} loading={busy}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-muted">{message}</p>
    </Modal>
  );
}

/* ------------------------------------------------------------ Empty/Load */

export function EmptyState({ icon, title, description, action, compact }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('empty', compact && 'empty-compact')}>
      {icon ? <div className="empty-icon">{icon}</div> : null}
      <h3 className="empty-title">{title}</h3>
      {description ? <p className="empty-description">{description}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="spinner" role="status">
      <Loader2 size={22} className="spin" aria-hidden />
      {label ? <span>{label}</span> : null}
    </div>
  );
}

export function Skeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('skeleton', className)} aria-hidden>
      {Array.from({ length: lines }).map((_, index) => (
        <span key={index} className="skeleton-line" style={{ width: `${100 - (index % 3) * 14}%` }} />
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- Stats */

export function StatTile({ label, value, hint, icon, tone = 'primary' }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'primary' | 'success' | 'warning' | 'info' | 'danger' }) {
  return (
    <div className={cn('stat-tile', `stat-${tone}`)}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {icon ? <span className="stat-icon">{icon}</span> : null}
      </div>
      <strong className="stat-value">{value}</strong>
      {hint ? <span className="stat-hint">{hint}</span> : null}
    </div>
  );
}

export function PageHeader({ title, subtitle, eyebrow, actions, children }: { title: ReactNode; subtitle?: ReactNode; eyebrow?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-header">
      <div className="page-heading">
        {eyebrow ? <span className="page-eyebrow">{eyebrow}</span> : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
        {children}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}

export function Divider({ label }: { label?: string }) {
  return <div className="divider">{label ? <span>{label}</span> : null}</div>;
}

export function InlineNote({ tone = 'info', title, children }: { tone?: 'info' | 'warning' | 'success' | 'danger'; title?: ReactNode; children?: ReactNode }) {
  const Icon = tone === 'warning' || tone === 'danger' ? AlertTriangle : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div className={cn('inline-note', `note-${tone}`)}>
      <Icon size={17} className="note-icon" aria-hidden />
      <div>
        {title ? <strong className="note-title">{title}</strong> : null}
        {children ? <div className="note-body">{children}</div> : null}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Toasts */

type ToastTone = 'info' | 'success' | 'warning' | 'danger';
interface ToastItem { id: string; message: ReactNode; tone: ToastTone }
interface ToastContextValue { push: (message: ReactNode, tone?: ToastTone) => void }

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback((message: ReactNode, tone: ToastTone = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setItems((current) => [...current.slice(-3), { id, message, tone }]);
    timers.current.set(id, setTimeout(() => dismiss(id), 4200));
  }, [dismiss]);

  useEffect(() => () => {
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {items.length ? (
        <div className="toast-stack" aria-live="polite">
          {items.map((item) => {
            const Icon = item.tone === 'success' ? CheckCircle2 : item.tone === 'warning' || item.tone === 'danger' ? AlertTriangle : Info;
            return (
              <div key={item.id} className={cn('toast', `toast-${item.tone}`)}>
                <Icon size={17} aria-hidden />
                <span className="toast-message">{item.message}</span>
                <button type="button" className="toast-close" onClick={() => dismiss(item.id)} aria-label="Meldung schließen"><X size={14} /></button>
              </div>
            );
          })}
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}

// The toast hook intentionally lives beside its provider so both share one context.
// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) return { push: () => undefined };
  return context;
}
