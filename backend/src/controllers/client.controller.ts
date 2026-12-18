import type { RequestHandler } from "express";
import * as service from "../services/client.service";

export const createClient: RequestHandler = async (_req, res) => {
  const record = await service.createClient(res.locals.validated.body);
  res.status(201).json(record);
};

export const listClients: RequestHandler = async (_req, res) => {
  res.json(await service.listClients());
};
