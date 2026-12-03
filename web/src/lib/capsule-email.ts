import nodemailer from "nodemailer";
import type { Capsule } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT ?? "587"),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const BASE_URL = process.env.NEXTAUTH_URL ?? "https://starnomina.com";

function capsuleOpenUrl(slug: string) {
  return `${BASE_URL}/capsule/open/${slug}`;
}

/* ════════════════════════════════════════════════════════
 *  LOCK CONFIRMATION — sent to sender right after lock
 * ════════════════════════════════════════════════════════ */
export async function sendCapsuleLockConfirmationEmail(capsule: Capsule) {
  const openDate = new Date(capsule.opensAt).toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", year: "numeric",
  });

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#06060f;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" style="background:#06060f;padding:32px 0;">
    <tr><td align="center">
      <table role="presentation" width="580" style="max-width:580px;width:100%;">

        <tr><td style="background:linear-gradient(135deg,#0d0d2b,#111133 50%,#0d0d2b);border-radius:16px 16px 0 0;padding:48px 32px 32px;text-align:center;">
          <div style="font-size:11px;letter-spacing:12px;color:rgba(245,200,66,0.5);margin-bottom:16px;">✦ ✦ ✦</div>
          <div style="font-size:30px;font-weight:700;background:linear-gradient(135deg,#fcd34d,#f59e0b);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:3px;">STARNOMINA</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4);letter-spacing:6px;margin-top:4px;margin-bottom:28px;">CAPSULE TEMPORELLE</div>
          <img src="https://starnomina.com/capsule-locked.png" alt="Capsule scellée" width="160" style="display:block;margin:0 auto 24px;" onerror="this.style.display='none'" />
          <div style="font-size:22px;font-weight:700;color:#fff;margin-bottom:8px;">🔒 Votre capsule est scellée</div>
          <div style="font-size:15px;color:rgba(255,255,255,0.65);line-height:1.7;">
            Vos souvenirs sont maintenant préservés dans le temps.<br>
            <strong style="color:#fcd34d;">${capsule.recipientName}</strong> recevra cette capsule<br>
            le <strong style="color:#fcd34d;">${openDate}</strong>.
          </div>
        </td></tr>

        <tr><td style="background:#0d0d24;padding:32px;border-left:1px solid rgba(255,255,255,0.06);border-right:1px solid rgba(255,255,255,0.06);">
          <table width="100%" style="background:rgba(201,168,76,0.08);border:1px solid rgba(201,168,76,0.2);border-radius:12px;padding:0;">
            <tr><td style="padding:20px 24px;">
              <div style="font-size:11px;color:rgba(245,200,66,0.7);letter-spacing:3px;margin-bottom:12px;">DÉTAILS DE LA CAPSULE</div>
              <div style="color:#fff;font-size:15px;margin-bottom:8px;"><span style="color:rgba(255,255,255,0.5);">Titre</span> &nbsp;·&nbsp; ${capsule.title}</div>
              <div style="color:#fff;font-size:15px;margin-bottom:8px;"><span style="color:rgba(255,255,255,0.5);">Pour</span> &nbsp;·&nbsp; ${capsule.recipientName}</div>
              <div style="color:#fff;font-size:15px;"><span style="color:rgba(255,255,255,0.5);">S'ouvre le</span> &nbsp;·&nbsp; <strong style="color:#fcd34d;">${openDate}</strong></div>
            </td></tr>
          </table>
        </td></tr>

        <tr><td style="background:#0d0d24;padding:8px 32px 40px;text-align:center;border-left:1px solid rgba(255,255,255,0.06);border-right:1px solid rgba(255,255,255,0.06);">
          <div style="font-size:13px;color:rgba(255,255,255,0.4);line-height:1.8;max-width:400px;margin:0 auto;">
            ✦ Vos souvenirs sont chiffrés et protégés.<br>
            Personne ne peut les ouvrir avant la date prévue.
          </div>
        </td></tr>

        <tr><td style="background:rgba(255,255,255,0.03);border-radius:0 0 16px 16px;padding:20px 32px;text-align:center;border:1px solid rgba(255,255,255,0.06);">
          <div style="font-size:11px;color:rgba(255,255,255,0.25);">© ${new Date().getFullYear()} StarNomina · starnomina.com</div>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"StarNomina ✦" <${process.env.SMTP_USER}>`,
    to: capsule.recipientEmail,
    subject: `🔒 Capsule scellée — s'ouvre le ${openDate}`,
    html,
  });
}

/* ════════════════════════════════════════════════════════
 *  UNLOCK EMAIL — sent to recipient ON opening day
 * ════════════════════════════════════════════════════════ */
export async function sendCapsuleUnlockEmail(capsule: Capsule) {
  const openDate = new Date(capsule.opensAt).toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", year: "numeric",
  });
  const url = capsuleOpenUrl(capsule.slug);

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#06060f;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" style="background:#06060f;padding:32px 0;">
    <tr><td align="center">
      <table role="presentation" width="580" style="max-width:580px;width:100%;">

        <tr><td style="background:linear-gradient(135deg,#0d0d2b,#1a0a3b 50%,#0d0d2b);border-radius:16px 16px 0 0;padding:48px 32px 32px;text-align:center;">
          <div style="font-size:11px;letter-spacing:12px;color:rgba(245,200,66,0.5);margin-bottom:16px;">✦ ✦ ✦</div>
          <div style="font-size:30px;font-weight:700;background:linear-gradient(135deg,#fcd34d,#f59e0b);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:3px;">STARNOMINA</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4);letter-spacing:6px;margin-top:4px;margin-bottom:28px;">CAPSULE TEMPORELLE</div>
          <img src="https://starnomina.com/capsule-open.png" alt="Capsule ouverte" width="160" style="display:block;margin:0 auto 24px;" onerror="this.style.display='none'" />
          <div style="font-size:26px;font-weight:700;color:#fff;margin-bottom:8px;">✨ Le moment est arrivé</div>
          <div style="font-size:16px;color:rgba(255,255,255,0.75);line-height:1.7;">
            Cher(e) <strong style="color:#fcd34d;">${capsule.recipientName}</strong>,<br>
            <strong style="color:#fcd34d;">${capsule.senderName}</strong> vous a préparé quelque chose de spécial.<br>
            Votre capsule temporelle est maintenant ouverte.
          </div>
        </td></tr>

        ${capsule.dedication ? `
        <tr><td style="background:#0d0d24;padding:28px 32px;border-left:1px solid rgba(255,255,255,0.06);border-right:1px solid rgba(255,255,255,0.06);">
          <div style="border-left:3px solid #c9a84c;padding-left:16px;color:rgba(255,255,255,0.75);font-style:italic;font-size:15px;line-height:1.8;">
            "${capsule.dedication}"
          </div>
        </td></tr>` : ""}

        <tr><td style="background:#0d0d24;padding:32px;text-align:center;border-left:1px solid rgba(255,255,255,0.06);border-right:1px solid rgba(255,255,255,0.06);">
          <a href="${url}" style="display:inline-block;background:linear-gradient(135deg,#c9a84c,#f59e0b);color:#000;font-size:16px;font-weight:700;padding:16px 40px;border-radius:50px;text-decoration:none;letter-spacing:1px;">
            ✨ Ouvrir Ma Capsule
          </a>
          <div style="margin-top:12px;font-size:11px;color:rgba(255,255,255,0.3);">
            Ou copiez ce lien : <a href="${url}" style="color:#c9a84c;">${url}</a>
          </div>
        </td></tr>

        <tr><td style="background:rgba(255,255,255,0.03);border-radius:0 0 16px 16px;padding:20px 32px;text-align:center;border:1px solid rgba(255,255,255,0.06);">
          <div style="font-size:11px;color:rgba(255,255,255,0.25);">© ${new Date().getFullYear()} StarNomina · starnomina.com</div>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"StarNomina ✦" <${process.env.SMTP_USER}>`,
    to: capsule.recipientEmail,
    subject: `✨ ${capsule.senderName} vous a préparé une surprise — ouvrez votre capsule !`,
    html,
  });
}

/* ════════════════════════════════════════════════════════
 *  REMINDER — 24h before
 * ════════════════════════════════════════════════════════ */
export async function sendCapsuleReminderEmail(capsule: Capsule) {
  const openDate = new Date(capsule.opensAt).toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", year: "numeric",
  });
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#06060f;font-family:'Segoe UI',Arial,sans-serif;">
  <table role="presentation" width="100%" style="background:#06060f;padding:32px 0;">
    <tr><td align="center">
      <table role="presentation" width="580" style="max-width:580px;width:100%;background:#0d0d24;border-radius:16px;border:1px solid rgba(255,255,255,0.08);">
        <tr><td style="padding:40px 32px;text-align:center;">
          <div style="font-size:30px;font-weight:700;background:linear-gradient(135deg,#fcd34d,#f59e0b);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:3px;margin-bottom:24px;">STARNOMINA</div>
          <div style="font-size:48px;margin-bottom:16px;">⏳</div>
          <div style="font-size:20px;font-weight:700;color:#fff;margin-bottom:8px;">Demain, votre capsule s'ouvre</div>
          <div style="font-size:15px;color:rgba(255,255,255,0.6);line-height:1.7;margin-bottom:24px;">
            Cher(e) <strong style="color:#fcd34d;">${capsule.recipientName}</strong>,<br>
            votre capsule temporelle de <strong style="color:#fcd34d;">${capsule.senderName}</strong><br>
            sera disponible le <strong style="color:#fcd34d;">${openDate}</strong>.
          </div>
          <div style="font-size:13px;color:rgba(255,255,255,0.35);">Préparez-vous pour un moment inoubliable ✦</div>
        </td></tr>
        <tr><td style="padding:16px 32px 24px;text-align:center;border-top:1px solid rgba(255,255,255,0.06);">
          <div style="font-size:11px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} StarNomina · starnomina.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"StarNomina ✦" <${process.env.SMTP_USER}>`,
    to: capsule.recipientEmail,
    subject: `⏳ Demain, votre capsule s'ouvre — de ${capsule.senderName}`,
    html,
  });
}

/* ════════════════════════════════════════════════════════
 *  SCHEDULE notifications after locking
 * ════════════════════════════════════════════════════════ */
export async function scheduleCapsuleNotifications(capsule: Capsule) {
  const opensAt = new Date(capsule.opensAt);
  const now = new Date();

  const schedule = [
    { type: "reminder_24h", at: new Date(opensAt.getTime() - 24 * 60 * 60 * 1000) },
    { type: "opening",      at: opensAt },
  ];

  for (const s of schedule) {
    if (s.at > now) {
      await prisma.capsuleNotification.create({
        data: {
          capsuleId: capsule.id,
          recipientEmail: capsule.recipientEmail,
          recipientName: capsule.recipientName,
          type: s.type,
          scheduledAt: s.at,
        },
      });
    } else if (s.type === "opening") {
      // Already past due — send immediately
      await sendCapsuleUnlockEmail(capsule).catch(console.error);
    }
  }

  // Also send lock confirmation to sender (same email in current model)
  await sendCapsuleLockConfirmationEmail(capsule).catch(console.error);
}
