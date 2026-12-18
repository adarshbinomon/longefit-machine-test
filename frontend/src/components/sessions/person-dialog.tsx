import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestApi } from "@/services/api";
import type { Person } from "@/types/session";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(100, "Use 100 characters or fewer."),
  mobileNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[ ()-]/g, "").replace(/^\+91/, ""))
    .pipe(z.string().regex(/^\d{10}$/, "Enter a 10-digit mobile number.")),
});

export function PersonDialog({
  role,
  onClose,
  onCreated,
}: {
  role: "client" | "trainer";
  onClose: () => void;
  onCreated: (person: Person) => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });
  const save = handleSubmit(async (data) => {
    try {
      onCreated(await requestApi<Person>("/" + role + "s", "POST", data));
    } catch (error) {
      setError("root", { message: (error as Error).message });
    }
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent showCloseButton={!isSubmitting}>
        <DialogHeader>
          <DialogTitle>Create {role}</DialogTitle>
          <DialogDescription>
            Enter the {role}’s name and mobile number to make them available for
            sessions.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid gap-3" noValidate>
          <Label htmlFor="person-name">Name</Label>
          <Input id="person-name" {...register("name")} autoComplete="off" />
          <Label htmlFor="person-mobile">Mobile number</Label>
          <Input
            id="person-mobile"
            type="tel"
            {...register("mobileNumber")}
            autoComplete="off"
          />
          {Object.entries(errors).map(([key, error]) => (
            <p key={key} role="alert" className="text-red-700">
              {error.message}
            </p>
          ))}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Create " + role}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
