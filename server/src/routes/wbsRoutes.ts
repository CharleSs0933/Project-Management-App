import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import {
  createWbsNode,
  deleteWbsNode,
  exportWbsCsv,
  getWbsNode,
  getWbsTree,
  linkTicket,
  unlinkTicket,
  moveWbsNode,
  updateWbsNode,
} from "../services/wbsService";

const router = Router();

router.get("/", asyncHandler(async (_req, res) => {
  res.json(await getWbsTree());
}));

router.get("/export.csv", asyncHandler(async (_req, res) => {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="wbs.csv"');
  res.send(await exportWbsCsv());
}));

router.post("/", asyncHandler(async (req, res) => {
  res.status(201).json(await createWbsNode(req.body ?? {}));
}));

router.get("/:id", asyncHandler(async (req, res) => {
  res.json(await getWbsNode(req.params.id));
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  res.json(await updateWbsNode(req.params.id, req.body ?? {}));
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  res.json(await deleteWbsNode(req.params.id));
}));

router.post("/:id/move", asyncHandler(async (req, res) => {
  res.json(await moveWbsNode(req.params.id, req.body ?? {}));
}));

router.post("/:id/links", asyncHandler(async (req, res) => {
  await linkTicket(req.params.id, req.body ?? {});
  res.status(204).end();
}));

router.delete("/:id/links/:ticketKey", asyncHandler(async (req, res) => {
  await unlinkTicket(req.params.id, req.params.ticketKey);
  res.status(204).end();
}));

export default router;
