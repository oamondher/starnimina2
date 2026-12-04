const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();

async function test() {
  const reg = await p.registration.findFirst({ include: { star: true } });
  if (!reg) { console.log("No registrations found"); return; }
  console.log("Found:", reg.registrationCode, "star:", reg.starName);
  
  const PDFDocument = require("pdfkit");
  const QRCode = require("qrcode");
  
  try {
    const doc = new PDFDocument({
      size: [595, 842],
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      info: { Title: "Test" },
    });
    const chunks = [];
    doc.on("data", c => chunks.push(c));
    
    const result = new Promise((resolve, reject) => {
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);
    });
    
    // Background
    doc.rect(0, 0, 595, 842);
    const g = doc.linearGradient(0, 0, 0, 842);
    g.stop(0, "#0a0a2e");
    g.stop(0.4, "#050518");
    g.stop(1, "#020210");
    doc.fill(g);
    
    // Border with opacity
    doc.rect(20, 20, 555, 802).lineWidth(0.5).strokeColor("#f5c842", 0.3).stroke();
    
    // Stars with opacity
    for (let i = 0; i < 80; i++) {
      const sx = 40 + Math.random() * 515;
      const sy = 40 + Math.random() * 762;
      doc.circle(sx, sy, 0.5).fillColor("#ffffff", 0.2).fill();
    }
    
    // Text
    doc.fontSize(26).fillColor("#f5c842").font("Helvetica-Bold")
      .text("CERTIFICATE", 0, 72, { align: "center", width: 595 });
    doc.fontSize(32).fillColor("#ffffff").font("Helvetica-Bold")
      .text(reg.starName, 40, 145, { align: "center", width: 515 });
    
    // Fields with fillColor opacity
    doc.fontSize(6.5).fillColor("#f5c842", 0.6).font("Helvetica").text("REGISTRATION CODE", 80, 230);
    doc.fontSize(12).fillColor("#ffffff").font("Helvetica-Bold").text(reg.registrationCode, 80, 244);
    doc.fontSize(6.5).fillColor("#f5c842", 0.6).font("Helvetica").text("RIGHT ASCENSION", 80, 276);
    doc.fontSize(12).fillColor("#ffffff").font("Helvetica-Bold").text(reg.star.ra.toFixed(4) + " h", 80, 290);
    
    // QR Code
    const qrDataUrl = await QRCode.toDataURL("https://starnomina.com/lookup", {
      width: 100, margin: 1,
      color: { dark: "#f5c842", light: "#00000000" },
      errorCorrectionLevel: "M",
    });
    const qrBase64 = qrDataUrl.replace(/^data:image\/png;base64,/, "");
    const qrBuffer = Buffer.from(qrBase64, "base64");
    doc.image(qrBuffer, 257, 500, { width: 80, height: 80 });
    
    doc.end();
    
    const buf = await result;
    console.log("PDF generated OK! Size:", buf.length, "bytes");
  } catch (e) {
    console.error("FAILED:", e.message);
    console.error(e.stack);
  }
}

test().finally(() => p.$disconnect());
