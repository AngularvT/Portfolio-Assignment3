import { Prisma } from "@prisma/client";
import { prisma } from "./db";

export type SavedResourceView = {
  id: number;
  resourceId: number;
  title: string;
  link: string;
  category: string;
  note: string | null;
  savedAt: string;
};

function parseId(id: string): number | null {
  const parsed = Number(id);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function getSavedResources(listId: string): Promise<SavedResourceView[]> {
  const items = await prisma.savedResource.findMany({
    where: { listId },
    orderBy: { createdAt: "desc" },
    include: { resource: { include: { category: true } } },
  });
  return items.map((item) => ({
    id: item.id,
    resourceId: item.resourceId,
    title: item.resource.title,
    link: item.resource.link,
    category: item.resource.category.name,
    note: item.note,
    savedAt: item.createdAt.toISOString(),
  }));
}

export type SaveResult =
  | { ok: true; item: SavedResourceView }
  | { ok: false; reason: "not-found" | "duplicate" };

export async function saveResourceToList(
  listId: string,
  resourceId: number,
): Promise<SaveResult> {
  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
  });
  if (!resource) {
    return { ok: false, reason: "not-found" };
  }
  try {
    const created = await prisma.savedResource.create({
      data: { listId, resourceId },
      include: { resource: { include: { category: true } } },
    });
    return {
      ok: true,
      item: {
        id: created.id,
        resourceId: created.resourceId,
        title: created.resource.title,
        link: created.resource.link,
        category: created.resource.category.name,
        note: created.note,
        savedAt: created.createdAt.toISOString(),
      },
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { ok: false, reason: "duplicate" };
    }
    throw error;
  }
}

export async function updateSavedResourceNote(
  listId: string,
  id: string,
  note: string | null,
): Promise<SavedResourceView | undefined> {
  const parsed = parseId(id);
  if (!parsed) {
    return undefined;
  }
  const existing = await prisma.savedResource.findFirst({
    where: { id: parsed, listId },
  });
  if (!existing) {
    return undefined;
  }
  const updated = await prisma.savedResource.update({
    where: { id: parsed },
    data: { note },
    include: { resource: { include: { category: true } } },
  });
  return {
    id: updated.id,
    resourceId: updated.resourceId,
    title: updated.resource.title,
    link: updated.resource.link,
    category: updated.resource.category.name,
    note: updated.note,
    savedAt: updated.createdAt.toISOString(),
  };
}

export async function removeSavedResource(
  listId: string,
  id: string,
): Promise<boolean> {
  const parsed = parseId(id);
  if (!parsed) {
    return false;
  }
  const existing = await prisma.savedResource.findFirst({
    where: { id: parsed, listId },
  });
  if (!existing) {
    return false;
  }
  await prisma.savedResource.delete({ where: { id: parsed } });
  return true;
}
