import express from "express";
import request from "supertest";
import { expect, it } from "vitest";
import { z } from "zod";
import { app } from "../src/app";
import { AppError, errorHandler } from "../src/middlewares/error-handler";
import { validate } from "../src/middlewares/validate";

const api = express();
api.use(express.json());
const schema = z.object({
  body: z.object({ name: z.string().trim().min(1) }),
  params: z.object({ id: z.coerce.number().int().positive() }),
  query: z.object({ page: z.coerce.number().int().positive() }),
});
api.post("/:id", validate(schema), (_req, res) => {
  res.json(res.locals.validated);
});
api.get("/missing", () => {
  throw new AppError(404, "Record missing");
});
api.get("/failure", async () => {
  throw new Error("private details");
});
api.use(errorHandler);

it("passes parsed values and removes unrecognized fields", async () => {
  await request(api)
    .post("/1?page=2")
    .send({ name: " Jo ", extra: true })
    .expect(200, {
      body: { name: "Jo" },
      params: { id: 1 },
      query: { page: 2 },
    });
});

it("reports invalid fields together", async () => {
  const { body } = await request(api)
    .post("/0?page=x")
    .send({ name: " " })
    .expect(400);
  expect(
    body.error.details.map((issue: { field: string }) => issue.field),
  ).toEqual(["body.name", "params.id", "query.page"]);
});

it("handles malformed JSON before routing", async () => {
  await request(app)
    .post("/")
    .type("json")
    .send("{")
    .expect(400, {
      error: {
        message:
          "We couldn't read your request. Check the JSON formatting and try again.",
      },
    });
});

it("returns JSON for unknown routes", async () => {
  await request(app)
    .get("/unknown")
    .expect(404, { error: { message: "Route not found" } });
});

it("preserves public errors and hides unexpected failures", async () => {
  await request(api)
    .get("/missing")
    .expect(404, { error: { message: "Record missing" } });
  await request(api)
    .get("/failure")
    .expect(500, { error: { message: "Internal server error" } });
});
