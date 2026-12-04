import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SELECT = {
  id: true,
  ra: true,
  dec: true,
  mag: true,
  spect: true,
  constellation: true,
  properName: true,
  dist: true,
  isBinary: true,
  hipId: true,
};

/**
 * GET /api/stars?mode=sky|pick&lat=&lng=&package=&constellation=&minMag=&maxMag=
 *  mode=sky  → returns up to 600 stars for the virtual sky canvas
 *  mode=pick → returns up to 20 best available stars for selection
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode") ?? "pick";
  const pkg = searchParams.get("package") || "standard";
  const constellation = searchParams.get("constellation");
  const minMag = parseFloat(searchParams.get("minMag") ?? "1");
  const maxMag = parseFloat(searchParams.get("maxMag") ?? "6.5");
  const lat = parseFloat(searchParams.get("lat") ?? "48");
  const lng = parseFloat(searchParams.get("lng") ?? "2");

  try {
    if (mode === "sky") {
      // Return a large set of all bright stars for the sky view irrespective of availability
      // We show all stars on the map but only available ones can be chosen
      const where: Record<string, unknown> = {
        mag: { lte: 6.5 },
      };
      if (constellation) where.constellation = constellation;

      // limit: 1800 by default (legacy callers), up to 9000 for the immersive sky view
      const requested = parseInt(searchParams.get("limit") ?? "1800", 10);
      const take = Number.isFinite(requested) ? Math.min(9000, Math.max(100, requested)) : 1800;

      const stars = await prisma.star.findMany({
        where,
        take,
        orderBy: { mag: "asc" },
        select: {
          ...SELECT,
          isAvailable: true,
        },
      });
      return NextResponse.json(
        { stars, count: stars.length, lat, lng },
        // Catalog changes rarely (only availability) — let browsers reuse it for 5 min
        { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } }
      );
    }

    // Default "pick" mode — available stars only
    const where: Record<string, unknown> = {
      isAvailable: true,
      mag: { gte: minMag, lte: maxMag },
    };

    if (constellation) where.constellation = constellation;

    // unnamed=1 → skip stars that already carry an official IAU proper name
    // (Pollux, Deneb…): we never promise a famous star "registered to your name".
    if (searchParams.get("unnamed") === "1") where.properName = null;

    // Prefer stars visible year-round from the observer latitude (circumpolar buffer).
    // Only when the caller really sent a latitude and did NOT ask for a specific
    // constellation — otherwise zodiac constellations near the ecliptic (Sgr, Leo…)
    // are filtered out entirely and every buyer falls back to the same bright star.
    if (searchParams.has("lat") && !constellation && !isNaN(lat)) {
      const minDec = 90 - Math.abs(lat) - 15;
      where.dec = { gte: minDec };
    }

    const stars = await prisma.star.findMany({
      where,
      take: 20,
      orderBy: { mag: "asc" },
      select: SELECT,
    });

    return NextResponse.json({ stars, count: stars.length });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch stars" }, { status: 500 });
  }
}
