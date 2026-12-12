import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { slugifyTitle } from "./slug";

export type StoredResource = {
  id: number;
  title: string;
  link: string;
  category: string;
  createdAt: string;
  updatedAt: string;
};

function toStoredResource(resource: {
  id: number;
  title: string;
  link: string;
  createdAt: Date;
  updatedAt: Date;
  category: { name: string };
}): StoredResource {
  return {
    id: resource.id,
    title: resource.title,
    link: resource.link,
    category: resource.category.name,
    createdAt: resource.createdAt.toISOString(),
    updatedAt: resource.updatedAt.toISOString(),
  };
}

function parseId(id: string): number | null {
  const parsed = Number(id);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function readResources(): Promise<StoredResource[]> {
  const resources = await prisma.resource.findMany({
    orderBy: { createdAt: "desc" },
    include: { category: true },
  });
  return resources.map(toStoredResource);
}

export async function getResourceById(id: string): Promise<StoredResource | undefined> {
  const parsed = parseId(id);
  if (!parsed) {
    return undefined;
  }
  const resource = await prisma.resource.findUnique({
    where: { id: parsed },
    include: { category: true },
  });
  return resource ? toStoredResource(resource) : undefined;
}

export async function addResource(fields: {
  title: string;
  link: string;
  category: string;
}): Promise<StoredResource> {
  const resource = await prisma.$transaction(async (tx) => {
    const category = await tx.category.upsert({
      where: { name: fields.category },
      update: {},
      create: { name: fields.category, slug: slugifyTitle(fields.category) },
    });
    return tx.resource.create({
      data: {
        title: fields.title,
        link: fields.link,
        categoryId: category.id,
      },
      include: { category: true },
    });
  });
  return toStoredResource(resource);
}

export async function updateResource(
  id: string,
  changes: Partial<{ title: string; link: string; category: string }>,
): Promise<StoredResource | undefined> {
  const parsed = parseId(id);
  if (!parsed) {
    return undefined;
  }
  try {
    const resource = await prisma.$transaction(async (tx) => {
      const existing = await tx.resource.findUnique({
        where: { id: parsed },
      });
      if (!existing) {
        return null;
      }
      let categoryId = existing.categoryId;
      if (changes.category !== undefined) {
        const category = await tx.category.upsert({
          where: { name: changes.category },
          update: {},
          create: {
            name: changes.category,
            slug: slugifyTitle(changes.category),
          },
        });
        categoryId = category.id;
      }
      return tx.resource.update({
        where: { id: parsed },
        data: {
          title: changes.title,
          link: changes.link,
          categoryId,
        },
        include: { category: true },
      });
    });
    return resource ? toStoredResource(resource) : undefined;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return undefined;
    }
    throw error;
  }
}

export async function deleteResource(id: string): Promise<boolean> {
  const parsed = parseId(id);
  if (!parsed) {
    return false;
  }
  try {
    await prisma.resource.delete({ where: { id: parsed } });
    return true;
  } catch {
    return false;
  }
}
