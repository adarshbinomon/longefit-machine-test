import type { RequestHandler } from "express";
import * as service from "../services/trainer.service";

export const createTrainer: RequestHandler = async (_req, res) => {
  const record = await service.createTrainer(res.locals.validated.body);
  res.status(201).json(record);
};

export const listTrainers: RequestHandler = async (_req, res) => {
  res.json(await service.listTrainers());
};
