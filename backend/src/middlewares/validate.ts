import type { RequestHandler } from "express";
import type { z } from "zod";
import { AppError } from "./error-handler";

export function validate<T extends z.ZodType>(schema: T): RequestHandler {
  return async (req, res, next) => {
    const result = await schema.safeParseAsync({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      const byField = new Map<string, string>();
      for (const issue of result.error.issues) {
        const field = issue.path.join(".") || "request";
        if (byField.has(field)) continue;
        byField.set(
          field,
          issue.code === "unrecognized_keys"
            ? `Remove the following unexpected fields: ${issue.keys.join(", ")}.`
            : issue.message,
        );
      }
      const details = Array.from(byField, ([field, message]) => ({
        field,
        message,
      }));
      const message =
        details.length === 1 && details[0]
          ? details[0].message
          : "Please correct the following fields and try again.";
      next(new AppError(400, message, details));
      return;
    }

    res.locals.validated = result.data;
    next();
  };
}
