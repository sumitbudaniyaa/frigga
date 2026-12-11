import type { ReactNode } from 'react';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-page px-4 py-8">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 inline-flex items-center text-[15px] font-semibold text-ink">
          <span>ApplyTrack</span>
        </div>
        <h1 className="text-[32px] leading-tight font-bold text-ink">{title}</h1>
        <p className="mt-2 mb-6 text-[13px] text-ink-secondary">{subtitle}</p>
        {children}
      </div>
    </main>
  );
}
