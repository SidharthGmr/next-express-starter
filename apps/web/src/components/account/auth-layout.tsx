'use client';

import { cn } from '@/lib/utils';
import { Layers, ShieldCheck, Zap } from 'lucide-react';
import { ReactNode } from 'react';

interface AuthLayoutProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

const HIGHLIGHTS = [
  { icon: ShieldCheck, label: 'Secure auth' },
  { icon: Layers, label: 'Typed end to end' },
  { icon: Zap, label: 'Ready to deploy' },
];

/**
 * Full-viewport shell for the account screens: a soft brand-tinted wash with the card
 * centered in the remaining space. The gradient lives here (not GradientPanel) so the
 * page always fills the screen with no rounded inset.
 */
export default function AuthLayout({ children, className, contentClassName }: AuthLayoutProps) {
  return (
    <main
      className={cn(
        'relative isolate flex min-h-svh flex-col overflow-hidden bg-gradient-to-br from-secondary/15 via-background to-primary/10',
        className
      )}
    >
      {/* Soft glows in opposite corners so the wash has some depth. */}
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-secondary/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />

      <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
        <div className={cn('w-full max-w-[440px] lg:max-w-[880px]', contentClassName)}>
          {children}

          {/* On large screens the card's brand panel carries this message. */}
          <ul className="mt-7 flex flex-wrap items-center justify-center gap-2 lg:hidden">
            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border bg-card/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur"
              >
                <Icon className="h-3.5 w-3.5 text-primary" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
