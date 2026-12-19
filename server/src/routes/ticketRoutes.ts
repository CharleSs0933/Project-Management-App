import { Router } from "express";
import { asyncHandler } from "../lib/errors";
import { addComment, listComments } from "../services/commentService";
import { listTicketWbs } from "../services/wbsService";
import { addTicketAttachments } from "../services/attachmentService";
import { uploadImages } from "../lib/uploads";
import {
  createTicket,
  deleteTicket,
  getTicketDetail,
  listActivities,
  listTickets,
  moveTicket,
  parseTicketFilter,
  updateTicket,
} from "../services/ticketService";

const router = Router();

router.get("/", asyncHandler(async (req, res) => {
  res.json(await listTickets(parseTicketFilter(req.query as Record<string, unknown>)));
}));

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

router.post("/:key/move", asyncHandler(async (req, res) => {
  res.json(await moveTicket(req.params.key, req.body ?? {}, req.user!));
}));

router.get("/:key/comments", asyncHandler(async (req, res) => {
  res.json(await listComments(req.params.key));
}));

router.post("/:key/comments", asyncHandler(async (req, res) => {
  res.status(201).json(await addComment(req.params.key, req.body?.body, req.user!));
}));

router.post("/:key/attachments", uploadImages, asyncHandler(async (req, res) => {
  res.status(201).json(await addTicketAttachments(req.params.key, req.files as Express.Multer.File[] | undefined, req.user!));
}));

router.get("/:key/activities", asyncHandler(async (req, res) => {
  res.json(await listActivities(req.params.key));
}));

router.get("/:key/wbs", asyncHandler(async (req, res) => {
  res.json(await listTicketWbs(req.params.key));
}));

export default router;
