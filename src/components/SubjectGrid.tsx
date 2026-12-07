import type { CSSProperties } from 'react';
import { SUBJECTS } from '../lib/types';
import { cn } from '../lib/utils';

export function SubjectGrid({ value, onChange, compact }: { value: string; onChange: (subject: string) => void; compact?: boolean }) {
  return (
    <div className={cn('subject-grid', compact && 'subject-grid-compact')}>
      {SUBJECTS.map((subject) => (
        <button
          key={subject.id}
          type="button"
          className={cn('subject-chip', value === subject.name && 'subject-chip-active')}
          onClick={() => onChange(subject.name)}
          aria-pressed={value === subject.name}
          style={{ '--subject-color': subject.color } as CSSProperties}
        >
          <span className="subject-icon" aria-hidden>{subject.icon}</span>
          <span>{subject.name}</span>
        </button>
      ))}
    </div>
  );
}
