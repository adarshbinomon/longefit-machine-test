import { z } from "zod";

export function fieldError(label: string, guidance: string) {
  return ({ input }: { input: unknown }) =>
    input == null || (typeof input === "string" && !input.trim())
      ? `${label} is required.`
      : guidance;
}

export function requiredText(label: string, limit: number) {
  return z
    .string({
      error: fieldError(label, `Enter the ${label.toLowerCase()} as text.`),
    })
    .trim()
    .min(1, `${label} is required.`)
    .max(limit, `${label} must be ${limit} characters or fewer.`);
}
