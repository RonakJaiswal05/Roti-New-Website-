// POST /api/send-form
// The website's other forms (Samachar sign-up, volunteering, 80G receipt for a bank transfer)
// arrive here and go to the team's inbox by email (see _mail.js for the settings).
// 503 means email isn't set up yet: the page then falls back to writing the email itself.

import { sendMail, mailReady, inr, nowIST } from "./_mail.js";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const clip = (v, n = 300) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
// Keeps the visitor's line breaks: an address becomes "line 1, line 2", a message keeps its lines.
const lines = (v, sep, n) => String(v ?? "").split(/\r?\n/).map(l => l.replace(/\s+/g, " ").trim().replace(/,+$/, "").trim()).filter(Boolean).join(sep).slice(0, n);
const list = (v, n = 6) => (Array.isArray(v) ? v : v ? [v] : []).map(x => clip(x, 60)).filter(Boolean).slice(0, n);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE = /^[6-9]\d{9}$/;
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const mobile = v => clip(v, 20).replace(/\D/g, "").slice(-10);

// Each form: check(d) returns an error message or "", mail(d) returns the email.
const FORMS = {
  samachar: {
    check: d => clip(d.name).length < 2 ? "Please add your name."
      : !d.email && !d.whatsapp ? "Please add an email address or a WhatsApp number."
      : d.email && !EMAIL.test(d.email) ? "Please check the email address."
      : d.whatsapp && !MOBILE.test(d.whatsapp) ? "Please check the WhatsApp number: 10 digits."
      : "",
    mail: d => ({
      subject: `Roti Bank Foundation - New Samachar Sign-up From Website - ${d.name}`,
      intro: "Someone asked to receive the Roti Bank Samachar every month.",
      rows: [["Name", d.name], ["Email", d.email], ["WhatsApp", d.whatsapp], ["Signed up", nowIST()]],
      replyTo: d.email
    })
  },
  volunteer: {
    check: d => clip(d.name).length < 2 ? "Please add your name."
      : !MOBILE.test(d.mobile) ? "Please add a 10-digit mobile number."
      : d.email && !EMAIL.test(d.email) ? "Please check the email address."
      : "",
    mail: d => ({
      subject: `Roti Bank Foundation - New Volunteer Form Submission From Website - ${d.name}${d.area ? `, ${d.area}` : ""}`,
      intro: "Someone signed up to volunteer on the website.",
      rows: [["Name", d.name], ["Mobile / WhatsApp", d.mobile], ["Email", d.email], ["Area or city", d.area], ["Would like to help with", d.help.join(", ")],
        ["Available", d.when], ["Message", d.message], ["Signed up", nowIST()]],
      replyTo: d.email
    })
  },
  transfer: {
    check: d => clip(d.utr).length < 4 ? "Please add the UTR or reference number of your transfer."
      : !(+d.amount > 0) ? "Please add the amount you transferred."
      : d.name.split(" ").length < 2 ? "Please add your full name, as on your PAN."
      : !PAN.test(d.pan) ? "Please check the PAN."
      : d.address.length < 10 ? "Please add your full address with PIN code."
      : !MOBILE.test(d.mobile) ? "Please add a 10-digit mobile number."
      : !EMAIL.test(d.email) ? "Please add your email, so we can send your receipt."
      : "",
    mail: d => ({
      subject: `Roti Bank Foundation - New 80G Receipt Request From Website - bank transfer of ₹${inr(d.amount)} from ${d.name}`,
      intro: "A donor who paid by bank transfer asked for their 80G receipt. Match the UTR with the bank statement before issuing it.",
      rows: [["UTR / reference", d.utr], ["Amount", `₹${inr(d.amount)}`], ["Full name", d.name], ["PAN", d.pan], ["Address", d.address],
        ["Mobile", d.mobile], ["Email", d.email], ["Submitted", nowIST()]],
      replyTo: d.email
    })
  }
};

export async function POST(request) {
  let raw;
  try { raw = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const form = FORMS[raw?.form];
  if (!form) return json({ error: "Unknown form." }, 400);
  if (clip(raw.company)) return json({ ok: true }); // hidden field only bots fill in
  if (!mailReady()) return json({ error: "Email is not set up yet." }, 503);

  const d = {
    name: clip(raw.name, 120), email: clip(raw.email, 120), whatsapp: raw.whatsapp ? mobile(raw.whatsapp) : "",
    mobile: mobile(raw.mobile), area: clip(raw.area, 80), help: list(raw.help), when: clip(raw.when, 60), message: lines(raw.message, "\n", 1000),
    utr: clip(raw.utr, 40), amount: Math.round(Number(String(raw.amount ?? "").replace(/[^\d.]/g, ""))) || 0,
    pan: clip(raw.pan, 10).toUpperCase(), address: lines(raw.address, ", ", 300)
  };
  const err = form.check(d);
  if (err) return json({ error: err }, 400);
  const sent = await sendMail(form.mail(d));
  return sent.ok ? json({ ok: true }) : json({ error: "Could not send right now." }, 502);
}
