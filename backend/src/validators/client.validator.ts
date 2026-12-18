import { z } from "zod";
import { mobileNumber } from "./mobile-number";
import { requiredText } from "./fields";

export const createClientSchema = z.object({
  body: z.object(
    { name: requiredText("Client name", 100), mobileNumber },
    { error: "Provide the client's name and mobile number." },
  ),
});

export type CreateClientInput = z.infer<typeof createClientSchema>["body"];
