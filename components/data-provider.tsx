"use client"

import * as React from "react"

import { makeHelpers, type DataHelpers } from "@/lib/data-helpers"
import type { Business, Client, Invoice, InvoiceSettings } from "@/lib/types"

const DataContext = React.createContext<DataHelpers | null>(null)

/** The signed-in user's invoices and clients, loaded from the database by the app layout. */
export function DataProvider({
  invoices,
  clients,
  business,
  settings,
  children,
}: {
  invoices: Invoice[]
  clients: Client[]
  business: Business
  settings: InvoiceSettings
  children: React.ReactNode
}) {
  const value = React.useMemo(() => makeHelpers(invoices, clients, business, settings),
    [invoices, clients, business, settings]
  )
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = React.useContext(DataContext)
  if (!ctx) throw new Error("useData must be used inside <DataProvider>")
  return ctx
}
