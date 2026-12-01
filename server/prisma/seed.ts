import { pathToFileURL } from 'node:url';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

export async function seedDemo(prisma: PrismaClient) {
  const passwordHash = await bcrypt.hash('123456', 12);
  const user = await prisma.user.upsert({
    where: { email: 'demo@serena.app' },
    update: {
      name: 'Serena Demo',
      emailVerified: true,
      passwordHash,
      points: 385,
      streak: 7,
      breathingSessions: 3,
      termsAcceptedAt: new Date(),
      sessionVersion: { increment: 1 },
    },
    create: {
      name: 'Serena Demo',
      email: 'demo@serena.app',
      emailVerified: true,
      passwordHash,
      points: 385,
      streak: 7,
      breathingSessions: 3,
      termsAcceptedAt: new Date(),
    },
  });

  await prisma.task.deleteMany({
    where: {
      userId: user.id,
      title: { in: ['Tomar medicação', 'Exercício de respiração', 'Planejar semana'] },
    },
  });
  await prisma.task.createMany({
    data: [
      { id: 'demo-task-medication', userId: user.id, title: 'Tomar medicação', description: 'Lembrar no café da manhã', points: 10, difficulty: 'easy', completed: true, completedAt: new Date(), category: 'saúde' },
      { id: 'demo-task-breathing', userId: user.id, title: 'Exercício de respiração', points: 25, difficulty: 'medium', completed: false, category: 'bem-estar' },
      { id: 'demo-task-planning', userId: user.id, title: 'Planejar semana', points: 50, difficulty: 'hard', completed: false, category: 'organização' },
    ],
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const prisma = new PrismaClient();
  seedDemo(prisma)
    .finally(async () => {
      await prisma.$disconnect();
    });
}
