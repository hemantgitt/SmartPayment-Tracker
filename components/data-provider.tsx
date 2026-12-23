"use client"

import * as React from "react"

import { makeHelpers, type DataHelpers } from "@/lib/data-helpers"
import type { Client, Invoice } from "@/lib/mock-data"

const DataContext = React.createContext<DataHelpers | null>(null)

/** The signed-in user's invoices and clients, loaded from the database by the app layout. */
export function DataProvider({
  invoices,
  clients,
  children,
}: {
  invoices: Invoice[]
  clients: Client[]
  children: React.ReactNode
}) {
  const value = React.useMemo(() => makeHelpers(invoices, clients), [invoices, clients])
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = React.useContext(DataContext)
  if (!ctx) throw new Error("useData must be used inside <DataProvider>")
  return ctx
}
