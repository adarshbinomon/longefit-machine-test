import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { SessionDialog } from "@/components/sessions/session-dialog";
import { apiUrl } from "@/services/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([false, true])(
  "saves the selected people and local time (edit=%s)",
  async (editing) => {
    const user = userEvent.setup();
    const client = { id: 7, name: "Jo", mobileNumber: "1000000001" };
    const trainer = { id: 9, name: "Ari", mobileNumber: "1000000002" };
    const session = {
      id: 4,
      title: "Yoga",
      clientId: 7,
      trainerId: 9,
      clientName: "Jo",
      trainerName: "Ari",
      startsAt: "2027-01-20T08:30:00.000Z",
      durationMinutes: 45,
      status: "Scheduled" as const,
      createdAt: "",
      updatedAt: "",
    };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json([client]))
      .mockResolvedValueOnce(Response.json([trainer]))
      .mockResolvedValueOnce(Response.json(session));
    vi.stubGlobal("fetch", fetcher);
    const saved = vi.fn();
    render(
      <SessionDialog
        session={editing ? session : undefined}
        onClose={vi.fn()}
        onSaved={saved}
      />,
    );
    const title = await screen.findByLabelText("Session title");
    const submit = screen.getByRole("button", {
      name: editing ? "Save changes" : "Create session",
    });
    if (editing) {
      expect(title).toHaveValue("Yoga");
      expect(screen.getByLabelText("Client")).toHaveDisplayValue(
        "Jo — 1000000001",
      );
      expect(screen.getByLabelText("Trainer")).toHaveDisplayValue(
        "Ari — 1000000002",
      );
    } else {
      await user.click(submit);
      expect(await screen.findByText("Choose a client.")).toBeVisible();
      await user.selectOptions(screen.getByLabelText("Client"), "7");
      await user.selectOptions(screen.getByLabelText("Trainer"), "9");
      fireEvent.change(screen.getByLabelText("Date and time"), {
        target: { value: "2027-01-20T08:30" },
      });
    }
    await user.clear(title);
    await user.type(title, "Run");
    await user.click(submit);
    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const [url, options] = fetcher.mock.calls[2];
    expect(url).toBe(apiUrl + (editing ? "/sessions/4" : "/sessions"));
    expect(options.method).toBe(editing ? "PUT" : "POST");
    expect(JSON.parse(options.body)).toEqual({
      title: "Run",
      clientId: 7,
      trainerId: 9,
      status: "Scheduled",
      durationMinutes: editing ? 45 : 60,
      startsAt: editing
        ? session.startsAt
        : new Date("2027-01-20T08:30").toISOString(),
    });
  },
);
