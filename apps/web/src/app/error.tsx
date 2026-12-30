'use client';

import { Button } from '@/components/ui/button';
import config from '@/config';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { useEffect } from 'react';

type ErrorProps = {
  error?: Error & { digest?: string };
  reset: () => void;
};

/**
 * Route-level error boundary: a "system pulse" scene - the warning core emits sonar rings
 * while everything else stays calm. Kept as console.error so the compiler's removeConsole
 * leaves the logging in place.
 */
export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    if (error) console.error('Error caught in ErrorBoundary:', error);
  }, [error]);

  return (
    <main className="relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      <style>{`
        .err-grid {
          background-image:
            linear-gradient(hsl(var(--border) / 0.5) 1px, transparent 1px),
            linear-gradient(90deg, hsl(var(--border) / 0.5) 1px, transparent 1px);
          background-size: 44px 44px;
          mask-image: radial-gradient(ellipse 70% 60% at 50% 45%, black 10%, transparent 70%);
          -webkit-mask-image: radial-gradient(ellipse 70% 60% at 50% 45%, black 10%, transparent 70%);
        }
        @keyframes err-sonar { 0% { transform: scale(.55); opacity: .7; } 100% { transform: scale(1.9); opacity: 0; } }
        @keyframes err-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes err-drift { 0%,100% { transform: translate(0,0); } 50% { transform: translate(-34px,22px); } }
        @keyframes err-flicker { 0%,100% { opacity: 1; } 92% { opacity: 1; } 95% { opacity: .35; } 97% { opacity: 1; } }
        .err-sonar { animation: err-sonar 2.6s cubic-bezier(.22,.61,.36,1) infinite; }
        .err-sonar-late { animation: err-sonar 2.6s cubic-bezier(.22,.61,.36,1) infinite 1.3s; }
        .err-core { animation: err-bob 5s ease-in-out infinite; }
        .err-blob { animation: err-drift 14s ease-in-out infinite; }
        .err-flicker { animation: err-flicker 4s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .err-sonar, .err-sonar-late, .err-core, .err-blob, .err-flicker { animation: none; }
          .err-sonar, .err-sonar-late { display: none; }
        }
      `}</style>

      {/* Backdrop: fading grid plus one slow destructive-tinted blob. */}
      <div aria-hidden className="err-grid absolute inset-0 -z-10" />
      <div aria-hidden className="err-blob absolute -z-10 left-[16%] top-[18%] h-72 w-72 rounded-full bg-destructive/10 blur-3xl" />
      <div aria-hidden className="absolute -z-10 bottom-[12%] right-[12%] h-72 w-72 rounded-full bg-primary/10 blur-3xl" />

      {/* Brand lockup. */}
      <span className="inline-flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2 duration-500">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-black text-primary-foreground shadow-lg shadow-primary/25">
          {config.appName.trim().charAt(0).toUpperCase() || 'N'}
        </span>
        <span className="text-sm font-bold tracking-tight">{config.appName}</span>
      </span>

      {/* The pulsing warning core with two expanding sonar rings. */}
      <div className="err-core relative mt-12 flex h-36 w-36 items-center justify-center animate-in fade-in zoom-in-90 duration-700">
        <span aria-hidden className="err-sonar absolute inset-0 rounded-full border-2 border-destructive/40" />
        <span aria-hidden className="err-sonar-late absolute inset-0 rounded-full border-2 border-destructive/30" />
        <span className="flex h-24 w-24 items-center justify-center rounded-[1.6rem] border border-destructive/20 bg-destructive/10 shadow-[0_0_50px_hsl(var(--destructive)/0.25)] backdrop-blur">
          <AlertTriangle className="err-flicker h-10 w-10 text-destructive" aria-hidden />
        </span>
      </div>

      <div className="mt-8 text-center animate-in fade-in slide-in-from-bottom-3 duration-700">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-destructive">Unexpected error</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Something went wrong</h1>
        <p className="mx-auto mt-3 max-w-[42ch] text-sm leading-relaxed text-muted-foreground">
          An unexpected error interrupted this page. It was not your fault &mdash; trying again usually clears it.
        </p>
        {error?.digest && (
          <p className="mt-4 inline-block rounded-full border border-destructive/20 bg-destructive/5 px-3 py-1 font-mono text-[11px] text-muted-foreground">
            REF: {error.digest}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row animate-in fade-in slide-in-from-bottom-4 duration-700">
        <Button type="button" onClick={() => reset()} className="group h-11 rounded-xl px-6 font-semibold shadow-lg shadow-primary/25">
          <RotateCcw className="mr-2 h-4 w-4 transition-transform duration-500 group-hover:-rotate-[360deg]" aria-hidden />
          Try again
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => window.location.assign('/')}
          className="group h-11 rounded-xl bg-background/60 px-6 font-semibold backdrop-blur"
        >
          <Home className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5" aria-hidden />
          Go home
        </Button>
      </div>

      <p className="mt-10 font-mono text-[11px] text-muted-foreground/60 animate-in fade-in duration-1000">ERR_500 · SOMETHING_BROKE</p>
    </main>
  );
}
