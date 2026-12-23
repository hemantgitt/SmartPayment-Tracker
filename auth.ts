import bcrypt from "bcryptjs"
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"

import { authConfig } from "@/auth.config"
import { db } from "@/lib/db"
import { googleClientId, googleClientSecret } from "@/lib/google-env"
import { loginSchema, normalizeEmail } from "@/lib/auth-validation"

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    // Google sign-in: find the account with that email, or create it (with its empty Business) the first time.
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true
      const email = normalizeEmail(profile?.email)
      if (!email || profile?.email_verified !== true) return false
      const existing = await db.user.findUnique({ where: { email }, select: { id: true } })
      if (!existing) {
        const name = String(profile?.name ?? email.split("@")[0])
        await db.user.create({
          data: {
            name,
            email,
            image: String(profile?.picture ?? ""),
            business: { create: { name: `${name}'s business`, email } },
          },
        })
      }
      return true
    },
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google") {
        // Google's own id isn't ours: use the id of the account in our database.
        const found = await db.user.findUnique({ where: { email: normalizeEmail(profile?.email) }, select: { id: true } })
        if (found) token.id = found.id
        return token
      }
      if (user?.id) token.id = user.id
      return token
    },
  },
  providers: [
    Google({ clientId: googleClientId, clientSecret: googleClientSecret }),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema(raw as Record<string, unknown>)
        if (!parsed.ok) return null
        const user = await db.user.findUnique({ where: { email: parsed.email } })
        if (!user?.passwordHash) return null
        const ok = await bcrypt.compare(parsed.password, user.passwordHash)
        return ok ? { id: user.id, name: user.name, email: user.email } : null
      },
    }),
  ],
})
