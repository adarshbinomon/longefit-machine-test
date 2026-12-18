"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { PersonDialog } from "./person-dialog";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiUrl } from "@/services/api";
import { sessionStatuses, type Person, type Session } from "@/types/session";

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a session title.")
    .max(200, "Use 200 characters or fewer."),
  clientId: z.string().min(1, "Choose a client."),
  trainerId: z.string().min(1, "Choose a trainer."),
  startsAt: z
    .string()
    .refine(
      (value) => Number.isFinite(Date.parse(value)),
      "Choose a date and time.",
    ),
  durationMinutes: z
    .int32({ error: "Enter a whole number of minutes." })
    .positive("Enter at least one minute."),
  status: z.enum(sessionStatuses),
});
type Values = z.infer<typeof schema>;
type People = { clientId: Person[]; trainerId: Person[] };
type Props = { session?: Session; onClose: () => void; onSaved: () => void };

function localTime(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

const selectStyle =
  "block w-full min-w-0 truncate rounded-lg border bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-emerald-700";

export function SessionDialog({ session, onClose, onSaved }: Props) {
  const [people, setPeople] = useState<People | null>(null);
  const [adding, setAdding] = useState<keyof People | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const {
    register,
    control,
    setValue,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: session?.title ?? "",
      clientId: session ? String(session.clientId) : "",
      trainerId: session ? String(session.trainerId) : "",
      startsAt: session ? localTime(session.startsAt) : "",
      durationMinutes: session?.durationMinutes ?? 60,
      status: session?.status ?? "Scheduled",
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    async function load(resource: string): Promise<Person[]> {
      const response = await fetch(apiUrl + "/" + resource, {
        cache: "no-store",
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(12000),
        ]),
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!Array.isArray(result)) throw new Error();
      return result;
    }
    Promise.all([load("clients"), load("trainers")])
      .then(([clientId, trainerId]) => {
        if (!controller.signal.aborted) setPeople({ clientId, trainerId });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  async function save(values: Values) {
    const payload = {
      ...values,
      clientId: Number(values.clientId),
      trainerId: Number(values.trainerId),
      startsAt:
        session && values.startsAt === localTime(session.startsAt)
          ? session.startsAt
          : new Date(values.startsAt).toISOString(),
    };
    try {
      const response = await fetch(
        apiUrl + "/sessions" + (session ? "/" + session.id : ""),
        {
          method: session ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(15000),
        },
      );
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setError("root", {
          message:
            result?.error?.message ??
            "Could not save this session. Please try again.",
        });
        return;
      }
    } catch {
      setError("root", {
        message:
          "Could not confirm the save. Refresh the session list before trying again.",
      });
      return;
    }
    toast.success(session ? "Session updated" : "Session created");
    onSaved();
    onClose();
  }

  function field(name: keyof Values) {
    return {
      id: name,
      "aria-invalid": !!errors[name],
      "aria-describedby": errors[name] ? name + "-error" : undefined,
    };
  }
  function feedback(name: keyof Values) {
    return (
      errors[name] && (
        <p role="alert" id={name + "-error"} className="text-sm text-red-700">
          {errors[name].message}
        </p>
      )
    );
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!isSubmitting}
        className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto p-5 sm:max-w-lg sm:p-6"
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            {session ? "Edit session" : "Create session"}
          </DialogTitle>
          <DialogDescription>
            All fields are required. Times are shown in your local time zone.
          </DialogDescription>
        </DialogHeader>
        {failed ? (
          <div className="space-y-3">
            <p role="alert">Could not load clients and trainers.</p>
            <Button
              onClick={() => {
                setFailed(false);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </Button>
          </div>
        ) : !people ? (
          <p role="status">Loading clients and trainers…</p>
        ) : (
          <form noValidate onSubmit={handleSubmit(save)}>
            <fieldset
              disabled={isSubmitting}
              className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4"
            >
              <div className="space-y-2">
                <Label htmlFor="title">Session title</Label>
                <Input
                  {...field("title")}
                  {...register("title")}
                  placeholder="e.g. Strength training"
                />
                {feedback("title")}
              </div>
              {(["clientId", "trainerId"] as const).map((name) => {
                const label = name === "clientId" ? "Client" : "Trainer";
                return (
                  <div className="min-w-0 space-y-2" key={name}>
                    <div className="flex items-center justify-between">
                      <Label htmlFor={name}>{label}</Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="link"
                        onClick={() => setAdding(name)}
                      >
                        Create {label.toLowerCase()}
                      </Button>
                    </div>
                    <Controller
                      name={name}
                      control={control}
                      render={({ field: binding }) => (
                        <select
                          {...field(name)}
                          {...binding}
                          className={selectStyle}
                        >
                          <option value="">
                            Choose a {label.toLowerCase()}
                          </option>
                          {people[name].map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.name} — {person.mobileNumber}
                            </option>
                          ))}
                        </select>
                      )}
                    />
                    {feedback(name)}
                  </div>
                );
              })}
              <div className="space-y-2">
                <Label htmlFor="startsAt">Date and time</Label>
                <Input
                  type="datetime-local"
                  {...field("startsAt")}
                  {...register("startsAt")}
                />
                {feedback("startsAt")}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="durationMinutes">Duration (minutes)</Label>
                  <Input
                    type="number"
                    min={1}
                    {...field("durationMinutes")}
                    {...register("durationMinutes", { valueAsNumber: true })}
                  />
                  {feedback("durationMinutes")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <select
                    {...field("status")}
                    {...register("status")}
                    className={selectStyle}
                  >
                    {sessionStatuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                  {feedback("status")}
                </div>
              </div>
              {errors.root && (
                <p role="alert" className="text-red-700">
                  {errors.root.message}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#103b33] text-white hover:bg-emerald-900"
                >
                  {isSubmitting
                    ? "Saving…"
                    : session
                      ? "Save changes"
                      : "Create session"}
                </Button>
              </div>
            </fieldset>
          </form>
        )}
        {adding && people && (
          <PersonDialog
            role={adding === "clientId" ? "client" : "trainer"}
            onClose={() => setAdding(null)}
            onCreated={(person) => {
              setPeople({ ...people, [adding]: [...people[adding], person] });
              setValue(adding, String(person.id), {
                shouldValidate: true,
                shouldDirty: true,
              });
              setAdding(null);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
