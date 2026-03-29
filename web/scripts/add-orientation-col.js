const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
p.$executeRawUnsafe("ALTER TABLE Registration ADD COLUMN certificateOrientation TEXT DEFAULT 'portrait'")
  .then(() => console.log("added"))
  .catch(e => console.log(e.message))
  .finally(() => p.$disconnect());
