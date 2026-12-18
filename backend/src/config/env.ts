import dotenv from "dotenv";
import { resolve } from "node:path";
import { z } from "zod";

dotenv.config({ path: resolve(__dirname, "../../.env"), quiet: true });

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  FRONTEND_URL: z
    .url({ protocol: /^https?$/ })
    .transform((url) => new URL(url).origin),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).refine((value) => {
    const url = URL.parse(value);
    return Boolean(url?.hostname && url.pathname.length > 1);
  }),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  const fields = result.error.issues.map((issue) => issue.path.join("."));
  throw new Error(
    `Missing or invalid environment variables: ${fields.join(", ")}`,
  );
}

export const env = result.data;
