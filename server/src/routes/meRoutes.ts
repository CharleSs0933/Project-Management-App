import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { listMyTickets } from "../services/ticketService";

const router = Router();

router.get("/tickets", asyncHandler(async (req, res) => {
  res.json(await listMyTickets(req.user!.id));
}));

export default router;
