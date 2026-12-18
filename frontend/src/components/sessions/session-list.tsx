import { useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { requestApi } from "@/services/api";
import {
  sessionStatuses,
  type Session,
  type SessionDetails,
} from "@/types/session";

const colors = {
  Scheduled: "bg-blue-50 text-blue-800",
  Completed: "bg-emerald-50 text-emerald-800",
  "In Progress": "bg-amber-50 text-amber-900",
  Cancelled: "bg-rose-50 text-rose-800",
};
const columns = "lg:grid-cols-[1.4fr_1fr_1fr_1fr_0.6fr_118px_112px]";
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
const time = new Intl.DateTimeFormat("en-IN", { timeStyle: "short" });
type Props = {
  sessions: Session[];
  onEdit: (session: Session) => void;
  onChanged: () => void;
};

export function SessionList({ sessions, ...actions }: Props) {
  return (
    <>
      <div
        aria-hidden
        className={
          "hidden gap-3 border-y bg-slate-50 px-6 py-3 text-xs font-semibold tracking-wide text-slate-600 uppercase lg:grid " +
          columns
        }
      >
        {[
          "Session",
          "Client",
          "Trainer",
          "Date & time",
          "Duration",
          "Status",
          "Actions",
        ].map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <ul
        aria-label="Training sessions"
        className="divide-y border-t lg:border-0"
      >
        {sessions.map((session) => (
          <SessionRow key={session.id} session={session} {...actions} />
        ))}
      </ul>
    </>
  );
}

function SessionRow({
  session,
  onEdit,
  onChanged,
}: Omit<Props, "sessions"> & { session: Session }) {
  const [details, setDetails] = useState<SessionDetails | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = "/sessions/" + session.id;
  const start = new Date(session.startsAt);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function update(status: string) {
    void run(async () => {
      await requestApi(path + "/status", "PATCH", { status });
      toast.success("Status updated");
      onChanged();
    });
  }
  function remove() {
    void run(async () => {
      await requestApi(path, "DELETE");
      setConfirm(false);
      toast.success("Session deleted");
      onChanged();
    });
  }
  const warning = error && (
    <p role="alert" className="col-span-full text-sm text-red-700">
      {error}
    </p>
  );
  return (
    <li
      className={
        "grid grid-cols-2 items-center gap-3 p-4 wrap-anywhere sm:px-6 lg:py-5 " +
        columns
      }
    >
      <h3 className="font-semibold">{session.title}</h3>
      <p>
        <span className="block text-xs text-slate-500 lg:sr-only">Client </span>
        {session.clientName}
      </p>
      <p>
        <span className="block text-xs text-slate-500 lg:sr-only">
          Trainer{" "}
        </span>
        {session.trainerName}
      </p>
      <time dateTime={session.startsAt}>
        {date.format(start)}
        <span className="block text-sm text-slate-600">
          {time.format(start)}
        </span>
      </time>
      <p>{session.durationMinutes} min</p>
      <select
        aria-label={"Status for " + session.title}
        value={session.status}
        disabled={busy}
        onChange={(e) => update(e.target.value)}
        className={
          "col-start-2 row-start-1 h-9 w-full max-w-32 justify-self-end rounded-full px-2 text-xs font-semibold lg:col-auto lg:row-auto " +
          colors[session.status]
        }
      >
        {sessionStatuses.map((status) => (
          <option key={status} className="bg-white text-black">
            {status}
          </option>
        ))}
      </select>
      <div className="col-span-2 flex justify-between gap-1 lg:col-span-1">
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          aria-label={"View " + session.title}
          title="View details"
          onClick={() =>
            run(async () => setDetails(await requestApi<SessionDetails>(path)))
          }
        >
          <Eye />
          <span className="lg:hidden">View</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          aria-label={"Edit " + session.title}
          title="Edit"
          onClick={() => onEdit(session)}
        >
          <Pencil />
          <span className="lg:hidden">Edit</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          className="text-red-700"
          aria-label={"Delete " + session.title}
          title="Delete"
          onClick={() => {
            setError("");
            setConfirm(true);
          }}
        >
          <Trash2 />
          <span className="lg:hidden">Delete</span>
        </Button>
      </div>
      {!confirm && warning}
      {details && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setDetails(null);
          }}
        >
          <DialogContent className="max-h-[90dvh] overflow-y-auto wrap-anywhere">
            <DialogTitle className="pr-7">{details.title}</DialogTitle>
            <DialogDescription>Session details</DialogDescription>
            <dl className="grid gap-3">
              {[
                ["Client", details.clientName],
                ["Client mobile", details.clientMobileNumber],
                ["Trainer", details.trainerName],
                ["Trainer mobile", details.trainerMobileNumber],
                ["Starts", new Date(details.startsAt).toLocaleString()],
                ["Duration", details.durationMinutes + " min"],
                ["Status", details.status],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </DialogContent>
        </Dialog>
      )}
      {confirm && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open && !busy) {
              setConfirm(false);
              setError("");
            }
          }}
        >
          <AlertDialogContent className="wrap-anywhere">
            <AlertDialogTitle>Delete session?</AlertDialogTitle>
            <AlertDialogDescription>
              Delete {session.title} for {session.clientName} on{" "}
              {start.toLocaleString()}? This cannot be undone.
            </AlertDialogDescription>
            {warning}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
              <Button variant="destructive" disabled={busy} onClick={remove}>
                {busy ? "Deleting..." : "Delete session"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </li>
  );
}
