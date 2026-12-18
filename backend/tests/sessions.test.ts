import { it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { app } from "../src/app";

const query = vi.hoisted(() => vi.fn());
vi.mock("../src/config/database", () => ({ pool: { query } }));
const url = "/api/sessions";
const input = {
  title: "Yoga",
  clientId: 1,
  trainerId: 2,
  startsAt: "2026-12-19T09:00:00+05:30",
  durationMinutes: 45,
};
const row = {
  ...input,
  id: 3,
  status: "Scheduled",
  clientName: "Jo",
  trainerName: "Lee",
};
beforeEach(() => {
  query.mockReset();
});

it("creates, lists and retrieves sessions", async () => {
  query.mockResolvedValue({ rows: [row] });
  await request(app).post(url).send(input).expect(201, row);
  expect(query).toHaveBeenCalledWith(expect.any(String), [
    ...Object.values(input),
    "Scheduled",
  ]);
  query.mockResolvedValueOnce({
    rows: [
      { sessions: [row], matched: 1, total: 1, upcoming: 1, completed: 0 },
    ],
  });
  await request(app)
    .get(url)
    .expect(200, {
      sessions: [row],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      summary: { total: 1, upcoming: 1, completed: 0 },
    });
  expect(query).toHaveBeenLastCalledWith(expect.any(String), [null, "", 10, 0]);
  await request(app)
    .get(url + "/3")
    .expect(200, row);
});
it("validates pagination and applies filters before paging", async () => {
  await request(app)
    .get(url + "?page=0")
    .expect(400);
  await request(app)
    .get(url + "?limit=101")
    .expect(400);
  expect(query).not.toHaveBeenCalled();
  query.mockResolvedValueOnce({
    rows: [
      { sessions: [row], matched: 11, total: 15, upcoming: 11, completed: 3 },
    ],
  });
  const { body } = await request(app)
    .get(url + "?page=2&status=Scheduled&search=Yoga")
    .expect(200);
  expect(query).toHaveBeenCalledWith(expect.any(String), [
    "Scheduled",
    "Yoga",
    10,
    10,
  ]);
  expect(body.pagination.totalPages).toBe(2);
});
it("edits, changes status and deletes", async () => {
  const edited = { ...row, title: "Run" };
  query
    .mockResolvedValueOnce({ rows: [edited] })
    .mockResolvedValueOnce({ rows: [{ ...edited, status: "Completed" }] })
    .mockResolvedValueOnce({ rowCount: 1 });
  await request(app)
    .put(url + "/3")
    .send({ ...input, title: "Run", status: "Scheduled" })
    .expect(200, edited);
  await request(app)
    .patch(url + "/3/status")
    .send({ status: "Completed" })
    .expect(200, { ...edited, status: "Completed" });
  await request(app)
    .delete(url + "/3")
    .expect(204);
});
it("returns 404 for missing sessions", async () => {
  query.mockResolvedValue({ rows: [], rowCount: 0 });
  await request(app)
    .get(url + "/3")
    .expect(404);
  await request(app)
    .put(url + "/3")
    .send({ ...input, status: "Scheduled" })
    .expect(404);
  await request(app)
    .patch(url + "/3/status")
    .send({ status: "Cancelled" })
    .expect(404);
  await request(app)
    .delete(url + "/3")
    .expect(404);
});
it.each([
  { title: " " },
  { clientId: 0 },
  { trainerId: -1 },
  { durationMinutes: 0 },
  { durationMinutes: 1.5 },
  { startsAt: "2026-12-19T09:00:00" },
  { status: "Done" },
])("rejects %j", async (bad) => {
  await request(app)
    .post(url)
    .send({ ...input, ...bad })
    .expect(400);
  expect(query).not.toHaveBeenCalled();
});
it("rejects invalid ids and status patches", async () => {
  await request(app)
    .get(url + "/abc")
    .expect(400);
  await request(app)
    .patch(url + "/1/status")
    .send({ status: "Done" })
    .expect(400);
  expect(query).not.toHaveBeenCalled();
});
it("maps missing references to 400", async () => {
  query.mockRejectedValueOnce({ code: "23503" });
  await request(app).post(url).send(input).expect(400);
});
