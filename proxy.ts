import NextAuth from "next-auth"

import { authConfig } from "@/auth.config"

// Sends visitors without a session to /login (rules live in auth.config.ts).
const { auth } = NextAuth(authConfig)
export default auth

export const config = {
  // Skip Auth.js routes, Next internals and anything with a file extension (icons, manifest, sw.js).
  matcher: ["/((?!api/auth|_next/static|_next/image|.*\\..*).*)"],
}
