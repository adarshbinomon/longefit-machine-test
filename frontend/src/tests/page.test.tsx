import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { apiUrl } from "@/services/api";

function list(
  sessions: unknown[] = [],
  page = 1,
  total = sessions.length,
  all = total,
) {
  return Response.json({
    sessions,
    pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) },
    summary: { total: all, upcoming: 1, completed: 1 },
  });
}

it("shows an en dash in the session range", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(list([], 1, 8)));
  render(<Home />);
  expect(await screen.findByText("1\u20138 of 8 sessions")).toBeVisible();
});

it.each(["client", "trainer"])(
  "adds a %s directly from the dashboard",
  async (role) => {
    const user = userEvent.setup();
    const person = { name: "Ari", mobileNumber: "1000000001" };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(list())
      .mockResolvedValueOnce(Response.json({ id: 1, ...person }));
    vi.stubGlobal("fetch", fetcher);
    render(<Home />);
    await user.click(screen.getByRole("button", { name: "Create " + role }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByLabelText("Name"), person.name);
    await user.type(
      dialog.getByLabelText("Mobile number"),
      person.mobileNumber,
    );
    await user.click(dialog.getByRole("button", { name: "Create " + role }));
    expect(fetcher).toHaveBeenLastCalledWith(
      apiUrl + "/" + role + "s",
      expect.objectContaining({ method: "POST", body: JSON.stringify(person) }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  },
);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps dashboard totals when filtering and searching", async () => {
  const user = userEvent.setup();
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-01-01T00:00:00Z"));
  const data = ["Scheduled", "Cancelled", "Completed", "Scheduled"].map(
    (status, id) => ({
      id,
      title: "Yoga " + id,
      status,
      clientName: "Jo",
      trainerName: "Lee",
      durationMinutes: 45,
      startsAt: id === 3 ? "2025-12-01T00:00:00Z" : "2026-02-01T00:00:00Z",
    }),
  );
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(list(data))
    .mockResolvedValueOnce(list([data[1]], 1, 1, 4))
    .mockResolvedValueOnce(list([], 1, 0, 4));
  vi.stubGlobal("fetch", fetcher);
  render(<Home />);
  await screen.findByText("Yoga 0");
  const overview = within(
    screen.getByRole("region", { name: "Session overview" }),
  );
  expect(overview.getByText("Upcoming").nextElementSibling).toHaveTextContent(
    "1",
  );
  expect(overview.getByText("Completed").nextElementSibling).toHaveTextContent(
    "1",
  );
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Filter by status" }),
    "Cancelled",
  );
  await screen.findByText(/of 1 session/);
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByText("Yoga 1")).toBeVisible();
  expect(
    overview.getByText("Total sessions").nextElementSibling,
  ).toHaveTextContent("4");
  await user.type(screen.getByRole("searchbox"), "run");
  expect(
    await screen.findByText("No sessions match your filters."),
  ).toBeVisible();
  expect(fetcher.mock.lastCall?.[0]).toContain("search=run&status=Cancelled");
});

it("requests the next ten sessions and returns to page one", async () => {
  const user = userEvent.setup();
  const rows = Array.from({ length: 11 }, (_, id) => ({
    id,
    title: "Workout " + id,
    startsAt: "2027-01-01T12:00:00Z",
    status: "Scheduled",
  }));
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(list(rows.slice(0, 10), 1, 11))
    .mockResolvedValueOnce(list(rows.slice(10), 2, 11))
    .mockResolvedValueOnce(list(rows.slice(0, 10), 1, 11));
  vi.stubGlobal("fetch", fetcher);
  render(<Home />);
  await screen.findByText("Page 1 of 2");
  expect(screen.getAllByRole("listitem")).toHaveLength(10);
  await user.click(screen.getByText("Next"));
  await screen.findByText("Workout 10");
  expect(fetcher.mock.lastCall?.[0]).toContain("page=2&limit=10");
  expect(screen.getByText("Next")).toBeDisabled();
  await user.click(screen.getByText("Previous"));
  await screen.findByText("Page 1 of 2");
});

it("retries a failed request and distinguishes an empty list", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(list()),
  );
  render(<Home />);
  await screen.findByRole("alert");
  await userEvent.click(
    screen.getByRole("button", { name: "Refresh sessions" }),
  );
  expect(await screen.findByText("No sessions yet.")).toBeVisible();
});
