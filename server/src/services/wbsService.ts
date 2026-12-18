import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { bad, idParam, optId, optString, reqString } from "../lib/validate";
import { buildTree, descendantIds, flatten, type TreeNode } from "../domain/wbsTree";
import { toUserRef, type UserRef } from "../dto/user";
import { ticketInclude, toTicketDTO, type TicketDTO } from "../dto/ticket";
import type { Tx } from "../lib/tx";
import { getProject } from "./projectService";
import { findTicketByKey } from "./ticketService";
import { formatTicketKey, parseTicketKey } from "../domain/ticketKey";
import { toCsv } from "../domain/csv";

export type WbsNodeDTO = {
  id: number;
  parentId: number | null;
  position: number;
  code: string;
  name: string;
  owner: UserRef | null;
  estimate: number | null;
  progress: { done: number; total: number };
  children: WbsNodeDTO[];
};
export type WbsNodeDetailDTO = WbsNodeDTO & { description: string | null; tickets: TicketDTO[] };

const nodeInclude = {
  owner: true,
  links: { where: { ticket: { deletedAt: null } }, include: { ticket: { select: { status: true } } } },
} satisfies Prisma.WbsNodeInclude;
type NodeRow = Prisma.WbsNodeGetPayload<{ include: typeof nodeInclude }>;

const CYCLE = "Không thể chuyển node vào chính nó hoặc node con";

function toDTO(n: TreeNode<NodeRow>): WbsNodeDTO {
  return {
    id: n.id,
    parentId: n.parentId,
    position: n.position,
    code: n.code,
    name: n.name,
    owner: n.owner ? toUserRef(n.owner) : null,
    estimate: n.estimate === null ? null : Number(n.estimate),
    progress: { done: n.links.filter((l) => l.ticket.status === "DONE").length, total: n.links.length },
    children: n.children.map(toDTO),
  };
}

async function loadTree(): Promise<TreeNode<NodeRow>[]> {
  const project = await getProject();
  const rows = await prisma.wbsNode.findMany({ where: { projectId: project.id }, include: nodeInclude });
  return buildTree(rows);
}

export async function getWbsTree(): Promise<WbsNodeDTO[]> {
  return (await loadTree()).map(toDTO);
}

async function findTreeNode(id: number): Promise<TreeNode<NodeRow>> {
  const node = flatten(await loadTree()).find((n) => n.id === id);
  if (!node) throw new AppError(404, "Không tìm thấy");
  return node;
}

export async function getWbsNode(rawId: unknown): Promise<WbsNodeDetailDTO> {
  const node = await findTreeNode(idParam(rawId));
  const project = await getProject();
  const links = await prisma.wbsLink.findMany({
    where: { wbsNodeId: node.id, ticket: { deletedAt: null } },
    include: { ticket: { include: ticketInclude } },
    orderBy: { ticket: { number: "asc" } },
  });
  return {
    ...toDTO(node),
    description: node.description,
    tickets: links.map((l) => toTicketDTO(l.ticket, project.key)),
  };
}

function optEstimate(v: unknown): Prisma.Decimal | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 999999) bad("Ước lượng không hợp lệ");
  return new Prisma.Decimal(Math.round(n * 100) / 100);
}

async function assertOwner(ownerId: number | null | undefined): Promise<void> {
  if (ownerId == null) return;
  const u = await prisma.user.findUnique({ where: { id: ownerId } });
  if (!u) bad("Người phụ trách không tồn tại");
}

export async function createWbsNode(input: Record<string, unknown>): Promise<WbsNodeDTO> {
  const project = await getProject();
  const name = reqString(input.name, "Tên", 200);
  const description = optString(input.description, "Mô tả") ?? null;
  const ownerId = optId(input.ownerId, "Người phụ trách") ?? null;
  const estimate = optEstimate(input.estimate) ?? null;
  const parentId = optId(input.parentId, "Node cha") ?? null;
  await assertOwner(ownerId);
  const id = await prisma.$transaction(async (tx) => {
    await lockProject(tx, project.id);
    if (parentId !== null) {
      const parent = await tx.wbsNode.findFirst({ where: { id: parentId, projectId: project.id } });
      if (!parent) bad("Node cha không tồn tại");
    }
    const position = await tx.wbsNode.count({ where: { projectId: project.id, parentId } });
    const created = await tx.wbsNode.create({
      data: { projectId: project.id, parentId, position, name, description, ownerId, estimate },
    });
    return created.id;
  });
  return toDTO(await findTreeNode(id));
}

export async function updateWbsNode(rawId: unknown, input: Record<string, unknown>): Promise<WbsNodeDTO> {
  const id = idParam(rawId);
  await findTreeNode(id);
  const data: Prisma.WbsNodeUncheckedUpdateInput = {};
  if (input.name !== undefined) data.name = reqString(input.name, "Tên", 200);
  const description = optString(input.description, "Mô tả");
  if (description !== undefined) data.description = description;
  const ownerId = optId(input.ownerId, "Người phụ trách");
  if (ownerId !== undefined) {
    await assertOwner(ownerId);
    data.ownerId = ownerId;
  }
  const estimate = optEstimate(input.estimate);
  if (estimate !== undefined) data.estimate = estimate;
  await prisma.wbsNode.update({ where: { id }, data });
  return toDTO(await findTreeNode(id));
}

/** Khóa dòng Project để các thao tác đổi thứ tự WBS chạy tuần tự. */
async function lockProject(tx: Tx, projectId: number): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "Project" WHERE id = ${projectId} FOR UPDATE`;
}

async function renumber(tx: Tx, ids: number[]): Promise<void> {
  for (let i = 0; i < ids.length; i++) {
    await tx.wbsNode.update({ where: { id: ids[i] }, data: { position: i } });
  }
}

const siblingIds = (rows: { id: number; parentId: number | null; position: number }[], parentId: number | null) =>
  rows
    .filter((r) => r.parentId === parentId)
    .sort((a, b) => a.position - b.position || a.id - b.id)
    .map((r) => r.id);

export async function moveWbsNode(rawId: unknown, input: Record<string, unknown>): Promise<WbsNodeDTO[]> {
  const id = idParam(rawId);
  const parentId = input.parentId === null || input.parentId === undefined ? null : optId(input.parentId, "Node cha")!;
  const rawPos = Number(input.position);
  if (!Number.isFinite(rawPos)) bad("Vị trí không hợp lệ");
  const project = await getProject();
  await prisma.$transaction(async (tx) => {
    await lockProject(tx, project.id);
    const rows = await tx.wbsNode.findMany({
      where: { projectId: project.id },
      select: { id: true, parentId: true, position: true },
    });
    const node = rows.find((r) => r.id === id);
    if (!node) throw new AppError(404, "Không tìm thấy");
    if (parentId !== null) {
      if (!rows.some((r) => r.id === parentId)) bad("Node cha không tồn tại");
      if (parentId === id || descendantIds(rows, id).includes(parentId)) bad(CYCLE);
    }
    const oldSiblings = siblingIds(rows, node.parentId).filter((x) => x !== id);
    const newSiblings = node.parentId === parentId ? oldSiblings : siblingIds(rows, parentId);
    const pos = Math.min(Math.max(Math.trunc(rawPos), 0), newSiblings.length);
    newSiblings.splice(pos, 0, id);
    if (node.parentId !== parentId) {
      await tx.wbsNode.update({ where: { id }, data: { parentId } });
      await renumber(tx, oldSiblings);
    }
    await renumber(tx, newSiblings);
  });
  return getWbsTree();
}

export async function deleteWbsNode(rawId: unknown): Promise<{ deletedCount: number }> {
  const id = idParam(rawId);
  const project = await getProject();
  return prisma.$transaction(async (tx) => {
    await lockProject(tx, project.id);
    const rows = await tx.wbsNode.findMany({
      where: { projectId: project.id },
      select: { id: true, parentId: true, position: true },
    });
    const node = rows.find((r) => r.id === id);
    if (!node) throw new AppError(404, "Không tìm thấy");
    const ids = [id, ...descendantIds(rows, id)];
    await tx.wbsNode.deleteMany({ where: { id: { in: ids } } });
    await renumber(tx, siblingIds(rows, node.parentId).filter((x) => x !== id));
    return { deletedCount: ids.length };
  });
}

export async function linkTicket(rawId: unknown, input: Record<string, unknown>): Promise<void> {
  const node = await findTreeNode(idParam(rawId));
  const ticket = await findTicketByKey(prisma, reqString(input.ticketKey, "Mã ticket", 30));
  await prisma.wbsLink.upsert({
    where: { wbsNodeId_ticketId: { wbsNodeId: node.id, ticketId: ticket.id } },
    create: { wbsNodeId: node.id, ticketId: ticket.id },
    update: {},
  });
}

/** Bỏ liên kết; vẫn cho phép với ticket đã xóa mềm để dọn dữ liệu. */
export async function unlinkTicket(rawId: unknown, ticketKey: string): Promise<void> {
  const node = await findTreeNode(idParam(rawId));
  const number = parseTicketKey(ticketKey);
  if (number === null) throw new AppError(404, "Không tìm thấy ticket");
  const project = await getProject();
  await prisma.wbsLink.deleteMany({
    where: { wbsNodeId: node.id, ticket: { projectId: project.id, number } },
  });
}

export async function listTicketWbs(ticketKey: string): Promise<{ id: number; code: string; name: string }[]> {
  const ticket = await findTicketByKey(prisma, ticketKey);
  const linked = new Set(
    (await prisma.wbsLink.findMany({ where: { ticketId: ticket.id }, select: { wbsNodeId: true } })).map(
      (l) => l.wbsNodeId,
    ),
  );
  return flatten(await loadTree())
    .filter((n) => linked.has(n.id))
    .map((n) => ({ id: n.id, code: n.code, name: n.name }));
}

export const WBS_CSV_HEADER = ["Mã", "Tên", "Người phụ trách", "Ước lượng (giờ)", "Ticket liên kết", "Tiến độ"];

export async function exportWbsCsv(): Promise<string> {
  const project = await getProject();
  const rows = await prisma.wbsNode.findMany({
    where: { projectId: project.id },
    include: {
      owner: true,
      links: {
        where: { ticket: { deletedAt: null } },
        include: { ticket: { select: { status: true, number: true } } },
      },
    },
  });
  const body = flatten(buildTree(rows)).map((n) => {
    const nums = n.links.map((l) => l.ticket.number).sort((a, b) => a - b);
    const done = n.links.filter((l) => l.ticket.status === "DONE").length;
    return [
      n.code,
      n.name,
      n.owner?.displayName ?? null,
      n.estimate === null ? null : Number(n.estimate),
      nums.map((x) => formatTicketKey(project.key, x)).join(", "),
      `${done}/${n.links.length}`,
    ];
  });
  return "\uFEFF" + toCsv([WBS_CSV_HEADER, ...body]);
}
