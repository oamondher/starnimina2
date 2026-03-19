/**
 * HYG Star Database seeder
 * Downloads and seeds the HYG v3 catalog (public domain, ~119k stars)
 * Source: https://github.com/astronexus/HYG-Database
 */
import { PrismaClient } from "@prisma/client";
import https from "https";
import fs from "fs";
import path from "path";
import { createInterface } from "readline";

const prisma = new PrismaClient();

const HYG_CSV_URL =
  "https://raw.githubusercontent.com/astronexus/HYG-Database/master/hyg/v3/hyg_v3.csv";
const CACHE_FILE = path.join(__dirname, "hyg_v3.csv");

async function downloadIfNeeded(): Promise<void> {
  if (fs.existsSync(CACHE_FILE)) {
    console.log("✅ Using cached HYG v3 CSV");
    return;
  }
  console.log("📥 Downloading HYG v3 star catalog (~5MB)...");
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(CACHE_FILE);
    https.get(HYG_CSV_URL, (res) => {
      res.pipe(file);
      file.on("finish", () => {
        file.close();
        resolve();
      });
    }).on("error", reject);
  });
}

function parseFloat_(v: string): number | null {
  const n = parseFloat(v);
  return isNaN(n) ? null : n;
}
function parseInt_(v: string): number | null {
  const n = parseInt(v);
  return isNaN(n) ? null : n;
}

type StarBatch = {
  hipId: number | null;
  hdId: number | null;
  hrId: number | null;
  glId: string | null;
  properName: string | null;
  ra: number;
  dec: number;
  dist: number | null;
  mag: number;
  absMag: number | null;
  spect: string | null;
  colorIndex: number | null;
  constellation: string | null;
  isAvailable: boolean;
  isCircumpolar: boolean;
  isBinary: boolean;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function insertBatch(items: StarBatch[]) { await (prisma.star as any).createMany({ data: items, skipDuplicates: true }); }

async function seed() {
  await downloadIfNeeded();
  console.log("🌟 Seeding stars into database…");

  const rl = createInterface({ input: fs.createReadStream(CACHE_FILE) });
  let headers: string[] = [];
  let count = 0;
  let batch: StarBatch[] = [];

  const BATCH_SIZE = 500;
  // Only import stars visible to naked eye: mag <= 6.5
  const MAX_MAG = 6.5;

  for await (const line of rl) {
    if (!headers.length) {
      headers = line.split(",");
      continue;
    }
    const cols = line.split(",");
    const row: Record<string, string> = {};
    headers.forEach((h, i) => (row[h] = cols[i] ?? ""));

    const mag = parseFloat_(row.mag);
    if (mag === null || mag > MAX_MAG) continue;

    const ra = parseFloat_(row.ra);
    const dec = parseFloat_(row.dec);
    if (ra === null || dec === null) continue;

    const hip = parseInt_(row.hip);
    const constellation = row.con?.trim() || null;

    // Circumpolar check for latitude 48°N (central Europe, northern USA)
    // A star is circumpolar if dec > (90 - lat) => dec > 42
    const isCircumpolar = dec > 42;
    const isBinary = row.comp_primary?.trim() !== "" && row.comp_primary !== row.id;

    batch.push({
      hipId: hip,
      hdId: parseInt_(row.hd),
      hrId: parseInt_(row.hr),
      glId: row.gl?.trim() || null,
      properName: row.proper?.trim() || null,
      ra,
      dec,
      dist: parseFloat_(row.dist),
      mag,
      absMag: parseFloat_(row.absmag),
      spect: row.spect?.trim() || null,
      colorIndex: parseFloat_(row.ci),
      constellation,
      isAvailable: true,
      isCircumpolar,
      isBinary: (!!isBinary) as boolean,
    });

    if (batch.length >= BATCH_SIZE) {
      await insertBatch(batch);
      count += batch.length;
      batch = [];
      process.stdout.write(`\r  Inserted ${count} stars…`);
    }
  }

  if (batch.length) {
    await insertBatch(batch);
    count += batch.length;
  }

  console.log(`\n✅ Done! Seeded ${count} naked-eye stars.`);

  // Seed sample reviews
  await prisma.review.createMany({
    data: [
      { name: "Sarah M.", rating: 5, content: "My husband was absolutely speechless! The certificate is gorgeous and knowing we have a star named after us is incredible.", occasion: "anniversary" },
      { name: "James K.", rating: 5, content: "Got this for my daughter's birthday. She couldn't stop crying happy tears. The app even helped her find the star the same night!", occasion: "birthday" },
      { name: "Amira B.", rating: 5, content: "Parfait pour un cadeau original. La qualité du certificat est superbe et la livraison était rapide.", occasion: "wedding" },
      { name: "Michael R.", rating: 5, content: "Named a star for my late mother. The certificate now hangs in our living room. A beautiful way to remember her.", occasion: "memorial" },
      { name: "Clara N.", rating: 5, content: "I've given many gifts but this one stands out every time. The personalized message on the certificate was a perfect touch.", occasion: "birthday" },
      { name: "Tom H.", rating: 5, content: "Super easy to order, received the PDF within minutes. The physical set arrived beautifully packaged. 10/10!", occasion: "christmas" },
    ],
    skipDuplicates: true,
  });
  console.log("✅ Seeded sample reviews.");
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
