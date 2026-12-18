import type { RequestHandler } from "express";
import { AppError } from "./error-handler";

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "Route not found"));
};
