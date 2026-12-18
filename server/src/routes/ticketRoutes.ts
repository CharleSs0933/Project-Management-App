import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import {
  createTicket,
  deleteTicket,
  getTicketDetail,
  listActivities,
  updateTicket,
} from "../services/ticketService";

const router = Router();

router.post("/", asyncHandler(async (req, res) => {
  res.status(201).json(await createTicket(req.body ?? {}, req.user!));
}));

router.get("/:key", asyncHandler(async (req, res) => {
  res.json(await getTicketDetail(req.params.key));
}));

router.patch("/:key", asyncHandler(async (req, res) => {
  res.json(await updateTicket(req.params.key, req.body ?? {}, req.user!));
}));

router.delete("/:key", asyncHandler(async (req, res) => {
  await deleteTicket(req.params.key, req.user!);
  res.status(204).end();
}));

router.get("/:key/activities", asyncHandler(async (req, res) => {
  res.json(await listActivities(req.params.key));
}));

export default router;
