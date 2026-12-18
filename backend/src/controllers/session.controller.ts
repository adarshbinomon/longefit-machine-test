import type { RequestHandler } from "express";
import * as service from "../services/session.service";
export const list: RequestHandler = async (_req, res) => {
  res.json(await service.list(res.locals.validated.query));
};
export const create: RequestHandler = async (_req, res) => {
  res.status(201).json(await service.create(res.locals.validated.body));
};
export const get: RequestHandler = async (_req, res) => {
  res.json(await service.get(res.locals.validated.params.id));
};
export const replace: RequestHandler = async (_req, res) => {
  const { params, body } = res.locals.validated;
  res.json(await service.replace(params.id, body));
};
export const setStatus: RequestHandler = async (_req, res) => {
  const { params, body } = res.locals.validated;
  res.json(await service.setStatus(params.id, body.status));
};
export const remove: RequestHandler = async (_req, res) => {
  await service.remove(res.locals.validated.params.id);
  res.status(204).end();
};
