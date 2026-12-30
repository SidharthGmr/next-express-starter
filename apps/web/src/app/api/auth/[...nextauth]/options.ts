import config from '@/config';
import { UserDto } from '@pms/types';
import axios from 'axios';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from "next-auth/providers/google";
/** Refresh this far before the access token actually expires. Must stay larger
 *  than the client-side pre-emptive refresh window in `utils/auth.ts`. */
const REFRESH_SKEW_MS = 120_000;

// Server-side only - never NEXT_PUBLIC_, or the secret ships in the browser bundle.
// The provider is registered only when both are present so a checkout without Google
// credentials still builds (CI runs `npm run build:web` with no secrets); a top-level
// throw would turn a missing optional integration into a failed deploy.
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
if (!googleClientId || !googleClientSecret) {
  // console.warn survives the production build; console.log/debug are stripped (next.config.mjs).
  console.warn('[auth] GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are unset - the Google sign-in button will not work.');
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: {
          label: 'Email',
          type: 'email',
          placeholder: '',
        },
        password: { label: 'Password', type: 'password' },
      },

      async authorize(credentials) {
        const loginUrl: string = `${config.apiBaseUrl}/auth/login`;

        try {
          const response = await axios.post(
            loginUrl,
            {
              email: credentials?.email,
              password: credentials?.password,
            },
            {
              headers: {
                'content-type': 'application/json',
                clientId: config.clientId,
              },
              withCredentials: false,
            }
          );

          return response.data.data.user;

        } catch (error) {
          // Throwing (rather than returning null) is what carries a message to the client:
          // NextAuth puts `error.message` in the callback redirect, and `signIn()` reads it
          // back off the URL. Returning null collapses everything to "CredentialsSignin".
          if (axios.isAxiosError(error)) {
            // No `response` means the request never landed - the API is down or unreachable.
            // Reporting that as bad credentials sends the user off hunting for a typo.
            if (!error.response) {
              throw new Error('Cannot reach the server. Please try again in a moment.');
            }
            throw new Error(error.response.data?.message || 'Invalid email or password');
          }
          throw new Error('Something went wrong while signing in. Please try again.');
        }
      },
    }),
    ...(googleClientId && googleClientSecret
      ? [
          GoogleProvider({
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            authorization: {
              params: {
                // Always show the account chooser. Without it, a browser already holding a
                // signed-in Google account that authorised this app before is bounced straight
                // through with no screen at all, which reads as "an account appeared without
                // asking me". The chooser is the moment the person picks - and so approves -
                // the identity being used.
                prompt: 'select_account',
              },
            },
          }),
        ]
      : []),
  ],
  secret: `${process.env.NEXTAUTH_SECRET}`,
  // callbacks: {
  //   async jwt({ token, user }) {
  //     if (user) {
  //       (token as any).user = user;
  //       if ((user as any).token) {
  //         (token as any).token = (user as any).token;
  //       }
  //     }
  //     return token;
  //   },

  //   async session({ session, token }) {
  //     (session as any).user = (token as any).user ?? session.user;
  //     (session as any).token = (token as any).token ?? null;
  //     return session;
  //   },

  // },

  callbacks: {
    /**
     * A Google sign-in only proves who the person is to Google - the API still has to issue
     * its own access/refresh pair, exactly as /auth/login does for a password. The exchange
     * happens here so that by the time the jwt callback runs, `user` carries the API tokens
     * whichever provider was used, and nothing downstream has to know the difference.
     */
    async signIn({ user, account }) {
      if (account?.provider !== 'google') {
        return true; // the credentials flow already carries API tokens out of authorize()
      }

      // The OAuth round-trip to Google and back loses all page context, so the button leaves
      // a short-lived cookie saying whether this press may create an account. The API accepts
      // no role parameter at all, so a forged cookie can at most reach the sign-up behaviour
      // the sign-up page offers anyway.
      let allowCreate = false;
      try {
        const { cookies } = await import('next/headers');
        allowCreate = cookies().get('g-allow-create')?.value === '1';
      } catch {
        // Outside a request scope (tests, some build steps) cookies() throws: fall back to
        // the safe default of "sign me in, do not register me".
      }

      try {
        const response = await axios.post(
          `${config.apiBaseUrl}/auth/google`,
          { idToken: account.id_token, allowCreate },
          { headers: { 'content-type': 'application/json', clientId: config.clientId } }
        );

        const data = response.data.data as { token: string; refreshToken: string; user: UserDto };
        // Mutating `user` is the supported hand-off: NextAuth passes this same object to the
        // jwt callback on the initial sign-in.
        Object.assign(user, data.user, { token: data.token, refreshToken: data.refreshToken });
        return true;
      } catch (error) {
        // No account for that Google address and this flow may not create one - nothing was
        // written. The sign-up page is where they authorise it: its button re-runs the OAuth
        // round-trip with allowCreate set, and Google skips its consent screen the second
        // time, so the detour costs one redirect. No email or name travels in this URL.
        if (axios.isAxiosError(error) && error.response?.data?.errorCode === 'GOOGLE_ACCOUNT_NOT_FOUND') {
          return '/sign-up?google=new';
        }

        const message =
          axios.isAxiosError(error) && error.response
            ? error.response.data?.message || 'Google sign-in failed'
            : 'Cannot reach the server. Please try again in a moment.';

        // Returning a URL rather than false is what lets the login page show the real reason;
        // false collapses every failure into a generic AccessDenied page.
        return `/login?error=${encodeURIComponent(message)}`;
      }
    },

    async jwt({ token, user }) {
      // 1. Initial Sign In
      if (user) {
        token = { ...token, ...user };

        const apiToken = (user as any).token as string | undefined;
        // Should be impossible - both providers attach one - but an unguarded split() here
        // would throw inside the callback rather than surfacing as a session error.
        if (!apiToken) {
          return { ...token, error: 'MissingApiToken' };
        }

        // Decode the JWT to find out when it actually expires
        const parsedToken = JSON.parse(Buffer.from(apiToken.split('.')[1], 'base64').toString());
        token.accessTokenExpires = parsedToken.exp * 1000;
        return token;
      }

      // 2. Return previous token while it is still comfortably valid.
      //    The skew keeps a caller that pre-empts expiry (see utils/auth.ts) from
      //    getting the old token back and immediately asking again.
      if (Date.now() < (token.accessTokenExpires as number) - REFRESH_SKEW_MS) {
        return token;
      }

      // 3. Access token is expiring, exchange the refresh token for a fresh pair.
      //    This callback is the ONLY place the refresh token is spent: the API
      //    rotates it on every use and revokes the session if an old one comes back,
      //    so a second refresher would sign the user out.
      try {
        const response = await axios.post(`${config.apiBaseUrl}/auth/refresh-token`, {
          token: token.refreshToken,
        }, {
          headers: { 'clientId': config.clientId, 'content-type': 'application/json' }
        });

        const refreshedTokens = response.data.data;
        const parsedNewToken = JSON.parse(Buffer.from(refreshedTokens.newToken.split('.')[1], 'base64').toString());

        return {
          ...token,
          token: refreshedTokens.newToken,
          refreshToken: refreshedTokens.refreshToken ?? token.refreshToken,
          accessTokenExpires: parsedNewToken.exp * 1000,
          error: undefined,
        };
      } catch (error) {
        return {
          ...token,
          error: "RefreshAccessTokenError",
        };
      }
    },

    async session({ session, token }) {
      // The refresh token stays in the encrypted NextAuth cookie — it must not be
      // handed to the browser, which only ever needs the short-lived access token.
      const { refreshToken, ...clientSafeToken } = token as Record<string, unknown>;
      session.user = clientSafeToken as unknown as UserDto;
      (session as any).error = token.error as string; // Pass any refresh errors to the client
      return session;
    },
  },
  session: { strategy: 'jwt' },
  events: {
    async signOut() { },
  },
  // Enable debug messages in the console if you are having problems
  debug: config.environment !== 'production',
  pages: {
    signIn: '/',
  },
};
