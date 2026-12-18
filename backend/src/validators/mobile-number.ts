import { z } from "zod";

export const mobileNumber = z
  .string({
    error: (issue) =>
      issue.input == null
        ? "Mobile number is required."
        : 'Enter the mobile number as text, for example "9876543210".',
  })
  .trim()
  .min(1, "Mobile number is required.")
  .transform((value) => value.replace(/[ ()-]/g, "").replace(/^\+91/, ""))
  .pipe(z.string().regex(/^\d{10}$/, "Enter a 10-digit mobile number."));
