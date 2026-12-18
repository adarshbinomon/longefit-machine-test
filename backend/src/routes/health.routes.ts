import { Router } from "express";
import { pool } from "../config/database";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});
