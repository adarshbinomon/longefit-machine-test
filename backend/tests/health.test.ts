import request from "supertest";
import { expect, it, vi } from "vitest";
import { app } from "../src/app";

const query = vi.hoisted(() => vi.fn());
vi.mock("../src/config/database", () => ({ pool: { query } }));

it("reports a healthy database after a successful query", async () => {
  query.mockResolvedValueOnce({ rows: [{}] });
  await request(app)
    .get("/health")
    .expect("Cache-Control", "no-store")
    .expect(200, { status: "ok", database: "connected" });
  expect(query).toHaveBeenCalledWith("SELECT 1");
});

it("returns 503 without exposing database errors", async () => {
  query.mockRejectedValueOnce(new Error("private connection details"));
  await request(app)
    .get("/health")
    .expect("Cache-Control", "no-store")
    .expect(503, { status: "error", database: "unavailable" });
});
