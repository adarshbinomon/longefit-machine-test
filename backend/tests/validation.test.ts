import request from "supertest";
import { expect, it, vi } from "vitest";
import { app } from "../src/app";
vi.mock("../src/config/database", () => ({ pool: { query: vi.fn() } }));

it.each(["Client", "Trainer"])(
  "explains missing and invalid %s names",
  async (role) => {
    const path = "/api/" + role.toLowerCase() + "s";
    for (const [name, message] of [
      [null, role + " name is required."],
      ["  ", role + " name is required."],
      [23, "Enter the " + role.toLowerCase() + " name as text."],
      ["x".repeat(101), role + " name must be 100 characters or fewer."],
    ]) {
      const { body } = await request(app)
        .post(path)
        .send({ name, mobileNumber: "9876543210" })
        .expect(400);
      expect(body.error.message).toBe(message);
    }
  },
);

it("explains all missing session fields on replacement", async () => {
  const { body } = await request(app)
    .put("/api/sessions/1")
    .send({})
    .expect(400);
  expect(body.error.details.map((d: { message: string }) => d.message)).toEqual(
    [
      "Session title",
      "Client",
      "Trainer",
      "Start date and time",
      "Duration",
      "Session status",
    ].map((label) => label + " is required."),
  );
});

it("explains invalid values once per field", async () => {
  const { body } = await request(app)
    .post("/api/sessions")
    .send({
      title: 42,
      clientId: -2,
      trainerId: "a",
      startsAt: "bad",
      durationMinutes: 1.5,
      status: "done",
      extra: true,
    })
    .expect(400);
  expect(body.error.details).toHaveLength(7);
  expect(JSON.stringify(body)).not.toMatch(
    /\bexpected|received|invalid input|too small|invalid option/i,
  );
  expect(body.error.details).toContainEqual({
    field: "body",
    message: "Remove the following unexpected fields: extra.",
  });
});

it("guides users on session IDs and status", async () => {
  const invalid = await request(app).get("/api/sessions/abc").expect(400);
  expect(invalid.body.error.message).toBe(
    "Enter a valid session ID, such as 1.",
  );
  const patch = await request(app)
    .patch("/api/sessions/1/status")
    .send({ status: "Done" })
    .expect(400);
  expect(patch.body.error.message).toBe(
    "Choose Scheduled, In Progress, Completed, or Cancelled.",
  );
});
