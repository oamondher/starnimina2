import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

export function generateRegistrationCode(): string {
  const year = new Date().getFullYear();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SR-${year}-${code}`;
}

export function raToHMS(ra: number): string {
  const h = Math.floor(ra);
  const m = Math.floor((ra - h) * 60);
  const s = Math.round(((ra - h) * 60 - m) * 60);
  return `${h}h ${m}m ${s}s`;
}

export function decToDMS(dec: number): string {
  const sign = dec >= 0 ? "+" : "-";
  const absDec = Math.abs(dec);
  const d = Math.floor(absDec);
  const m = Math.floor((absDec - d) * 60);
  const s = Math.round(((absDec - d) * 60 - m) * 60);
  return `${sign}${d}° ${m}' ${s}"`;
}

export function magnitudeToDescription(mag: number): string {
  if (mag <= 1.5) return "Extremely Bright (1st magnitude)";
  if (mag <= 2.5) return "Very Bright (2nd magnitude)";
  if (mag <= 3.5) return "Bright (3rd magnitude)";
  if (mag <= 4.5) return "Moderately Bright (4th magnitude)";
  if (mag <= 5.5) return "Faintly Visible (5th magnitude)";
  return "Visible with naked eye (6th magnitude)";
}

export function constellationFullName(abbr: string): string {
  const map: Record<string, string> = {
    And: "Andromeda", Ant: "Antlia", Aps: "Apus", Aqr: "Aquarius",
    Aql: "Aquila", Ara: "Ara", Ari: "Aries", Aur: "Auriga",
    Boo: "Boötes", Cae: "Caelum", Cam: "Camelopardalis", Cnc: "Cancer",
    CVn: "Canes Venatici", CMa: "Canis Major", CMi: "Canis Minor",
    Cap: "Capricornus", Car: "Carina", Cas: "Cassiopeia", Cen: "Centaurus",
    Cep: "Cepheus", Cet: "Cetus", Cha: "Chamaeleon", Cir: "Circinus",
    Col: "Columba", Com: "Coma Berenices", CrA: "Corona Australis",
    CrB: "Corona Borealis", Crv: "Corvus", Crt: "Crater", Cru: "Crux",
    Cyg: "Cygnus", Del: "Delphinus", Dor: "Dorado", Dra: "Draco",
    Equ: "Equuleus", Eri: "Eridanus", For: "Fornax", Gem: "Gemini",
    Gru: "Grus", Her: "Hercules", Hor: "Horologium", Hya: "Hydra",
    Hyi: "Hydrus", Ind: "Indus", Lac: "Lacerta", Leo: "Leo",
    LMi: "Leo Minor", Lep: "Lepus", Lib: "Libra", Lup: "Lupus",
    Lyn: "Lynx", Lyr: "Lyra", Men: "Mensa", Mic: "Microscopium",
    Mon: "Monoceros", Mus: "Musca", Nor: "Norma", Oct: "Octans",
    Oph: "Ophiuchus", Ori: "Orion", Pav: "Pavo", Peg: "Pegasus",
    Per: "Perseus", Phe: "Phoenix", Pic: "Pictor", Psc: "Pisces",
    PsA: "Piscis Austrinus", Pup: "Puppis", Pyx: "Pyxis", Ret: "Reticulum",
    Sge: "Sagitta", Sgr: "Sagittarius", Sco: "Scorpius", Scl: "Sculptor",
    Sct: "Scutum", Ser: "Serpens", Sex: "Sextans", Tau: "Taurus",
    Tel: "Telescopium", Tri: "Triangulum", TrA: "Triangulum Australe",
    Tuc: "Tucana", UMa: "Ursa Major", UMi: "Ursa Minor", Vel: "Vela",
    Vir: "Virgo", Vol: "Volans", Vul: "Vulpecula",
  };
  return map[abbr] || abbr;
}
