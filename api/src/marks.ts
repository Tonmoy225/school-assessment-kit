import {
  BadRequestException, Body, ConflictException, Controller, ForbiddenException,
  Get, NotFoundException, Param, ParseIntPipe, Post, Put, Req,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsInt, IsOptional, ValidateNested } from 'class-validator';
import { db } from './db';
import { Roles } from './auth';
import {
  assignPositions, calculateResult, findMissingSubjects, isValidScore,
} from './results/grading';

export class MarkItem {
  @IsInt() studentId: number;
  @IsOptional() @IsInt() score?: number | null;
  @IsBoolean() absent: boolean;
}
export class SaveMarksDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => MarkItem)
  marks: MarkItem[];
  @IsBoolean() submit: boolean;
}

// Save ar publish eksathe hole jeno gondogol na hoy
export async function transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>) {
  try {
    return await db.$transaction(work, { isolationLevel: 'Serializable', timeout: 20000 });
  } catch (e: any) {
    if (e.code === 'P2034') throw new ConflictException('Please try again');
    throw e;
  }
}

// Exam, subject ar permission ek jaygay check
async function load(tx: Prisma.TransactionClient, examId: number, subjectId: number, teacherId: number) {
  const exam = await tx.exam.findUnique({ where: { id: examId } });
  const subject = await tx.subject.findUnique({ where: { id: subjectId } });
  if (!exam || !subject || exam.classId !== subject.classId) {
    throw new NotFoundException('Exam or subject not found');
  }
  if (subject.teacherId !== teacherId) {
    throw new ForbiddenException('This subject is not assigned to you');
  }
  const students = await tx.student.findMany({
    where: { classId: exam.classId }, orderBy: { roll: 'asc' },
  });
  return { exam, subject, students };
}

async function examData(tx: Prisma.TransactionClient, examId: number) {
  const exam = await tx.exam.findUnique({ where: { id: examId } });
  if (!exam) throw new NotFoundException('Exam not found');
  const students = await tx.student.findMany({ where: { classId: exam.classId } });
  const subjects = await tx.subject.findMany({ where: { classId: exam.classId } });
  const marks = await tx.mark.findMany({ where: { examId, submitted: true } });
  const missingIds = findMissingSubjects(
    students.map((s) => s.id), subjects.map((s) => s.id), marks,
  );
  const missing = subjects.filter((s) => missingIds.includes(s.id)).map((s) => s.name);
  return { exam, students, subjects, marks, missing };
}

const card = { student: true, exam: { include: { class: true } } };

@Controller()
export class MarksController {
  @Roles('TEACHER')
  @Get('my-subjects')
  mySubjects(@Req() req: any) {
    return db.subject.findMany({
      where: { teacherId: req.user.id },
      include: { class: { include: { exams: true } } },
    });
  }

  @Roles('TEACHER')
  @Get('exams/:examId/subjects/:subjectId/marks')
  async getMarks(
    @Param('examId', ParseIntPipe) examId: number,
    @Param('subjectId', ParseIntPipe) subjectId: number,
    @Req() req: any,
  ) {
    const { exam, subject, students } = await load(db, examId, subjectId, req.user.id);
    const marks = await db.mark.findMany({ where: { examId, subjectId } });
    return {
      published: exam.published,
      fullMarks: subject.fullMarks,
      rows: students.map((s) => {
        const m = marks.find((x) => x.studentId === s.id);
        return {
          studentId: s.id, roll: s.roll, name: s.name,
          score: m?.score ?? null, absent: m?.absent ?? false,
          submitted: m?.submitted ?? false,
        };
      }),
    };
  }

  @Roles('TEACHER')
  @Put('exams/:examId/subjects/:subjectId/marks')
  saveMarks(
    @Param('examId', ParseIntPipe) examId: number,
    @Param('subjectId', ParseIntPipe) subjectId: number,
    @Body() body: SaveMarksDto,
    @Req() req: any,
  ) {
    return transaction(async (tx) => {
      const { exam, subject, students } = await load(tx, examId, subjectId, req.user.id);
      if (exam.published) throw new ConflictException('Published marks are locked');

      for (const m of body.marks) {
        if (!students.some((s) => s.id === m.studentId)) {
          throw new BadRequestException('Student is not in this class');
        }
        if (!m.absent && m.score != null && !isValidScore(m.score, subject.fullMarks)) {
          throw new BadRequestException(`Marks must be between 0 and ${subject.fullMarks}`);
        }
      }
      const complete = students.every((s) =>
        body.marks.some((m) => m.studentId === s.id && (m.absent || m.score != null)),
      );
      if (body.submit && !complete) {
        throw new BadRequestException('Enter marks or Absent for every student');
      }

      for (const m of body.marks) {
        const data = {
          score: m.absent ? null : (m.score ?? null),
          absent: m.absent,
          submitted: body.submit,
        };
        const key = { examId, studentId: m.studentId, subjectId };
        await tx.mark.upsert({
          where: { examId_studentId_subjectId: key },
          create: { ...key, ...data },
          update: data,
        });
      }
      return { message: body.submit ? 'Submitted' : 'Draft saved' };
    });
  }

  @Roles('ADMIN')
  @Get('exams/:examId/status')
  async status(@Param('examId', ParseIntPipe) examId: number) {
    const { exam, missing } = await examData(db, examId);
    return { published: exam.published, missing };
  }

  @Roles('ADMIN')
  @Post('exams/:examId/publish')
  publish(@Param('examId', ParseIntPipe) examId: number) {
    return transaction(async (tx) => {
      const { exam, students, subjects, marks, missing } = await examData(tx, examId);
      if (exam.published) throw new ConflictException('Already published');
      if (!students.length || !subjects.length) {
        throw new BadRequestException('Add students and subjects first');
      }
      if (missing.length) {
        throw new BadRequestException(`Marks missing for: ${missing.join(', ')}`);
      }
      const results = students.map((st) => ({
        examId,
        studentId: st.id,
        ...calculateResult(subjects.map((sub) => {
          const m = marks.find((x) => x.studentId === st.id && x.subjectId === sub.id)!;
          const { name, fullMarks, passMarks } = sub;
          return { name, fullMarks, passMarks, score: m.score, absent: m.absent };
        })),
      }));
      await tx.result.createMany({ data: assignPositions(results) });
      await tx.exam.update({ where: { id: examId }, data: { published: true } });
      return { message: 'Published' };
    });
  }

  @Roles('ADMIN')
  @Get('exams/:examId/results')
  results(@Param('examId', ParseIntPipe) examId: number) {
    return db.result.findMany({
      where: { examId }, include: card, orderBy: { student: { roll: 'asc' } },
    });
  }

  @Roles('STUDENT')
  @Get('my-results')
  myResults(@Req() req: any) {
    return db.result.findMany({ where: { student: { userId: req.user.id } }, include: card });
  }
}
