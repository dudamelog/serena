import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('123456', 12);
  const user = await prisma.user.upsert({
    where: { email: 'demo@serena.app' },
    update: {
      termsAcceptedAt: new Date(),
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

  await prisma.task.createMany({
    data: [
      { userId: user.id, title: 'Tomar medicação', description: 'Lembrar no café da manhã', points: 10, difficulty: 'easy', completed: true, completedAt: new Date(), category: 'saúde' },
      { userId: user.id, title: 'Exercício de respiração', points: 25, difficulty: 'medium', completed: false, category: 'bem-estar' },
      { userId: user.id, title: 'Planejar semana', points: 50, difficulty: 'hard', completed: false, category: 'organização' },
    ],
    skipDuplicates: true,
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });
