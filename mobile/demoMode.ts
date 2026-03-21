/**
 * Star4you — Demo Mode
 * 
 * Provides a fake registration response so developers/testers
 * can explore the full app without a real API call.
 * 
 * Demo code:  DEMO-2026
 */

export const DEMO_CODE = "DEMO-2026";

export const DEMO_LOOKUP_RESPONSE = {
  registrationCode: "SR-2026-DEMO01",
  starName: "Lumina Nova",
  dedicatedTo: "Star Explorer",
  dedicationDate: "2026-03-21",
  occasion: "Demo / Preview",
  packageType: "Constellation",
  certificateDesign: "classic",
  registeredAt: "2026-03-21T00:00:00.000Z",
  star: {
    id: 99999,
    ra: 6.752,        // Sirius coordinates
    dec: -16.716,
    mag: -1.46,
    constellation: "Canis Major",
    properName: "Sirius",
    spect: "A1V",
    dist: 2.64,
    isBinary: true,
    hipId: 32349,
    colorIndex: 0.009,
  },
  secondStarName: null,
  secondStar: null,
};

/**
 * Returns true if the given code is the demo code.
 */
export function isDemoCode(code: string): boolean {
  return code.trim().toUpperCase() === DEMO_CODE;
}
