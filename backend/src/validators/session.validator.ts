import { z } from "zod";
import { fieldError, requiredText } from "./fields";

function positiveInteger(label: string, guidance: string) {
  return z.int32({ error: fieldError(label, guidance) }).positive(guidance);
}
const invalidId = "Enter a valid session ID, such as 1.";
const params = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, invalidId)
    .transform(Number)
    .pipe(positiveInteger("Session ID", invalidId)),
});
const status = z.enum(["Scheduled", "In Progress", "Completed", "Cancelled"], {
  error: fieldError(
    "Session status",
    "Choose Scheduled, In Progress, Completed, or Cancelled.",
  ),
});
const timeHint =
  "Enter a valid start date and time with a time zone, for example 2026-12-19T09:00:00+05:30.";
const body = z.strictObject(
  {
    title: requiredText("Session title", 200),
    clientId: positiveInteger("Client", "Select a valid client."),
    trainerId: positiveInteger("Trainer", "Select a valid trainer."),
    startsAt: z.iso
      .datetime({
        offset: true,
        error: fieldError("Start date and time", timeHint),
      })
      .refine(
        (value) =>
          Number.isFinite(Date.parse(value)) && !value.startsWith("0000-"),
        timeHint,
      ),
    durationMinutes: positiveInteger(
      "Duration",
      "Enter the duration in whole minutes, at least 1 minute.",
    ),
    status,
  },
  { error: "Provide the session details." },
);
function positiveQuery(label: string) {
  const message = "Enter a positive whole number for " + label + ".";
  return z
    .string({ error: message })
    .regex(/^[1-9]\d*$/, message)
    .transform(Number)
    .pipe(z.int32({ error: message }));
}
export const listSchema = z.object({
  query: z.object({
    page: positiveQuery("page").default(1),
    limit: positiveQuery("page size")
      .pipe(z.number().max(100, "Choose at most 100 sessions per page."))
      .default(10),
    search: z
      .string({ error: "Enter search text." })
      .trim()
      .max(200, "Use 200 characters or fewer.")
      .default(""),
    status: status.optional(),
  }),
});
export type SessionQuery = z.infer<typeof listSchema>["query"];
export const createSchema = z.object({
  body: body.extend({ status: status.default("Scheduled") }),
});
export const replaceSchema = z.object({ params, body });
export const idSchema = z.object({ params });
export const statusSchema = z.object({
  params,
  body: z.strictObject({ status }, { error: "Provide the session status." }),
});
export type SessionInput = z.infer<typeof body>;
