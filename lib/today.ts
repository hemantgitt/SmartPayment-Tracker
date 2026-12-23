/** Today's date as yyyy-mm-dd in India time, so the server and the browser agree on the day. */
export function todayISO(now: Date = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
}
