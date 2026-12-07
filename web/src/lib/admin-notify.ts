import nodemailer from "nodemailer";
import { sendAdminPush, type PushPayload } from "@/lib/admin-push";

/**
 * One entry point to alert the admin about something that needs attention:
 * browser push on every registered admin device, plus an optional e-mail.
 * Never throws — an alert must not break the customer's order.
 */

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT ?? "587"),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const SITE = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://starnomina.com";

type Notice = PushPayload & {
  /** Also e-mail the admin (rows of label/value shown in the mail) */
  email?: { subject: string; rows: [string, string][] };
};

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
}

function adminMail(n: Notice) {
  const rows = (n.email?.rows ?? [])
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#9a937f;font-size:13px;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#f4efe2;font-size:14px">${esc(v)}</td></tr>`)
    .join("");
  const link = n.url ? `${SITE}${n.url}` : `${SITE}/admin`;
  return `<!DOCTYPE html><html><body style="margin:0;background:#07070d;font-family:Segoe UI,Roboto,Arial,sans-serif">
<table role="presentation" width="100%" style="background:#07070d;padding:28px 0"><tr><td align="center">
<table role="presentation" width="520" style="max-width:520px;width:100%;background:#0f0f18;border:1px solid #2a2618;border-radius:14px">
<tr><td style="padding:22px 26px 8px"><div style="font-size:11px;letter-spacing:3px;color:#c9a84c;font-weight:700">STARNOMINA · ADMIN</div>
<div style="font-size:20px;color:#fff;font-weight:700;margin-top:8px">${esc(n.title)}</div>
<div style="font-size:14px;color:#bdb6a3;margin-top:4px">${esc(n.body)}</div></td></tr>
<tr><td style="padding:10px 26px"><table role="presentation">${rows}</table></td></tr>
<tr><td style="padding:8px 26px 26px"><a href="${link}" style="display:inline-block;background:#c9a84c;color:#0b0b12;text-decoration:none;font-weight:700;font-size:14px;padding:11px 20px;border-radius:9px">Ouvrir dans l'admin</a></td></tr>
</table></td></tr></table></body></html>`;
}

export async function notifyAdmin(n: Notice): Promise<void> {
  const tasks: Promise<unknown>[] = [
    sendAdminPush({ title: n.title, body: n.body, url: n.url, tag: n.tag }),
  ];
  if (n.email && process.env.SMTP_USER) {
    tasks.push(transporter.sendMail({
      from: `"StarNomina Admin" <${process.env.SMTP_USER}>`,
      to: process.env.ADMIN_EMAIL || "starregistration@gmail.com",
      subject: n.email.subject,
      html: adminMail(n),
    }));
  }
  const results = await Promise.allSettled(tasks);
  for (const r of results) if (r.status === "rejected") console.error("[admin-notify]", r.reason);
}
