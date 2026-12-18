import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, vi, expect, afterEach } from "vitest";
import { SessionList } from "@/components/sessions/session-list";
import { SessionDialog } from "@/components/sessions/session-dialog";
import { apiUrl } from "@/services/api";

afterEach(() => vi.unstubAllGlobals());
const session = {
  id: 1,
  title: "Run",
  clientName: "Jo",
  trainerName: "Lee",
  clientId: 2,
  trainerId: 3,
  startsAt: "2027-02-01T10:30:00Z",
  durationMinutes: 30,
  status: "Scheduled" as const,
  createdAt: "",
  updatedAt: "",
};
function setup() {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  const changed = vi.fn();
  render(
    <SessionList sessions={[session]} onEdit={vi.fn()} onChanged={changed} />,
  );
  return { fetcher, changed, user: userEvent.setup() };
}
it("fetches the current details", async () => {
  const { fetcher, user } = setup();
  fetcher.mockResolvedValueOnce(
    Response.json({
      ...session,
      title: "Updated run",
      clientMobileNumber: "1000000001",
      trainerMobileNumber: "1000000002",
    }),
  );
  await user.click(screen.getByRole("button", { name: "View Run" }));
  expect(await screen.findByRole("dialog")).toHaveTextContent("Updated run");
  expect(
    screen.getByText("Client mobile").nextElementSibling,
  ).toHaveTextContent("1000000001");
  expect(
    screen.getByText("Trainer mobile").nextElementSibling,
  ).toHaveTextContent("1000000002");
  expect(fetcher).toHaveBeenCalledWith(
    apiUrl + "/sessions/1",
    expect.objectContaining({ method: "GET" }),
  );
});
it("deletes only after confirmation", async () => {
  const { fetcher, user, changed } = setup();
  fetcher.mockResolvedValueOnce(new Response(null, { status: 204 }));
  const remove = screen.getByRole("button", { name: "Delete Run" });
  await user.click(remove);
  await user.click(await screen.findByText("Cancel"));
  expect(fetcher).not.toHaveBeenCalled();
  await user.click(remove);
  await user.click(await screen.findByText("Delete session"));
  await waitFor(() => expect(changed).toHaveBeenCalledOnce());
  expect(fetcher).toHaveBeenCalledWith(
    apiUrl + "/sessions/1",
    expect.objectContaining({ method: "DELETE" }),
  );
});
it("keeps the previous status on error and refreshes after retry", async () => {
  const { fetcher, user, changed } = setup();
  fetcher
    .mockResolvedValueOnce(
      Response.json({ error: { message: "Try again" } }, { status: 500 }),
    )
    .mockResolvedValueOnce(Response.json({}));
  const select = screen.getByLabelText("Status for Run");
  await user.selectOptions(select, "Completed");
  expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
  expect(select).toHaveValue("Scheduled");
  expect(changed).not.toHaveBeenCalled();
  await user.selectOptions(select, "Completed");
  await waitFor(() => expect(changed).toHaveBeenCalledOnce());
  expect(fetcher).toHaveBeenCalledWith(
    apiUrl + "/sessions/1/status",
    expect.objectContaining({
      method: "PATCH",
      body: JSON.stringify({ status: "Completed" }),
    }),
  );
});
it.each(["client", "trainer"])(
  "creates a %s without losing the session draft",
  async (role) => {
    const user = userEvent.setup();
    const person = { name: "Ari", mobileNumber: "1000000001" };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json({ id: 9, ...person }));
    vi.stubGlobal("fetch", fetcher);
    render(<SessionDialog onClose={vi.fn()} onSaved={vi.fn()} />);
    await user.type(await screen.findByLabelText("Session title"), "Draft");
    await user.click(screen.getByText("Create " + role));
    const dialog = within(
      await screen.findByRole("dialog", { name: "Create " + role }),
    );
    await user.type(dialog.getByLabelText("Name"), person.name);
    await user.type(
      dialog.getByLabelText("Mobile number"),
      person.mobileNumber,
    );
    await user.click(dialog.getByRole("button", { name: "Create " + role }));
    await waitFor(() =>
      expect(
        screen.getByLabelText(role === "client" ? "Client" : "Trainer"),
      ).toHaveValue("9"),
    );
    expect(screen.getByLabelText("Session title")).toHaveValue("Draft");
    expect(fetcher).toHaveBeenLastCalledWith(
      apiUrl + "/" + role + "s",
      expect.objectContaining({ method: "POST", body: JSON.stringify(person) }),
    );
  },
);
