import type { ErrorRequestHandler } from "express";

type FieldError = { field: string; message: string };

// Only pass messages safe for API callers.
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: FieldError[],
  ) {
    super(message);
  }
}

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res
      .status(err.status)
      .json({ error: { message: err.message, details: err.details } });
    return;
  }

  if (err instanceof Error && "type" in err) {
    if (err.type === "entity.parse.failed") {
      res.status(400).json({
        error: {
          message:
            "We couldn't read your request. Check the JSON formatting and try again.",
        },
      });
      return;
    }
    if (err.type === "entity.too.large") {
      res.status(413).json({
        error: {
          message: "Your request is too large. Send less data and try again.",
        },
      });
      return;
    }
  }

  console.error(
    "Unhandled request error",
    err instanceof Error ? err.name : "Unknown",
  );
  res.status(500).json({ error: { message: "Internal server error" } });
};
