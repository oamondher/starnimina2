import nodemailer from "nodemailer";
import type { Registration, Star } from "@prisma/client";

const PKG_LABELS_FR: Record<string, string> = {
  standard: "Étoile Unique",
  constellation: "Étoile Constellation",
  binary: "Étoile Binaire",
};

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT ?? "587"),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

type RegistrationWithStar = Registration & { star: Star };

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   0. OTP Verification Email
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
export async function sendOTPEmail(email: string, otp: string, name: string) {
  const year = new Date().getFullYear();
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#06060f;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" style="background:#06060f;padding:32px 0;">
<tr><td align="center">
<table role="presentation" width="480" style="max-width:480px;width:100%;border-collapse:collapse;">
  <!-- Header -->
  <tr><td style="background:linear-gradient(135deg,#0d0d2b,#111133);border-radius:16px 16px 0 0;padding:36px 32px 20px;text-align:center;">
    <div style="font-size:10px;letter-spacing:10px;color:rgba(245,200,66,0.4);margin-bottom:12px;">✦ ✦ ✦</div>
    <div style="font-size:28px;font-weight:700;background:linear-gradient(135deg,#fcd34d,#f59e0b);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:2px;">STARNOMINA</div>
    <div style="width:50px;height:2px;background:linear-gradient(90deg,transparent,#f5c842,transparent);margin:16px auto;"></div>
    <div style="color:rgba(255,255,255,0.6);font-size:13px;letter-spacing:1px;">Vérification de votre compte</div>
  </td></tr>
  <!-- Body -->
  <tr><td style="background:#0a0a1a;padding:36px 32px;border-left:1px solid rgba(255,255,255,0.04);border-right:1px solid rgba(255,255,255,0.04);">
    <p style="color:#fff;font-size:16px;margin:0 0 8px;">Bonjour ${name},</p>
    <p style="color:rgba(255,255,255,0.6);font-size:14px;margin:0 0 28px;line-height:1.6;">
      Voici votre code de vérification pour finaliser la création de votre compte StarNomina.
    </p>
    <!-- OTP Code -->
    <div style="text-align:center;margin:0 0 28px;">
      <div style="display:inline-block;background:linear-gradient(135deg,rgba(201,168,76,0.15),rgba(245,158,11,0.08));border:1px solid rgba(201,168,76,0.3);border-radius:12px;padding:20px 40px;">
        <div style="font-size:36px;font-weight:700;letter-spacing:12px;color:#fcd34d;font-family:'Courier New',monospace;">${otp}</div>
      </div>
    </div>
    <p style="color:rgba(255,255,255,0.4);font-size:12px;text-align:center;margin:0 0 20px;">
      Ce code expire dans <strong style="color:rgba(255,255,255,0.7);">10 minutes</strong>
    </p>
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:12px 16px;">
      <p style="color:rgba(255,255,255,0.4);font-size:11px;margin:0;line-height:1.5;">
        🔒 Si vous n'avez pas demandé ce code, ignorez cet email. Ne partagez jamais votre code avec un tiers.
      </p>
    </div>
  </td></tr>
  <!-- Footer -->
  <tr><td style="background:#080816;border-radius:0 0 16px 16px;padding:20px 32px;text-align:center;border-left:1px solid rgba(255,255,255,0.04);border-right:1px solid rgba(255,255,255,0.04);border-bottom:1px solid rgba(255,255,255,0.04);">
    <p style="color:rgba(255,255,255,0.2);font-size:10px;margin:0;">© ${year} StarNomina — starnomina.com</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  await transporter.sendMail({
    from: `"StarNomina" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `${otp} — Code de vérification StarNomina`,
    html,
  });
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   1. Immediate — Order Confirmation (no code, no cert)
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
export async function sendOrderConfirmationEmail(reg: RegistrationWithStar) {
  const isCOD = reg.deliveryType === "giftbox";
  const year = new Date().getFullYear();
  const orderDate = new Date(reg.createdAt).toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", year: "numeric"
  });
  const pkgLabel = PKG_LABELS_FR[reg.packageType] ?? reg.packageType;

  const html = `
<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Commande Confirmée — StarNomina</title>
</head>
<body style="margin:0;padding:0;background-color:#06060f;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <!-- Outer wrapper -->
  <table role="presentation" width="100%" style="background-color:#06060f;padding:32px 0;">
    <tr><td align="center">
      <table role="presentation" width="600" style="max-width:600px;width:100%;border-collapse:collapse;">

        <!-- ★ HEADER ──────────────────────────────── -->
        <tr>
          <td style="background:linear-gradient(135deg,#0d0d2b 0%,#111133 50%,#0d0d2b 100%);border-radius:16px 16px 0 0;padding:40px 32px 24px;text-align:center;">
            <!-- Stars decoration -->
            <div style="font-size:11px;letter-spacing:12px;color:rgba(245,200,66,0.5);margin-bottom:16px;">✦ ✦ ✦ ✦ ✦</div>
            <!-- Logo -->
            <div style="font-size:32px;font-weight:700;background:linear-gradient(135deg,#fcd34d,#f59e0b);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:3px;">StarNomina</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.4);letter-spacing:6px;margin-top:4px;">STARNOMINA.COM</div>
            <!-- Divider -->
            <div style="width:60px;height:2px;background:linear-gradient(90deg,transparent,#f5c842,transparent);margin:24px auto;"></div>
            <!-- Title -->
            <div style="font-size:24px;font-weight:700;color:#ffffff;margin-bottom:8px;">Commande Confirmée ✨</div>
            <div style="font-size:15px;color:rgba(255,255,255,0.65);line-height:1.6;">
              Merci <strong style="color:#fcd34d;">${reg.buyerName}</strong> !<br>
              Votre commande a été bien reçue et est en cours de traitement.
            </div>
          </td>
        </tr>

        <!-- ★ ORDER STATUS BAR ────────────────────── -->
        <tr>
          <td style="background:#0f0f2a;padding:20px 32px;">
            <table role="presentation" width="100%" style="border-collapse:collapse;">
              <tr>
                <td width="33%" style="text-align:center;padding:8px 0;">
                  <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#22c55e,#16a34a);margin:0 auto 6px;line-height:32px;font-size:16px;">✓</div>
                  <div style="font-size:11px;color:#22c55e;font-weight:600;letter-spacing:0.5px;">REÇUE</div>
                </td>
                <td width="33%" style="text-align:center;padding:8px 0;">
                  <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#f59e0b,#d97706);margin:0 auto 6px;line-height:32px;font-size:14px;">â³</div>
                  <div style="font-size:11px;color:#f59e0b;font-weight:600;letter-spacing:0.5px;">EN COURS</div>
                </td>
                <td width="33%" style="text-align:center;padding:8px 0;">
                  <div style="width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,0.08);margin:0 auto 6px;line-height:32px;font-size:14px;color:rgba(255,255,255,0.3);">📦</div>
                  <div style="font-size:11px;color:rgba(255,255,255,0.3);font-weight:600;letter-spacing:0.5px;">${isCOD ? "LIVRAISON" : "ENVOI"}</div>
                </td>
              </tr>
              <!-- Progress bar -->
              <tr>
                <td colspan="3" style="padding:8px 0 0;">
                  <div style="height:3px;background:rgba(255,255,255,0.06);border-radius:3px;overflow:hidden;">
                    <div style="width:50%;height:100%;background:linear-gradient(90deg,#22c55e,#f59e0b);border-radius:3px;"></div>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- ★ STAR DETAILS CARD ───────────────────── -->
        <tr>
          <td style="background:#0a0a20;padding:0 32px;">
            <table role="presentation" width="100%" style="border:1px solid rgba(245,200,66,0.2);border-radius:12px;overflow:hidden;border-collapse:collapse;margin:16px 0;">
              <!-- Card header -->
              <tr>
                <td colspan="2" style="background:linear-gradient(135deg,rgba(245,200,66,0.12),rgba(245,200,66,0.04));padding:20px 24px;border-bottom:1px solid rgba(245,200,66,0.15);">
                  <div style="font-size:13px;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:2px;margin-bottom:6px;">Votre Étoile</div>
                  <div style="font-size:26px;font-weight:700;color:#fcd34d;">✨ ${reg.starName}</div>
                </td>
              </tr>
              <!-- Details rows -->
              ${reg.dedicatedTo ? `
              <tr>
                <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.06);width:140px;">
                  <div style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px;">💝 Dédiée à</div>
                </td>
                <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <div style="font-size:15px;color:#ffffff;font-weight:600;">${reg.dedicatedTo}</div>
                </td>
              </tr>` : ""}
              <tr>
                <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.06);width:140px;">
                  <div style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px;">📦 Package</div>
                </td>
                <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <div style="font-size:15px;color:#ffffff;font-weight:600;">${pkgLabel}</div>
                </td>
              </tr>
              <tr>
                <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.06);width:140px;">
                  <div style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px;">🚚 Livraison</div>
                </td>
                <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <div style="font-size:15px;color:#ffffff;font-weight:600;">${isCOD ? "Gift Box (Paiement à la livraison)" : "Certificat Digital"}</div>
                </td>
              </tr>
              <tr>
                <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.06);width:140px;">
                  <div style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px;">📅 Date</div>
                </td>
                <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <div style="font-size:15px;color:#ffffff;font-weight:600;">${orderDate}</div>
                </td>
              </tr>
              <!-- Price row -->
              <tr>
                <td style="padding:16px 24px;width:140px;">
                  <div style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px;">💰 Total</div>
                </td>
                <td style="padding:16px 24px;">
                  <div style="font-size:22px;color:#fcd34d;font-weight:700;">${reg.price} ${reg.currency}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- ★ NEXT STEPS ──────────────────────────── -->
        <tr>
          <td style="background:#0a0a20;padding:8px 32px 24px;">
            <table role="presentation" width="100%" style="background:linear-gradient(135deg,rgba(34,197,94,0.08),rgba(34,197,94,0.03));border:1px solid rgba(34,197,94,0.2);border-radius:12px;border-collapse:collapse;">
              <tr>
                <td style="padding:24px;">
                  <div style="font-size:15px;font-weight:700;color:#22c55e;margin-bottom:12px;">📋 Prochaines étapes</div>
                  <div style="font-size:14px;color:rgba(255,255,255,0.7);line-height:1.8;">
                    ${isCOD
                      ? `✅ Votre commande est confirmée<br>
                         📞 Notre équipe vous contactera bientôt pour organiser la livraison<br>
                         💵 Le paiement sera effectué à la réception<br>
                         📜 Votre certificat et carte des étoiles seront inclus dans votre Gift Box`
                      : `✅ Votre paiement a été confirmé<br>
                         📜 Votre <strong>certificat personnalisé</strong> et <strong>carte des étoiles</strong> seront envoyés à cet email dans les prochaines minutes<br>
                         🔭 Retrouvez votre étoile dans notre ciel 3D sur starnomina.com/sky-view`}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- ★ SKY VIEW BUTTON ─────────────────────── -->
        <tr>
          <td style="background:#0a0a20;padding:8px 32px 32px;text-align:center;">
            <a href="https://starnomina.com/sky-view" style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#d97706);color:#000;text-decoration:none;padding:14px 40px;border-radius:50px;font-size:14px;font-weight:700;letter-spacing:0.5px;">🔭 Explorez le Ciel Étoilé</a>
          </td>
        </tr>

        <!-- ★ CONTACT ─────────────────────────────── -->
        <tr>
          <td style="background:#0a0a20;padding:0 32px 24px;text-align:center;">
            <div style="border-top:1px solid rgba(255,255,255,0.06);padding-top:24px;">
              <div style="font-size:13px;color:rgba(255,255,255,0.5);line-height:1.8;">
                Une question ? Contactez-nous sur<br>
                <a href="https://www.instagram.com/starnomina.tn/" style="color:#f59e0b;text-decoration:none;font-weight:600;">📸 Instagram @starnomina.tn</a>
                &nbsp;·&nbsp;
                <a href="mailto:contact@starnomina.com" style="color:#f59e0b;text-decoration:none;font-weight:600;">✉️ contact@starnomina.com</a>
              </div>
            </div>
          </td>
        </tr>

        <!-- ★ FOOTER ──────────────────────────────── -->
        <tr>
          <td style="background:linear-gradient(135deg,#0d0d2b,#111133);border-radius:0 0 16px 16px;padding:24px 32px;text-align:center;">
            <div style="font-size:11px;letter-spacing:8px;color:rgba(245,200,66,0.4);margin-bottom:8px;">✦ ✦ ✦</div>
            <div style="font-size:11px;color:rgba(255,255,255,0.3);line-height:1.6;">
              © ${year} StarNomina · starnomina.com<br>
              Votre étoile est enregistrée pour toujours dans le registre StarNomina.
            </div>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"StarNomina" <${process.env.SMTP_USER}>`,
    to: reg.buyerEmail,
    subject: `⭐ Commande Confirmée — "${reg.starName}" | StarNomina`,
    html,
  });
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   2. Delayed — Certificate & Star Map with PDF attachments
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
export async function sendCertificateEmail(
  reg: RegistrationWithStar,
  certificatePdf?: Buffer,
  starMapPdf?: Buffer,
  binaryCardPdf?: Buffer,
) {
  const certificateUrl = `${process.env.NEXT_PUBLIC_APP_URL}/certificate/${reg.registrationCode}`;
  const lookupUrl = `${process.env.NEXT_PUBLIC_APP_URL}/lookup?code=${reg.registrationCode}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Georgia, serif; background: #0a0a1a; color: #e8e4d0; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
    .header { text-align: center; margin-bottom: 32px; }
    .logo { font-size: 28px; color: #f5c842; letter-spacing: 4px; }
    .star-icon { font-size: 48px; display: block; margin: 16px 0; }
    h1 { color: #f5c842; font-size: 24px; margin: 0 0 8px; }
    .subtitle { color: #aaa; font-size: 14px; }
    .card { background: rgba(255,255,255,0.05); border: 1px solid rgba(245,200,66,0.3); border-radius: 12px; padding: 32px; margin: 24px 0; }
    .field { margin-bottom: 16px; }
    .label { color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
    .value { color: #fff; font-size: 18px; font-weight: bold; margin-top: 4px; }
    .code { font-size: 22px; color: #f5c842; letter-spacing: 3px; font-family: monospace; }
    .btn { display: inline-block; background: linear-gradient(135deg, #f5c842, #e8a020); color: #000; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; margin: 8px; }
    .footer { text-align: center; color: #555; font-size: 12px; margin-top: 40px; }
    .divider { border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 24px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">★ STARNOMINA</div>
      <span class="star-icon">📜</span>
      <h1>Your Certificate & Star Map</h1>
      <p class="subtitle">${reg.buyerName}, your documents are attached to this email.</p>
    </div>
    <div class="card">
      <div class="field">
        <div class="label">Star Name</div>
        <div class="value">✨ ${reg.starName}</div>
      </div>
      ${reg.dedicatedTo ? `<div class="field"><div class="label">Dedicated To</div><div class="value">${reg.dedicatedTo}</div></div>` : ""}
      <div class="field">
        <div class="label">Your Registration Code</div>
        <div class="code">${reg.registrationCode}</div>
      </div>
      <div class="field">
        <div class="label">Star Coordinates (J2000)</div>
        <div class="value">RA: ${reg.star.ra.toFixed(4)}h  |  Dec: ${reg.star.dec.toFixed(4)}°</div>
      </div>
      <div class="field">
        <div class="label">Constellation</div>
        <div class="value">${reg.star.constellation ?? "—"}</div>
      </div>
      <div class="field">
        <div class="label">Visual Magnitude</div>
        <div class="value">${reg.star.mag.toFixed(2)} (${reg.star.mag < 3 ? "Bright" : "Naked Eye Visible"})</div>
      </div>
    </div>
    <hr class="divider">
    <p style="text-align:center; color: #aaa; font-size:14px; line-height: 1.7;">
      📎 Your <strong>Certificate</strong> and <strong>Star Map</strong> PDFs are attached to this email.<br>
      You can also view them online using the links below.
    </p>
    <div style="text-align:center; margin: 24px 0;">
      <a href="${certificateUrl}" class="btn">📜 View Certificate Online</a>
      <a href="${lookupUrl}" class="btn" style="background: rgba(255,255,255,0.1); color: #fff;">🔭 Star Registry</a>
    </div>
    <p style="text-align:center; color: #aaa; font-size:13px;">
      Find your star in our 3D sky at <strong>starnomina.com/sky-view</strong>.
    </p>
    <div class="footer">
      <p>© ${new Date().getFullYear()} StarNomina. All rights reserved.</p>
      <p>Your star is registered forever in the StarNomina registry.</p>
    </div>
  </div>
</body>
</html>`;

  // Build attachment list
  const attachments: { filename: string; content: Buffer; contentType: string }[] = [];
  if (certificatePdf) {
    attachments.push({ filename: `StarNomina-Certificate-${reg.registrationCode}.pdf`, content: certificatePdf, contentType: "application/pdf" });
  }
  if (starMapPdf) {
    attachments.push({ filename: `StarNomina-StarMap-${reg.registrationCode}.pdf`, content: starMapPdf, contentType: "application/pdf" });
  }
  if (binaryCardPdf) {
    attachments.push({ filename: `StarNomina-KeepsakeCard-${reg.registrationCode}.pdf`, content: binaryCardPdf, contentType: "application/pdf" });
  }

  await transporter.sendMail({
    from: `"StarNomina" <${process.env.SMTP_USER}>`,
    to: reg.buyerEmail,
    subject: `📜 Votre Certificat & Star Map — "${reg.starName}" | StarNomina`,
    html,
    attachments,
  });
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   3. Admin Notification — New Order Alert
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
export async function sendAdminNewOrderEmail(reg: RegistrationWithStar) {
  const adminEmail = process.env.ADMIN_EMAIL || "starregistration@gmail.com";

  const orderDate = new Date(reg.createdAt).toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
  const isCOD = reg.deliveryType === "giftbox";
  const pkgLabel = PKG_LABELS_FR[reg.packageType] ?? reg.packageType;
  const adminUrl = `${process.env.NEXT_PUBLIC_APP_URL}/admin`;

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#06060f;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" style="background:#06060f;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="560" style="max-width:560px;width:100%;border-collapse:collapse;">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#0d0d2b,#111133);border-radius:12px 12px 0 0;padding:28px 24px;text-align:center;">
            <div style="font-size:24px;font-weight:700;background:linear-gradient(135deg,#fcd34d,#f59e0b);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:2px;">StarNomina</div>
            <div style="width:40px;height:2px;background:linear-gradient(90deg,transparent,#f5c842,transparent);margin:16px auto;"></div>
            <div style="font-size:20px;font-weight:700;color:#fff;">🔔 Nouvelle Commande !</div>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="background:#0f0f2a;padding:24px;">
            <table role="presentation" width="100%" style="border-collapse:collapse;">
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Client</span><br>
                  <strong style="color:#fff;font-size:15px;">${reg.buyerName}</strong>
                </td>
              </tr>
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Email</span><br>
                  <span style="color:#fcd34d;font-size:15px;">${reg.buyerEmail}</span>
                </td>
              </tr>
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Téléphone</span><br>
                  <span style="color:#fff;font-size:15px;">${reg.buyerPhone || "—"}</span>
                </td>
              </tr>
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Étoile</span><br>
                  <strong style="color:#fcd34d;font-size:15px;">⭐ ${reg.starName}</strong>
                  <span style="color:rgba(255,255,255,0.4);font-size:13px;margin-left:8px;">(${reg.star.constellation})</span>
                </td>
              </tr>
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Package</span><br>
                  <span style="color:#fff;font-size:15px;">${pkgLabel}</span>
                </td>
              </tr>
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Type de livraison</span><br>
                  <span style="color:#fff;font-size:15px;">${isCOD ? "📦 Gift Box (COD)" : "📧 Digital"}</span>
                </td>
              </tr>
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Prix</span><br>
                  <strong style="color:#22c55e;font-size:17px;">${reg.price} ${reg.currency}</strong>
                </td>
              </tr>
              ${isCOD && reg.shippingAddress ? `
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Adresse de livraison</span><br>
                  <span style="color:#fff;font-size:14px;">${reg.shippingName || ""}<br>${reg.shippingAddress}, ${reg.shippingCity} ${reg.shippingZip || ""}</span>
                </td>
              </tr>` : ""}
              ${reg.dedicatedTo ? `
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Dédicacé à</span><br>
                  <span style="color:#fff;font-size:15px;">${reg.dedicatedTo}</span>
                </td>
              </tr>` : ""}
              ${reg.personalMessage ? `
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Message personnel</span><br>
                  <span style="color:rgba(255,255,255,0.8);font-size:14px;font-style:italic;">"${reg.personalMessage}"</span>
                </td>
              </tr>` : ""}
              <tr>
                <td style="padding:10px 0;">
                  <span style="color:rgba(255,255,255,0.5);font-size:13px;">Date</span><br>
                  <span style="color:#fff;font-size:14px;">${orderDate}</span>
                </td>
              </tr>
            </table>
            <!-- CTA -->
            <div style="text-align:center;margin:24px 0 8px;">
              <a href="${adminUrl}" style="display:inline-block;padding:12px 32px;background:linear-gradient(135deg,#f59e0b,#d97706);color:#000;font-weight:700;font-size:14px;text-decoration:none;border-radius:8px;letter-spacing:0.5px;">Voir dans l'Admin â†’</a>
            </div>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#0a0a20;border-radius:0 0 12px 12px;padding:16px;text-align:center;">
            <span style="color:rgba(255,255,255,0.3);font-size:12px;">StarNomina Admin — starnomina.com</span>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"StarNomina" <${process.env.SMTP_USER}>`,
    to: adminEmail,
    subject: `🔔 Nouvelle commande — ${reg.starName} (${pkgLabel}) — ${reg.buyerName}`,
    html,
  });
}

