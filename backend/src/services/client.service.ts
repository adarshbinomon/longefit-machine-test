import { insertClient, findClients } from "../repositories/client.repository";
import type { CreateClientInput } from "../validators/client.validator";
import { AppError } from "../middlewares/error-handler";

export async function createClient(input: CreateClientInput) {
  const record = await insertClient(input.name, input.mobileNumber);
  if (!record)
    throw new AppError(409, "A client with this mobile number already exists");
  return record;
}

export function listClients() {
  return findClients();
}
