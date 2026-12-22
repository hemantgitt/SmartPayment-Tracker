import bcrypt from "bcryptjs"
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"

import { authConfig } from "@/auth.config"
import { db } from "@/lib/db"
import { loginSchema } from "@/lib/auth-validation"

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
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
