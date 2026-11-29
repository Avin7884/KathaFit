export type BodyMeasurements = { chestCm?: number | null; waistCm?: number | null; hipCm?: number | null };
export type GarmentMeasurements = BodyMeasurements & { size: string; fit?: string | null };

export function recommendSize(body: BodyMeasurements, options: GarmentMeasurements[]) {
  const available = options.filter((option) => option.chestCm || option.waistCm || option.hipCm);
  if (!available.length) return { size: null, reason: "This item does not yet have enough measurement data." };
  const score = (option: GarmentMeasurements) => (["chestCm", "waistCm", "hipCm"] as const).reduce((total, key) => {
    const user = body[key]; const garment = option[key];
    return total + (user && garment ? Math.abs(garment - user) : 0);
  }, 0);
  const best = [...available].sort((a, b) => score(a) - score(b))[0];
  return { size: best.size, reason: `Closest available garment measurements${best.fit ? ` (${best.fit} fit)` : ""}.` };
}
