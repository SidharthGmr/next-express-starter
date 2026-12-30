import { Metadata } from 'next';
import Link from 'next/link';
import { Compass, MoveLeft } from 'lucide-react';
import config from '@/config';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: `Page Not Found - ${config.appName}`,
  // The root layout streams its shell before notFound() resolves, so these responses go out
  // as 200 (a soft 404). noindex keeps crawlers from indexing them regardless.
  robots: { index: false, follow: false },
};

/** Star positions as percentages, spread by hand so the field looks random but never clusters. */
const STARS = [
  { top: '12%', left: '18%', size: 3, delay: '0s' },
  { top: '22%', left: '72%', size: 2, delay: '0.9s' },
  { top: '34%', left: '8%', size: 2, delay: '1.7s' },
  { top: '15%', left: '46%', size: 2, delay: '2.4s' },
  { top: '64%', left: '14%', size: 3, delay: '0.5s' },
  { top: '72%', left: '82%', size: 2, delay: '1.3s' },
  { top: '48%', left: '90%', size: 3, delay: '2.1s' },
  { top: '82%', left: '38%', size: 2, delay: '0.2s' },
  { top: '58%', left: '60%', size: 2, delay: '2.8s' },
  { top: '28%', left: '88%', size: 2, delay: '1.1s' },
];

export default function NotFound() {
  return (
    <main className="nf-scene relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      <style>{`
        .nf-grid {
          background-image:
            linear-gradient(hsl(var(--border) / 0.5) 1px, transparent 1px),
            linear-gradient(90deg, hsl(var(--border) / 0.5) 1px, transparent 1px);
          background-size: 44px 44px;
          mask-image: radial-gradient(ellipse 70% 60% at 50% 42%, black 10%, transparent 70%);
          -webkit-mask-image: radial-gradient(ellipse 70% 60% at 50% 42%, black 10%, transparent 70%);
        }
        @keyframes nf-drift-a { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(46px,-30px) scale(1.12); } }
        @keyframes nf-drift-b { 0%,100% { transform: translate(0,0) scale(1.08); } 50% { transform: translate(-40px,26px) scale(0.95); } }
        @keyframes nf-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
        @keyframes nf-orbit { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes nf-twinkle { 0%,100% { opacity: .15; transform: scale(.7); } 50% { opacity: .9; transform: scale(1.15); } }
        .nf-blob-a { animation: nf-drift-a 13s ease-in-out infinite; }
        .nf-blob-b { animation: nf-drift-b 16s ease-in-out infinite; }
        .nf-digit { animation: nf-float 5.5s ease-in-out infinite; }
        .nf-ring { animation: nf-float 5.5s ease-in-out infinite .4s; }
        .nf-orbit { animation: nf-orbit 9s linear infinite; }
        .nf-star { animation: nf-twinkle 3.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .nf-blob-a, .nf-blob-b, .nf-digit, .nf-ring, .nf-orbit, .nf-star { animation: none; }
        }
      `}</style>

      {/* Backdrop: a faint grid fading out radially, two slow-drifting color blobs, twinkling stars. */}
      <div aria-hidden className="nf-grid absolute inset-0 -z-10" />
      <div aria-hidden className="nf-blob-a absolute -z-10 left-[12%] top-[16%] h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
      <div aria-hidden className="nf-blob-b absolute -z-10 bottom-[10%] right-[10%] h-80 w-80 rounded-full bg-secondary/20 blur-3xl" />
      {STARS.map((s, i) => (
        <span
          key={i}
          aria-hidden
          className="nf-star absolute -z-10 rounded-full bg-primary/60"
          style={{ top: s.top, left: s.left, width: s.size, height: s.size, animationDelay: s.delay }}
        />
      ))}

      {/* Brand lockup. */}
      <Link href="/" className="inline-flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2 duration-500">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-black text-primary-foreground shadow-lg shadow-primary/25">
          {config.appName.trim().charAt(0).toUpperCase() || 'N'}
        </span>
        <span className="text-sm font-bold tracking-tight">{config.appName}</span>
      </Link>

      {/* The 404: two floating digits around a slowly orbiting "planet ring" zero. */}
      <div className="mt-10 flex select-none items-center gap-3 sm:gap-5 animate-in fade-in zoom-in-95 duration-700">
        <span className="nf-digit bg-gradient-to-b from-foreground to-foreground/40 bg-clip-text text-[96px] font-black leading-none tracking-tighter text-transparent sm:text-[150px]">
          4
        </span>

        <span className="nf-ring relative flex h-[84px] w-[84px] items-center justify-center sm:h-[128px] sm:w-[128px]" role="presentation">
          {/* The zero itself. */}
          <span className="absolute inset-[10px] rounded-full border-[7px] border-primary/30 sm:border-[10px]" />
          {/* Orbit path + satellite. */}
          <span className="nf-orbit absolute inset-0">
            <span className="absolute inset-0 rounded-full border border-dashed border-primary/40" />
            <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_14px_hsl(var(--primary)/0.8)]" />
          </span>
          {/* Core glow. */}
          <span className="h-4 w-4 rounded-full bg-primary/50 blur-[2px]" />
        </span>

        <span className="nf-digit bg-gradient-to-b from-foreground to-foreground/40 bg-clip-text text-[96px] font-black leading-none tracking-tighter text-transparent sm:text-[150px] [animation-delay:.8s]">
          4
        </span>
      </div>

      <div className="mt-8 text-center animate-in fade-in slide-in-from-bottom-3 duration-700">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Lost in space</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">This page drifted off the map</h1>
        <p className="mx-auto mt-3 max-w-[42ch] text-sm leading-relaxed text-muted-foreground">
          The page you are looking for never existed, was moved, or the link is simply wrong. Let&apos;s get you back on course.
        </p>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row animate-in fade-in slide-in-from-bottom-4 duration-700">
        <Button asChild className="group h-11 rounded-xl px-6 font-semibold shadow-lg shadow-primary/25">
          <Link href="/">
            <MoveLeft className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden />
            Go home
          </Link>
        </Button>
        <Button asChild variant="outline" className="group h-11 rounded-xl bg-background/60 px-6 font-semibold backdrop-blur">
          <Link href="/admin">
            <Compass className="mr-2 h-4 w-4 transition-transform duration-500 group-hover:rotate-[360deg]" aria-hidden />
            Open dashboard
          </Link>
        </Button>
      </div>

      <p className="mt-10 font-mono text-[11px] text-muted-foreground/60 animate-in fade-in duration-1000">ERR_404 · PAGE_NOT_FOUND</p>
    </main>
  );
}
