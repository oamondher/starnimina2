const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.$executeRawUnsafe("ALTER TABLE Registration ADD COLUMN certificateBg TEXT DEFAULT 'default'")
  .then(() => console.log('Column added'))
  .catch(e => console.log(e.message))
  .finally(() => p.$disconnect());
