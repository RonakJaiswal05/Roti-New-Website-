// Sends the website's form submissions to the team's inbox, through Resend (resend.com).
// The underscore keeps Vercel from serving this file as an endpoint; the functions import it.
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY   the API key from resend.com → API Keys
//   NOTIFY_EMAIL     optional: the inbox for every submission (default teamrotibank@gmail.com);
//                    several addresses separated by commas
//   NOTIFY_FROM      optional sender, e.g. "Roti Bank website <forms@rotibankfoundation.org>".
//                    It needs that domain verified in Resend. Without it, Resend's shared sender is
//                    used, which only delivers to the email address the Resend account was opened with.

const env = k => (process.env[k] || "").trim();
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const filled = rows => rows.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "");

const TEAM_INBOX = "teamrotibank@gmail.com";
const inboxes = () => (env("NOTIFY_EMAIL") || TEAM_INBOX).split(",").map(s => s.trim()).filter(Boolean);
export const mailReady = () => !!env("RESEND_API_KEY");
export const inr = n => Number(n).toLocaleString("en-IN");
export const nowIST = () => new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";

// rows: [label, value] pairs, shown as a table. Empty values are left out.
// Never throws: a failed email is logged and must not stop a donation.
export async function sendMail({ subject, intro = "", rows = [], replyTo }) {
  if (!mailReady()) return { ok: false, skipped: true };
  const to = inboxes();
  const from = env("NOTIFY_FROM") || "Roti Bank Foundation <onboarding@resend.dev>";
  const list = filled(rows);
  // Same look as the old WordPress site's form emails: a white card on grey, each field as a
  // grey label bar with the answer underneath.
  const html = `<div style="background:#f2f2f2;padding:28px 10px;font-family:Arial,Helvetica,sans-serif">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-collapse:collapse">`
    + `<tr><td style="padding:26px 24px">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">`
    + list.map(([k, v]) => `<tr><td style="background:#f3f3f3;padding:12px 16px;font-size:16px;font-weight:bold;color:#222222">${esc(k)}</td></tr>`
      + `<tr><td style="padding:12px 16px 22px;font-size:16px;line-height:1.6;color:#444444">${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("")
    + `</table>`
    + (intro ? `<p style="margin:6px 16px 0;font-size:13px;line-height:1.5;color:#888888">${esc(intro)}</p>` : "")
    + `</td></tr></table>`
    + `<p style="margin:14px 0 0;text-align:center;font-size:12px;color:#999999">Sent by the Roti Foundation Mumbai website.</p></div>`;
  const text = list.map(([k, v]) => `${k}\n${v}`).join("\n\n") + (intro ? "\n\n" + intro : "");
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject: String(subject).replace(/\s+/g, " ").slice(0, 200), html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(6000)
    });
    if (!r.ok) { console.error("Email not sent", r.status, (await r.text().catch(() => "")).slice(0, 300)); return { ok: false }; }
    return { ok: true };
  } catch (e) {
    console.error("Email not sent", e?.message);
    return { ok: false };
  }
}
