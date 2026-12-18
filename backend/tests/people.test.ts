import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app";

const query = vi.hoisted(() => vi.fn());
vi.mock("../src/config/database", () => ({ pool: { query } }));

describe.each(["clients", "trainers"])("/api/%s", (resource) => {
  const url = "/api/" + resource;
  const person = {
    id: 1,
    name: "Jo",
    mobileNumber: "9876543210",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  beforeEach(() => {
    query.mockReset();
  });

  it("creates a record with a trimmed name", async () => {
    query.mockResolvedValueOnce({ rows: [person] });
    await request(app)
      .post(url)
      .send({ name: " Jo ", mobileNumber: "+91 98765-43210" })
      .expect(201, person);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO " + resource),
      ["Jo", person.mobileNumber],
    );
  });

  it("rejects an existing number even with a different name", async () => {
    query.mockResolvedValueOnce({ rows: [] });
    await request(app)
      .post(url)
      .send({ name: "Other", mobileNumber: person.mobileNumber })
      .expect(409);
  });

  it.each([undefined, null, "", "   "])(
    "explains when the mobile number is missing (%s)",
    async (mobileNumber) => {
      const { body } = await request(app)
        .post(url)
        .send({ name: "Jo", mobileNumber })
        .expect(400);
      expect(body.error.details).toEqual([
        { field: "body.mobileNumber", message: "Mobile number is required." },
      ]);
      expect(query).not.toHaveBeenCalled();
    },
  );

  it.each(["123", "abcdef1234", 9876543210])(
    "rejects invalid number %s",
    async (mobileNumber) => {
      const { body } = await request(app)
        .post(url)
        .send({ name: "Jo", mobileNumber })
        .expect(400);
      expect(body.error.details[0].field).toBe("body.mobileNumber");
      expect(query).not.toHaveBeenCalled();
    },
  );

  it("lists records", async () => {
    query.mockResolvedValueOnce({ rows: [person] });
    await request(app).get(url).expect(200, [person]);
  });

  it.each([{}, { name: "   " }, { name: 1 }, { name: "x".repeat(101) }])(
    "rejects invalid input %j before querying",
    async (input) => {
      const { body } = await request(app).post(url).send(input).expect(400);
      expect(body.error.details[0].field).toBe("body.name");
      expect(query).not.toHaveBeenCalled();
    },
  );
});
