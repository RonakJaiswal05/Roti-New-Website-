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
  const from = env("NOTIFY_FROM") || "Roti Bank website <onboarding@resend.dev>";
  const list = filled(rows);
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#121a33">`
    + (intro ? `<p style="margin:0 0 14px">${esc(intro)}</p>` : "")
    + `<table style="border-collapse:collapse">`
    + list.map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#5b6478;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-weight:bold">${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("")
    + `</table><p style="margin:20px 0 0;color:#8a92a6;font-size:12px">Sent by the Roti Foundation Mumbai website.</p></div>`;
  const text = (intro ? intro + "\n\n" : "") + list.map(([k, v]) => `${k}: ${v}`).join("\n");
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
