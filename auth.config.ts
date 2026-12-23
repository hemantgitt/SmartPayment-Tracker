import type { NextAuthConfig } from "next-auth"

// Edge-safe part of the auth config (no database, no bcrypt). Used by proxy.ts.
const PUBLIC_PREFIXES = ["/login", "/signup", "/forgot-password", "/reset-password", "/invoice/"]

export const authConfig = {
  trustHost: true, // the app runs behind Vercel's proxy; also lets `next start` work on localhost
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [], // real providers are added in auth.ts
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const loggedIn = !!auth?.user
      const isAuthPage =
        nextUrl.pathname === "/login" || nextUrl.pathname === "/signup"
      const isPublic = PUBLIC_PREFIXES.some((p) => nextUrl.pathname.startsWith(p))
      if (isAuthPage && loggedIn) return Response.redirect(new URL("/", nextUrl))
      return isPublic || loggedIn // false -> redirected to /login
    },
    jwt({ token, user }) {
      if (user?.id) token.id = user.id
      return token
    },
    session({ session, token }) {
      if (token.id) session.user.id = String(token.id)
      return session
    },
  },
} satisfies NextAuthConfig
