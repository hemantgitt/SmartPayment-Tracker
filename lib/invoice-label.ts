/** "Saffron Labs · INV-2026-0008": how an invoice is named in dialogs and toasts. */
export const invoiceLabel = (clientName: string | undefined, number: string) =>
  clientName ? `${clientName} · ${number}` : number
