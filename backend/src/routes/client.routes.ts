import { Router } from "express";
import { createClient, listClients } from "../controllers/client.controller";
import { validate } from "../middlewares/validate";
import { createClientSchema } from "../validators/client.validator";

export const clientRouter = Router();

clientRouter.get("/", listClients);
clientRouter.post("/", validate(createClientSchema), createClient);
