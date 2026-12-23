import { INDIAN_STATES } from "./types.ts"

/**
 * The first two digits of a GSTIN are the GST code of the state, so choosing a state decides them.
 * The other 13 characters (PAN, entity number, check digit) belong to the business and can't be guessed.
 *
 * - empty GSTIN + `fillEmpty`: start it with the state's code (e.g. "29")
 * - GSTIN already starting with two digits: swap those digits for the chosen state's code
 * - anything else is left as typed
 */
export function withStateCode(gstin: string, state: string, fillEmpty = true): string {
  const code = INDIAN_STATES.find((s) => s.name === state)?.code
  const g = gstin.trim().toUpperCase()
  if (!code) return g
  if (g.length < 2) return fillEmpty || g ? code : ""
  if (/^\d{2}/.test(g)) return code + g.slice(2)
  return g
}
