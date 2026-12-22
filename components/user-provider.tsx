"use client"

import * as React from "react"

export type AppUser = {
  id: string
  name: string
  email: string
  phone: string
  /** Avatar data URL or URL; "" means show initials. */
  image: string
}

const UserContext = React.createContext<AppUser | null>(null)

/** The signed-in user, loaded from the database in the app layout. */
export function UserProvider({
  user,
  children,
}: {
  user: AppUser
  children: React.ReactNode
}) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>
}

export function useUser() {
  const user = React.useContext(UserContext)
  if (!user) throw new Error("useUser must be used inside <UserProvider>")
  return user
}
