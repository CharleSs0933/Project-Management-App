import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { getProject, toProjectDTO, updateProject } from "../services/projectService";

const router = Router();

router.get("/", asyncHandler(async (_req, res) => {
  res.json(toProjectDTO(await getProject()));
}));

router.patch("/", asyncHandler(async (req, res) => {
  res.json(await updateProject(req.body ?? {}));
}));

export default router;
