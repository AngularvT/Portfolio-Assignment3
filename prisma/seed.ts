import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const categories = [
  { name: "Web Development", slug: "web-development" },
  { name: "Databases", slug: "databases" },
  { name: "Cloud & DevOps", slug: "cloud-devops" },
];

const resources = [
  {
    title: "Next.js App Router Documentation",
    link: "https://nextjs.org/docs/app",
    description: "Official docs for the App Router: layouts, routing, and server components.",
    categorySlug: "web-development",
  },
  {
    title: "React Documentation",
    link: "https://react.dev/learn",
    description: "Learn React from the official guide, including hooks and state management.",
    categorySlug: "web-development",
  },
  {
    title: "MDN JavaScript Reference",
    link: "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
    description: "Comprehensive reference for the JavaScript language and built-in objects.",
    categorySlug: "web-development",
  },
  {
    title: "Prisma ORM Documentation",
    link: "https://www.prisma.io/docs",
    description: "Guides for schema design, migrations, and querying with the Prisma Client.",
    categorySlug: "databases",
  },
  {
    title: "PostgreSQL Tutorial",
    link: "https://www.postgresqltutorial.com/",
    description: "Hands-on PostgreSQL tutorial covering SQL basics through advanced features.",
    categorySlug: "databases",
  },
  {
    title: "Docker Get Started Guide",
    link: "https://docs.docker.com/get-started/",
    description: "Official Docker walkthrough: images, containers, and Docker Compose.",
    categorySlug: "cloud-devops",
  },
  {
    title: "GitHub Actions Documentation",
    link: "https://docs.github.com/en/actions",
    description: "Automate builds, tests, and deployments with GitHub Actions workflows.",
    categorySlug: "cloud-devops",
  },
];

const DEMO_LIST_ID = "seed-demo-learning-list";

const savedItems = [
  {
    resourceLink: "https://nextjs.org/docs/app",
    note: "Re-read the routing sections before building the final project.",
  },
  {
    resourceLink: "https://www.prisma.io/docs",
    note: "Follow the schema-design guide for Assignment 3.",
  },
  {
    resourceLink: "https://docs.docker.com/get-started/",
    note: null,
  },
];

async function main() {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }

  for (const resource of resources) {
    const { categorySlug, ...data } = resource;
    const category = await prisma.category.findUniqueOrThrow({
      where: { slug: categorySlug },
    });
    await prisma.resource.upsert({
      where: { link: resource.link },
      update: {},
      create: { ...data, categoryId: category.id },
    });
  }

  for (const item of savedItems) {
    const resource = await prisma.resource.findUniqueOrThrow({
      where: { link: item.resourceLink },
    });
    await prisma.savedResource.upsert({
      where: {
        listId_resourceId: {
          listId: DEMO_LIST_ID,
          resourceId: resource.id,
        },
      },
      update: {},
      create: {
        listId: DEMO_LIST_ID,
        resourceId: resource.id,
        note: item.note,
      },
    });
  }

  const counts = {
    categories: await prisma.category.count(),
    resources: await prisma.resource.count(),
    savedResources: await prisma.savedResource.count(),
  };
  console.log(`Seed complete: ${JSON.stringify(counts)}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
