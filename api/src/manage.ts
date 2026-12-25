import {
  BadRequestException, Body, ConflictException, Controller, Delete, Param, ParseIntPipe, Patch,
} from '@nestjs/common';
import { IsInt, Min } from 'class-validator';
import { Roles } from './auth';
import { db } from './db';
import { transaction } from './marks';
import { NameDto, save } from './setup';

export class StudentEditDto extends NameDto {
  @IsInt() @Min(1) roll: number;
}
export class SubjectEditDto extends NameDto {
  @IsInt() @Min(1) fullMarks: number;
  @IsInt() @Min(0) passMarks: number;
  @IsInt() teacherId: number;
}

const done = { message: 'Done' };

// Published result nosto hoy emon kono edit/delete kora jabe na
@Roles('ADMIN')
@Controller()
export class ManageController {
  @Patch('classes/:id')
  editClass(@Param('id', ParseIntPipe) id: number, @Body() body: NameDto) {
    return save(transaction(async (tx) => {
      if (await tx.exam.count({ where: { classId: id, published: true } })) {
        throw new ConflictException('This class has published results');
      }
      await tx.schoolClass.update({ where: { id }, data: { name: body.name } });
      return done;
    }));
  }

  @Delete('classes/:id')
  deleteClass(@Param('id', ParseIntPipe) id: number) {
    return save(transaction(async (tx) => {
      const used =
        (await tx.student.count({ where: { classId: id } })) +
        (await tx.subject.count({ where: { classId: id } })) +
        (await tx.exam.count({ where: { classId: id } }));
      if (used) throw new ConflictException('Class has students, subjects or exams');
      await tx.schoolClass.delete({ where: { id } });
      return done;
    }));
  }

  @Patch('students/:id')
  editStudent(@Param('id', ParseIntPipe) id: number, @Body() body: StudentEditDto) {
    return save(transaction(async (tx) => {
      if (await tx.result.count({ where: { studentId: id } })) {
        throw new ConflictException('This student has a published result');
      }
      const { name, roll } = body;
      const student = await tx.student.update({ where: { id }, data: { name, roll } });
      if (student.userId) {
        await tx.user.update({ where: { id: student.userId }, data: { name } });
      }
      return done;
    }));
  }

  @Delete('students/:id')
  deleteStudent(@Param('id', ParseIntPipe) id: number) {
    return save(transaction(async (tx) => {
      if (await tx.result.count({ where: { studentId: id } })) {
        throw new ConflictException('This student has a published result');
      }
      await tx.mark.deleteMany({ where: { studentId: id } });
      const student = await tx.student.delete({ where: { id } });
      if (student.userId) await tx.user.delete({ where: { id: student.userId } });
      return done;
    }));
  }

  @Patch('subjects/:id')
  async editSubject(@Param('id', ParseIntPipe) id: number, @Body() body: SubjectEditDto) {
    const { name, fullMarks, passMarks, teacherId } = body;
    if (passMarks > fullMarks) {
      throw new BadRequestException('Pass marks cannot be more than full marks');
    }
    const teacher = await db.user.findUnique({ where: { id: teacherId } });
    if (teacher?.role !== 'TEACHER') throw new BadRequestException('Select a valid teacher');

    return save(transaction(async (tx) => {
      const tooHigh = await tx.mark.count({ where: { subjectId: id, score: { gt: fullMarks } } });
      if (tooHigh) throw new ConflictException('Some entered marks are higher than the new full marks');
      await tx.subject.update({ where: { id }, data: { name, fullMarks, passMarks, teacherId } });
      return done;
    }));
  }

  @Delete('subjects/:id')
  deleteSubject(@Param('id', ParseIntPipe) id: number) {
    return save(transaction(async (tx) => {
      if (await tx.mark.count({ where: { subjectId: id, exam: { published: true } } })) {
        throw new ConflictException('This subject is part of a published result');
      }
      await tx.mark.deleteMany({ where: { subjectId: id } });
      await tx.subject.delete({ where: { id } });
      return done;
    }));
  }
}
