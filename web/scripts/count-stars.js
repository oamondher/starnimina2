const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
p.star.count().then(c => { console.log("Total stars:", c); return p.$disconnect(); }).then(() => process.exit(0));
