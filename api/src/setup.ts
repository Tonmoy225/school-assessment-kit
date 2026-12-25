import {
  BadRequestException, Body, ConflictException, Controller, Get,
  ParseIntPipe, Post, Query,
} from '@nestjs/common';
import { IsEmail, IsInt, IsNotEmpty, IsString, Min, MinLength } from 'class-validator';
import * as bcrypt from 'bcryptjs';
import { db } from './db';
import { Roles } from './auth';

export class NameDto {
  @IsString() @IsNotEmpty() name: string;
}
export class TeacherDto extends NameDto {
  @IsEmail() email: string;
  @MinLength(6) password: string;
}
export class StudentDto extends TeacherDto {
  @IsInt() @Min(1) roll: number;
  @IsInt() classId: number;
}
export class SubjectDto extends NameDto {
  @IsInt() @Min(1) fullMarks: number;
  @IsInt() @Min(0) passMarks: number;
  @IsInt() classId: number;
  @IsInt() teacherId: number;
}
export class ExamDto extends NameDto {
  @IsInt() classId: number;
}

// Database error ke porishkar message banay
export async function save<T>(query: Promise<T>): Promise<T> {
  try {
    return await query;
  } catch (e: any) {
    if (e.code === 'P2002') throw new ConflictException('Already exists');
    if (e.code === 'P2003' || e.code === 'P2025') {
      throw new BadRequestException('Related record not found');
    }
    throw e;
  }
}

const safeUser = { id: true, name: true, email: true };

@Roles('ADMIN')
@Controller()
export class SetupController {
  @Get('classes')
  classes() {
    return db.schoolClass.findMany({ orderBy: { name: 'asc' } });
  }

  @Post('classes')
  addClass(@Body() body: NameDto) {
    return save(db.schoolClass.create({ data: { name: body.name } }));
  }

  @Get('teachers')
  teachers() {
    return db.user.findMany({ where: { role: 'TEACHER' }, select: safeUser });
  }

  @Post('teachers')
  async addTeacher(@Body() body: TeacherDto) {
    const passwordHash = await bcrypt.hash(body.password, 10);
    return save(db.user.create({
      data: { name: body.name, email: body.email, passwordHash, role: 'TEACHER' },
      select: safeUser,
    }));
  }

  @Get('students')
  students(@Query('classId', ParseIntPipe) classId: number) {
    return db.student.findMany({ where: { classId }, orderBy: { roll: 'asc' } });
  }

  @Post('students')
  async addStudent(@Body() body: StudentDto) {
    const passwordHash = await bcrypt.hash(body.password, 10);
    return save(db.student.create({
      data: {
        name: body.name,
        roll: body.roll,
        class: { connect: { id: body.classId } },
        user: {
          create: { name: body.name, email: body.email, passwordHash, role: 'STUDENT' },
        },
      },
    }));
  }

  @Get('subjects')
  subjects(@Query('classId', ParseIntPipe) classId: number) {
    return db.subject.findMany({ where: { classId } });
  }

  @Post('subjects')
  async addSubject(@Body() body: SubjectDto) {
    if (body.passMarks > body.fullMarks) {
      throw new BadRequestException('Pass marks cannot be more than full marks');
    }
    const teacher = await db.user.findUnique({ where: { id: body.teacherId } });
    if (teacher?.role !== 'TEACHER') {
      throw new BadRequestException('Select a valid teacher');
    }
    const { name, fullMarks, passMarks, classId, teacherId } = body;
    return save(db.subject.create({
      data: { name, fullMarks, passMarks, classId, teacherId },
    }));
  }

  @Get('exams')
  exams() {
    return db.exam.findMany({ include: { class: true } });
  }

  @Post('exams')
  addExam(@Body() body: ExamDto) {
    return save(db.exam.create({ data: { name: body.name, classId: body.classId } }));
  }
}
