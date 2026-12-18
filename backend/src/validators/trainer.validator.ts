import { z } from "zod";
import { mobileNumber } from "./mobile-number";
import { requiredText } from "./fields";

export const createTrainerSchema = z.object({
  body: z.object(
    { name: requiredText("Trainer name", 100), mobileNumber },
    { error: "Provide the trainer's name and mobile number." },
  ),
});

export type CreateTrainerInput = z.infer<typeof createTrainerSchema>["body"];
