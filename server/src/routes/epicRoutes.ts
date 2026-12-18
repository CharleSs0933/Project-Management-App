import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { listEpics } from "../services/ticketService";

const router = Router();

router.get("/", asyncHandler(async (_req, res) => {
  res.json(await listEpics());
}));

export default router;
