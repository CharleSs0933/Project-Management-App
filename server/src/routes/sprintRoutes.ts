import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import {
  completeSprint,
  createSprint,
  deleteSprint,
  getActiveProgress,
  getActiveSprint,
  listSprints,
  startSprint,
  updateSprint,
} from "../services/sprintService";

const router = Router();

router.get("/", asyncHandler(async (req, res) => {
  res.json(await listSprints(req.query.state));
}));

router.get("/active/progress", asyncHandler(async (_req, res) => {
  res.json(await getActiveProgress());
}));

router.get("/active", asyncHandler(async (_req, res) => {
  res.json(await getActiveSprint());
}));

router.post("/", asyncHandler(async (req, res) => {
  res.status(201).json(await createSprint(req.body ?? {}));
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  res.json(await updateSprint(req.params.id, req.body ?? {}));
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await deleteSprint(req.params.id, req.user!);
  res.status(204).end();
}));

router.post("/:id/start", asyncHandler(async (req, res) => {
  res.json(await startSprint(req.params.id));
}));

router.post("/:id/complete", asyncHandler(async (req, res) => {
  res.json(await completeSprint(req.params.id, req.body?.moveTo, req.user!));
}));

export default router;
