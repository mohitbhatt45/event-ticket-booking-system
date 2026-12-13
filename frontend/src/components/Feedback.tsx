import { ReactNode } from 'react';

export const ErrorNote = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="rounded-md bg-bad-tint px-3 py-2 text-sm text-bad">
    {children}
  </p>
);

export const SuccessNote = ({ children }: { children: ReactNode }) => (
  <p role="status" className="rounded-md bg-ok-tint px-3 py-2 text-sm text-ok">
    {children}
  </p>
);

export const Loading = ({ label = 'Loading' }: { label?: string }) => (
  <p role="status" className="py-12 text-center text-ink-soft">
    {label}…
  </p>
);

export const Empty = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="rounded-lg border border-dashed border-ink/25 bg-white/60 px-6 py-12 text-center">
    <p className="font-display text-lg font-semibold">{title}</p>
    {hint && <p className="mt-1 text-sm text-ink-soft">{hint}</p>}
  </div>
);
