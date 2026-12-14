const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    const email = process.env.EASYASSIGN_ADMIN_EMAIL?.trim();
    const password = process.env.EASYASSIGN_ADMIN_PASSWORD;

    if (!email || !password?.trim() || bcrypt.truncates(password)) {
        throw new Error('Set EASYASSIGN_ADMIN_EMAIL and a non-empty EASYASSIGN_ADMIN_PASSWORD of at most 72 bytes.');
    }

    const existing = await prisma.user.findUnique({ where: { email }, select: { role: true } });
    if (existing) {
        if (existing.role !== 'ADMIN') throw new Error('This email already belongs to a staff account.');
        console.log('An administrator already exists for this email.');
        return;
    }

    await prisma.user.create({
        data: {
            name: process.env.EASYASSIGN_ADMIN_NAME?.trim() || 'Administrator',
            email,
            password: await bcrypt.hash(password, 10),
            role: 'ADMIN'
        }
    });
    console.log('Administrator created.');
}

main()
    .catch(error => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
