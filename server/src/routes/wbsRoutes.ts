import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import {
  createWbsNode,
  deleteWbsNode,
  getWbsNode,
  getWbsTree,
  moveWbsNode,
  updateWbsNode,
} from "../services/wbsService";

const router = Router();

router.get("/", asyncHandler(async (_req, res) => {
  res.json(await getWbsTree());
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

export default router;
