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

      const stars = await prisma.star.findMany({
        where,
        take: 1800,
        orderBy: { mag: "asc" },
        select: {
          ...SELECT,
          isAvailable: true,
        },
      });
      return NextResponse.json({ stars, count: stars.length, lat, lng });
    }

    // Default "pick" mode — available stars only
    const where: Record<string, unknown> = {
      isAvailable: true,
      mag: { gte: minMag, lte: maxMag },
    };

    if (constellation) where.constellation = constellation;

    // Prefer stars visible year-round from the observer latitude (circumpolar buffer)
    if (!isNaN(lat)) {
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
