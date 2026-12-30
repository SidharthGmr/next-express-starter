'use client';

import config from '@/config';
import { cn } from '@/lib/utils';
import { Check, LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';

/**
 * The shared look of every account card: the card shell, headings, field rows, dividers and
 * the secondary link button. Login, sign-up and the password flows compose these, so one
 * change here restyles them all.
 *
 * Design language: a glassy card with a 1px gradient hairline (padded wrapper, not a border,
 * so it survives dark mode), an ambient primary glow behind it, a hairline accent along the
 * top edge, and soft-spring entrance. Fields are quiet at rest and light up on focus.
 */

/* ------------------------------- field tokens ------------------------------ */

export const AUTH_FIELD =
  'flex h-11 items-center gap-2.5 rounded-xl border border-border/70 bg-background/70 px-3 shadow-sm transition-all duration-200 ' +
  'hover:border-border focus-within:border-primary/60 focus-within:bg-background focus-within:shadow-[0_0_0_4px_hsl(var(--primary)/0.12)]';

export const AUTH_CONTROL =
  'h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/60 disabled:cursor-not-allowed autofill:shadow-[inset_0_0_0_1000px_hsl(var(--background))]';

export const AUTH_FIELD_INVALID =
  'border-destructive/60 bg-destructive/[0.03] focus-within:border-destructive focus-within:shadow-[0_0_0_4px_hsl(var(--destructive)/0.12)]';

export const AUTH_LABEL = 'text-xs font-semibold uppercase tracking-wide text-muted-foreground';

/* --------------------------------- the card -------------------------------- */

const BRAND_POINTS = [
  { title: 'Secure by default', body: 'JWT sessions with silent refresh, RBAC on every route.' },
  { title: 'Typed end to end', body: 'One shared types package drives the API, forms and tables.' },
  { title: 'Ready to deploy', body: 'Vercel-friendly API, UI and Cloudinary media out of the box.' },
];

/**
 * Split auth card: a brand panel on the left, the form on the right. Below `lg` the brand
 * panel disappears and the card collapses to the single-column form, so phones see only
 * what they can act on. `className` styles the form pane (the right half).
 */
export function AuthCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="relative animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
      {/* Ambient glow floating behind the card, clipped by nothing so it bleeds into the page. */}
      <div aria-hidden className="absolute -inset-x-8 -top-12 h-44 rounded-[50%] bg-primary/15 blur-3xl" />

      {/* 1px gradient hairline: a padded gradient wrapper reads as a border that fades at the sides. */}
      <div className="relative rounded-[1.75rem] bg-gradient-to-b from-border via-border/40 to-border/80 p-px shadow-[0_32px_80px_-32px_hsl(var(--primary)/0.4),0_4px_20px_-8px_rgb(0_0_0/0.1)]">
        <div className="relative grid overflow-hidden rounded-[calc(1.75rem-1px)] bg-card/95 backdrop-blur-xl lg:grid-cols-2">
          {/* Accent hairline along the top edge. */}
          <div aria-hidden className="absolute inset-x-12 top-0 z-10 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent" />

          {/* ------------------------------ left: brand panel ------------------------------ */}
          <aside className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-primary/70 p-8 text-primary-foreground lg:flex lg:flex-col xl:p-10">
            {/* Decorative geometry: two soft orbs and a faint ring, nothing that competes with the copy. */}
            <div aria-hidden className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
            <div aria-hidden className="absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-black/10 blur-3xl" />
            <div aria-hidden className="absolute right-10 top-10 h-28 w-28 rounded-full border border-white/15" />

            <div className="relative flex h-full flex-col">
              {/* Neutral monogram lockup instead of a brand image, so the template ships logo-ready. */}
              <Link href="/" className="inline-flex w-fit items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-sm font-black ring-1 ring-inset ring-white/25">
                  {config.appName.trim().charAt(0).toUpperCase() || 'N'}
                </span>
                <span className="text-sm font-bold tracking-tight">{config.appName}</span>
              </Link>

              <div className="mt-auto space-y-8 pt-10">
                <h2 className="text-3xl font-bold leading-tight tracking-tight">
                  Everything is wired.
                  <br />
                  <span className="text-primary-foreground/80">Just start building.</span>
                </h2>

                <ul className="space-y-4">
                  {BRAND_POINTS.map(({ title, body }) => (
                    <li key={title} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-inset ring-white/25">
                        <Check className="h-3 w-3" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-tight">{title}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-primary-foreground/70">{body}</span>
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="border-t border-white/15 pt-5 text-[11px] text-primary-foreground/60">
                  © {new Date().getFullYear()} {config.appName}
                </p>
              </div>
            </div>
          </aside>

          {/* ------------------------------- right: the form ------------------------------- */}
          <div className={cn('relative p-6 sm:p-8 xl:p-10', className)}>
            {/* A faint sheen in the corner so the surface never reads as flat. */}
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-primary/[0.07] blur-2xl" />
            <div className="relative">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- header ---------------------------------- */

export function AuthCardHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
}: {
  /** Optional pill above the title; omitted, the title sits alone. */
  eyebrow?: string;
  title: string;
  /** Plain text or JSX (e.g. a sentence with an inline link). */
  description: ReactNode;
  icon: LucideIcon;
}) {
  return (
    <header>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
              <span aria-hidden className="h-1 w-1 rounded-full bg-primary" />
              {eyebrow}
            </span>
          )}
          <h1 className={cn('bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-2xl font-bold tracking-tight text-transparent', eyebrow && 'mt-3')}>
            {title}
          </h1>
        </div>

        {/* Gradient icon tile with a soft cast shadow in the brand color. */}
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-lg shadow-primary/30 ring-1 ring-inset ring-white/20">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>

      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </header>
  );
}

/* --------------------------------- pieces ---------------------------------- */

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="my-4 flex items-center gap-3" role="separator" aria-label={label}>
      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-transparent to-border" />
      <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/80">{label}</span>
      <span aria-hidden className="h-px flex-1 bg-gradient-to-l from-transparent to-border" />
    </div>
  );
}

export function AuthAltAction({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-background/60 text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-px hover:border-primary/40 hover:bg-primary/5 hover:text-primary hover:shadow-md active:translate-y-0"
    >
      {children}
    </Link>
  );
}

export function AuthFootnote({ children }: { children: ReactNode }) {
  return <p className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground/90">{children}</p>;
}
