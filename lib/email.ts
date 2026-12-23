/**
 * Sends an email through Resend (https://resend.com) with a plain fetch.
 * Needs RESEND_KEY (RESEND_API_KEY also works); EMAIL_FROM is optional (defaults to Resend's test sender,
 * which only delivers to the email address of your Resend account until you verify a domain).
 * Without a key (local dev) the message is printed to the server console instead.
 */
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const key = process.env.RESEND_KEY ?? process.env.RESEND_API_KEY
  if (!key) {
    console.log(`[email] RESEND_KEY not set. To: ${to}\nSubject: ${subject}\n${html}`)
    return true
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Paylane <onboarding@resend.dev>",
      to,
      subject,
      html,
    }),
  })
  if (!res.ok) console.error("[email] send failed:", res.status, await res.text())
  return res.ok
}
