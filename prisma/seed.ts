import "dotenv/config";
import { prisma } from "../server/src/lib/prisma.js";
import { seedCategoriesAndBoards } from "../server/src/seed.js";

async function main() {
  await seedCategoriesAndBoards();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
