import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { createTicket } from "../services/ticketService";

const router = Router();

router.post("/", asyncHandler(async (req, res) => {
  res.status(201).json(await createTicket(req.body ?? {}, req.user!));
}));

export default router;
