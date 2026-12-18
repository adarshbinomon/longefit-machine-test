import { Router } from "express";
import * as controller from "../controllers/session.controller";
import * as schema from "../validators/session.validator";
import { validate } from "../middlewares/validate";
export const sessionRouter = Router();
sessionRouter.get("/", validate(schema.listSchema), controller.list);
sessionRouter.post("/", validate(schema.createSchema), controller.create);
sessionRouter.get("/:id", validate(schema.idSchema), controller.get);
sessionRouter.put("/:id", validate(schema.replaceSchema), controller.replace);
sessionRouter.patch(
  "/:id/status",
  validate(schema.statusSchema),
  controller.setStatus,
);
sessionRouter.delete("/:id", validate(schema.idSchema), controller.remove);
