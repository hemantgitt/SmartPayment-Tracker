import nodemailer from "nodemailer"

/**
 * Sends an email. Pick one by setting env vars (checked in this order):
 *  1. GMAIL_USER + GMAIL_APP_PASSWORD: sends from your Gmail over SMTP. No domain needed, delivers to anyone.
 *  2. RESEND_KEY (or RESEND_API_KEY): Resend. Without a verified domain it only delivers to the Resend account's own email.
 *  3. Neither (local dev): the message is printed to the server console.
 */
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const gmailUser = process.env.GMAIL_USER
  const gmailPass = process.env.GMAIL_APP_PASSWORD
  if (gmailUser && gmailPass) {
    try {
      const transport = nodemailer.createTransport({
        service: "gmail",
        auth: { user: gmailUser, pass: gmailPass.replace(/\s/g, "") },
      })
      await transport.sendMail({ from: process.env.EMAIL_FROM ?? `Paylane <${gmailUser}>`, to, subject, html })
      return true
    } catch (e) {
      console.error("[email] Gmail send failed:", e)
      return false
    }
  }

  const key = process.env.RESEND_KEY ?? process.env.RESEND_API_KEY
  if (!key) {
    console.log(`[email] No email provider configured. To: ${to}\nSubject: ${subject}\n${html}`)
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
  if (!res.ok) console.error("[email] Resend failed:", res.status, await res.text())
  return res.ok
}
