/**
 * Screens pushed on top of a tab (New invoice, Invoice detail, Edit invoice):
 * the floating tab bar hides there, like in a native app, and the sticky action
 * bar sits at the very bottom instead of above it.
 */
export const isPushedScreen = (pathname: string) =>
  pathname.startsWith("/dashboard/invoices/")
