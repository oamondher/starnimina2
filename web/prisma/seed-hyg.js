/**
 * HYG v3 catalog seed — plain JS, runs with: node prisma/seed-hyg.js
 * Downloads the gzip-compressed HYG v3.8 CSV and decompresses on-the-fly.
 */
const { PrismaClient } = require("@prisma/client");
const https = require("https");
const http = require("http");
const zlib = require("zlib");
const fs = require("fs");
const path = require("path");
const { createInterface } = require("readline");
const { Readable, PassThrough } = require("stream");

const prisma = new PrismaClient();
const GZ_PATH = path.join(__dirname, "hyg_v3.csv.gz");
const CSV_PATH = path.join(__dirname, "hyg_v3.csv");

// HYG v3 gzipped files (newest first) — public domain
const GZ_URLS = [
  "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/v3/hyg_v38.csv.gz",
  "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/v3/hyg_v37.csv.gz",
  "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/v3/hyg_v36.csv.gz",
];

function downloadGz(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https") ? https : http;
    client.get(url, { headers: { "User-Agent": "StarNomina/1.0" } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadGz(res.headers.location).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const out = fs.createWriteStream(GZ_PATH);
      res.pipe(out);
      out.on("finish", () => { out.close(); resolve(); });
      out.on("error", reject);
    }).on("error", reject);
  });
}

async function downloadCSV() {
  // If we already have the uncompressed CSV, use it
  if (fs.existsSync(CSV_PATH) && fs.statSync(CSV_PATH).size > 500000) {
    console.log("✅ Using cached HYG CSV");
    return;
  }

  // Try to decompress existing gz
  if (fs.existsSync(GZ_PATH) && fs.statSync(GZ_PATH).size > 100000) {
    console.log("✅ Using cached .gz, decompressing...");
    await decompressGz();
    return;
  }

  for (const url of GZ_URLS) {
    try {
      console.log(`📥 Downloading ${url.split("/").pop()}...`);
      await downloadGz(url);
      const sz = fs.statSync(GZ_PATH).size;
      if (sz > 100000) {
        console.log(`✅ Downloaded (${(sz / 1024).toFixed(0)} KB gz)`);
        await decompressGz();
        return;
      }
      fs.unlinkSync(GZ_PATH);
    } catch (e) {
      console.log(`  ↳ Failed: ${e.message}`);
    }
  }
  throw new Error("Could not download HYG catalog");
}

function decompressGz() {
  return new Promise((resolve, reject) => {
    const input = fs.createReadStream(GZ_PATH);
    const output = fs.createWriteStream(CSV_PATH);
    const gunzip = zlib.createGunzip();
    input.pipe(gunzip).pipe(output);
    output.on("finish", () => { output.close(); resolve(); });
    output.on("error", reject);
    gunzip.on("error", reject);
  });
}

async function seed() {
  // Skip seeding if already done
  const existingCount = await prisma.star.count();
  if (existingCount > 0) {
    console.log(`✅ Database already has ${existingCount} stars. Skipping seed.`);
    return;
  }

  await downloadCSV();

  const rl = createInterface({ input: fs.createReadStream(CSV_PATH) });

  let headers = [];
  let count = 0;
  let skipped = 0;
  let batch = [];
  const BATCH = 500;
  const MAX_MAG = 6.5;

  console.log("🌟 Parsing & seeding…");

  for await (const line of rl) {
    if (!headers.length) {
      // strip BOM and quotes from headers
      headers = line.replace(/^\uFEFF/, "").split(",").map(h => h.trim().replace(/"/g, ""));
      continue;
    }

    const cols = line.split(",");
    const row = {};
    headers.forEach((h, i) => { row[h] = (cols[i] ?? "").trim().replace(/"/g, ""); });

    // Handle both HYG column name variants
    const magStr = row.mag ?? row.MAG ?? "";
    const mag = parseFloat(magStr);
    if (isNaN(mag) || mag > MAX_MAG) { skipped++; continue; }

    const ra = parseFloat(row.ra ?? row.RA ?? "");
    const dec = parseFloat(row.dec ?? row.DEC ?? "");
    if (isNaN(ra) || isNaN(dec)) { skipped++; continue; }

    const hip = parseInt(row.hip ?? row.HIP ?? "");
    const constellation = (row.con ?? row.CON ?? "").trim() || null;
    const dist = parseFloat(row.dist ?? row.DIST ?? "");
    const absmag = parseFloat(row.absmag ?? row.ABSMAG ?? "");
    const ci = parseFloat(row.ci ?? row.CI ?? "");
    const spect = (row.spect ?? row.SPECT ?? "").trim() || null;
    const proper = (row.proper ?? row.PROPER ?? "").trim() || null;
    const hd = parseInt(row.hd ?? row.HD ?? "");
    const hr = parseInt(row.hr ?? row.HR ?? "");
    const gl = (row.gl ?? row.GL ?? "").trim() || null;

    const isCircumpolar = dec > 42;
    const compPrimary = row.comp_primary ?? row.COMP_PRIMARY ?? "";
    const rowId = row.id ?? row.ID ?? "";
    const isBinary = compPrimary !== "" && compPrimary !== rowId;

    batch.push({
      hipId: isNaN(hip) ? null : hip,
      hdId: isNaN(hd) ? null : hd,
      hrId: isNaN(hr) ? null : hr,
      glId: gl,
      properName: proper,
      ra,
      dec,
      dist: isNaN(dist) ? null : dist,
      mag,
      absMag: isNaN(absmag) ? null : absmag,
      spect,
      colorIndex: isNaN(ci) ? null : ci,
      constellation,
      isAvailable: true,
      isCircumpolar,
      isBinary: Boolean(isBinary),
    });

    if (batch.length >= BATCH) {
      try { await prisma.star.createMany({ data: batch }); count += batch.length; }
      catch { /* batch may contain a hipId dupe — insert one by one */
        for (const s of batch) { try { await prisma.star.create({ data: s }); count++; } catch {} }
      }
      batch = [];
      process.stdout.write(`\r  ✦ ${count} stars inserted…`);
    }
  }

  if (batch.length) {
    try { await prisma.star.createMany({ data: batch }); count += batch.length; }
    catch { for (const s of batch) { try { await prisma.star.create({ data: s }); count++; } catch {} } }
  }

  console.log(`\n\n✅ Seeded ${count} stars! (${skipped} skipped — too faint or bad data)`);

  // Seed reviews if empty
  const reviewCount = await prisma.review.count();
  if (reviewCount === 0) {
    const reviews = [
      { name: "Sarah M.", rating: 5, content: "My husband was absolutely speechless! The certificate is gorgeous and knowing we have a star named after us is incredible.", occasion: "anniversary" },
      { name: "James K.", rating: 5, content: "Got this for my daughter's birthday. She couldn't stop crying happy tears.", occasion: "birthday" },
      { name: "Amira B.", rating: 5, content: "Parfait pour un cadeau original. La qualité du certificat est superbe.", occasion: "wedding" },
      { name: "Michael R.", rating: 5, content: "Named a star for my late mother. A beautiful way to remember her.", occasion: "memorial" },
      { name: "Clara N.", rating: 5, content: "The personalized message on the certificate was a perfect touch.", occasion: "birthday" },
      { name: "Tom H.", rating: 5, content: "Super easy to order, received the PDF within minutes. 10/10!", occasion: "christmas" },
    ];
    for (const r of reviews) {
      await prisma.review.create({ data: r });
    }
    console.log("✅ Seeded reviews.");
  }
}

seed()
  .catch((e) => { console.error("❌ Seed failed:", e.message); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
