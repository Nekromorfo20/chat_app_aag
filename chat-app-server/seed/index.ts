import { SERVER_CONFIG } from "../src/config/server-config";
import { prisma } from "../src/prisma/db";

const seedUsers = [
    {
        name: 'Juan Perez',
        email: 'juan@google.com',
        password: '123456',
    },
    {
        name: 'Maria Gomez',
        email: 'maria@google.com',
        password: '123456',
    },
    {
        name: 'Pedro Rodriguez',
        email: 'pedro@google.com',
        password: '123456',
    },
    {
        name: 'Ana Lopez',
        email: 'ana@google.com',
        password: '123456',
    },
    {
        name: 'Luis Martinez',
        email: 'luis@google.com',
        password: '123456',
    },
];

const main = async () => {
    console.log("Seeding database...");

    // Purgar BD
    await prisma.directMessage.deleteMany();
    await prisma.groupMessage.deleteMany();
    await prisma.group.deleteMany();
    await prisma.user.deleteMany();

    // Crear usuarios con contraseña hasheada
    const usersWithHashedPassword = seedUsers.map(user => ({
        ...user,
        password: Bun.password.hashSync(user.password)
    }));

    await prisma.user.createMany({
        data: usersWithHashedPassword
    });

    // Crear grupos por defecto
    await prisma.group.create({
        data: {
            name: SERVER_CONFIG.defaultChannelName
        }
    });

    console.log("Seeding database completed.");
}

main();