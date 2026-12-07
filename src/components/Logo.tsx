import { useId } from 'react';
import { cn } from '../lib/utils';

export function LogoMark({ size = 38, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cn('logo-mark', className)} role="img" aria-label="ZENEX study">
      <defs>
        <linearGradient id={`lz-${id}`} x1="12" y1="10" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8B7BFF" />
          <stop offset="1" stopColor="#2ED3A6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill="#0B1020" />
      <circle cx="32" cy="28" r="22" fill="#6D5EF8" opacity="0.18" />
      <path d="M18 19h28L29 39h17v7H18l17-20H18z" fill={`url(#lz-${id})`} />
    </svg>
  );
}

export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('logo', className)}>
      <LogoMark size={compact ? 32 : 38} />
      {!compact ? (
        <span className="logo-text">
          <span className="logo-name">ZENEX</span>
          <span className="logo-sub">study</span>
        </span>
      ) : null}
    </span>
  );
}
