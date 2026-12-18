import { Router } from "express";
import { createTrainer, listTrainers } from "../controllers/trainer.controller";
import { validate } from "../middlewares/validate";
import { createTrainerSchema } from "../validators/trainer.validator";

export const trainerRouter = Router();

trainerRouter.get("/", listTrainers);
trainerRouter.post("/", validate(createTrainerSchema), createTrainer);
