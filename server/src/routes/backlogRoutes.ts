import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { getBacklog } from "../services/backlogService";

const router = Router();

router.get("/", asyncHandler(async (_req, res) => {
  res.json(await getBacklog());
}));

export default router;
