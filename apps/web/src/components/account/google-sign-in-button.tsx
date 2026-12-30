'use client';

import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useState } from 'react';

/**
 * The official multicolour "G" from Google's sign-in branding assets. Its colours are fixed -
 * recolouring or masking it, or putting it on a non-neutral surface, breaks Google's branding
 * terms and gets flagged during OAuth verification.
 */
function GoogleG({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

type GoogleSignInButtonProps = {
  /** Google permits only these wordings: "Sign in with Google", "Sign up with Google", "Continue with Google". */
  label?: string;
  /** Where NextAuth lands after a successful sign-in. */
  callbackUrl?: string;
  /**
   * Whether this press may create an account for a Google address we have never seen.
   * False everywhere someone is signing in: the API refuses the unknown email and the person
   * lands on the sign-up page to authorise creation themselves. Only the sign-up page passes true.
   */
  allowCreate?: boolean;
  className?: string;
};

export default function GoogleSignInButton({ label = 'Sign in with Google', callbackUrl = '/login?google=1', allowCreate = false, className }: GoogleSignInButtonProps) {
  // The redirect takes a beat; lock the button so a double click cannot start two OAuth
  // flows. A failed sign-in navigates back here, which resets it.
  const [redirecting, setRedirecting] = useState(false);

  const handleClick = () => {
    setRedirecting(true);
    // Written on every click, never conditionally, so a stale value left by an abandoned
    // sign-up cannot ride along on a later sign-in. `path=/` is required or the NextAuth
    // callback route cannot see it.
    document.cookie = `g-allow-create=${allowCreate ? '1' : '0'}; path=/; max-age=300; samesite=lax`;
    void signIn('google', { callbackUrl });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={redirecting}
      aria-busy={redirecting}
      style={{ fontFamily: "Roboto, 'Helvetica Neue', Arial, sans-serif", letterSpacing: '0.25px' }}
      className={cn(
        'relative flex h-11 w-full select-none items-center justify-center gap-2.5 rounded-xl border px-3 text-sm font-medium transition-colors duration-150',
        // Google light-theme spec: white fill, #747775 hairline border, #1F1F1F label.
        'border-[#747775] bg-white text-[#1F1F1F]',
        // State layers: ~8% hover, ~12% pressed, standard focus ring.
        'hover:bg-[#303030]/[0.08] active:bg-[#303030]/[0.12]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]/60 focus-visible:ring-offset-2',
        'disabled:cursor-default disabled:border-[#1F1F1F]/20 disabled:bg-white disabled:text-[#1F1F1F]/40',
        className
      )}
    >
      {redirecting ? <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin text-[#1F1F1F]/40" /> : <GoogleG className="h-[18px] w-[18px] shrink-0" />}
      <span className="truncate">{redirecting ? 'Redirecting to Google…' : label}</span>
    </button>
  );
}
