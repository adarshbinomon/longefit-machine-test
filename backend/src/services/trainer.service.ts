import {
  insertTrainer,
  findTrainers,
} from "../repositories/trainer.repository";
import type { CreateTrainerInput } from "../validators/trainer.validator";
import { AppError } from "../middlewares/error-handler";

export async function createTrainer(input: CreateTrainerInput) {
  const record = await insertTrainer(input.name, input.mobileNumber);
  if (!record)
    throw new AppError(409, "A trainer with this mobile number already exists");
  return record;
}

export function listTrainers() {
  return findTrainers();
}
