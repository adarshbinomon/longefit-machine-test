import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { healthRouter } from "./routes/health.routes";
import { clientRouter } from "./routes/client.routes";
import { trainerRouter } from "./routes/trainer.routes";
import { sessionRouter } from "./routes/session.routes";
import { notFound } from "./middlewares/not-found";
import { errorHandler } from "./middlewares/error-handler";

export const app = express();

if (env.NODE_ENV !== "test") {
  morgan.token(
    "path",
    (req) =>
      ("originalUrl" in req && typeof req.originalUrl === "string"
        ? req.originalUrl
        : req.url
      )?.split("?")[0],
  );
  app.use(morgan(":method :path :status :response-time ms"));
}

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json());
app.use("/health", healthRouter);
app.use("/api/clients", clientRouter);
app.use("/api/trainers", trainerRouter);
app.use("/api/sessions", sessionRouter);

// Register all API routes above these final handlers.
app.use(notFound);
app.use(errorHandler);
