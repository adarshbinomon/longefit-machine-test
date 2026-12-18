import * as repo from "../repositories/session.repository";
import { AppError } from "../middlewares/error-handler";
import type { SessionInput } from "../validators/session.validator";

function required<T>(record: T | undefined) {
  if (!record) throw new AppError(404, "Session not found");
  return record;
}
async function withReferences<T>(operation: Promise<T>) {
  try {
    return await operation;
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23503"
    ) {
      throw new AppError(
        400,
        "The selected client or trainer could not be found. Please check both selections.",
      );
    }
    throw error;
  }
}
export const list = repo.list;
export async function create(input: SessionInput) {
  const session = await withReferences(repo.insert(input));
  if (!session) throw new Error("Missing inserted session");
  return session;
}
export async function get(id: number) {
  return required(await repo.find(id));
}
export async function replace(id: number, input: SessionInput) {
  return required(await withReferences(repo.replace(id, input)));
}
export async function setStatus(id: number, status: SessionInput["status"]) {
  return required(await repo.setStatus(id, status));
}
export async function remove(id: number) {
  required(await repo.remove(id));
}
