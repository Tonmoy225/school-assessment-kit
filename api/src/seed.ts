import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { db } from './db';

async function main() {
  if (await db.user.findUnique({ where: { email: 'admin@school.test' } })) {
    console.log('Already seeded');
    return;
  }
  const passwordHash = await bcrypt.hash('Pass1234', 10);
  const user = (name: string, email: string, role: 'ADMIN' | 'TEACHER' | 'STUDENT') => ({
    name, email, passwordHash, role,
  });

  await db.user.create({ data: user('Admin', 'admin@school.test', 'ADMIN') });
  const t1 = await db.user.create({ data: user('Teacher One', 'teacher1@school.test', 'TEACHER') });
  const t2 = await db.user.create({ data: user('Teacher Two', 'teacher2@school.test', 'TEACHER') });
  const cls = await db.schoolClass.create({ data: { name: 'Class 8' } });

  const names = ['Rahim', 'Karim', 'Sadia', 'Nusrat', 'Tanvir'];
  for (const [i, name] of names.entries()) {
    await db.student.create({
      data: {
        name,
        roll: i + 1,
        class: { connect: { id: cls.id } },
        user: { create: user(name, `student${i + 1}@school.test`, 'STUDENT') },
      },
    });
  }

  for (const [name, teacherId] of [['Bangla', t1.id], ['English', t1.id], ['Math', t2.id]] as const) {
    await db.subject.create({
      data: { name, teacherId, classId: cls.id, fullMarks: 100, passMarks: 33 },
    });
  }
  await db.exam.create({ data: { name: 'Final Exam 2026', classId: cls.id } });
  console.log('Seed done');
}

main().finally(() => db.$disconnect());
