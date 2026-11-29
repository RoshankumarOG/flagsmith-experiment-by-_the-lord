import { mkdir, open } from "node:fs/promises";
import { join, isAbsolute } from "node:path";

// All workers must point at the same persistent filesystem. Each slot is claimed once.
export async function reserveCall(directory, limit, date = new Date()) {
  if (
    !directory ||
    !isAbsolute(directory) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  )
    return false;
  const day = join(directory, date.toISOString().slice(0, 10));
  await mkdir(day, { recursive: true });
  for (let slot = 0; slot < limit; slot++) {
    try {
      const file = await open(join(day, String(slot)), "wx");
      await file.close();
      return true;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
  return false;
}
