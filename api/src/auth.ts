import {
  Body, CanActivate, Controller, ExecutionContext, ForbiddenException,
  Injectable, Post, SetMetadata, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IsEmail, IsString, MinLength } from 'class-validator';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { db } from './db';

export const Public = () => SetMetadata('public', true);
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}

@Controller('auth')
export class AuthController {
  @Public()
  @Post('login')
  async login(@Body() body: LoginDto) {
    const user = await db.user.findUnique({ where: { email: body.email } });
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      throw new UnauthorizedException('Wrong email or password');
    }
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET!, {
      expiresIn: '8h',
    });
    return { token, role: user.role, name: user.name };
  }
}

// Sob route-e chole. @Public() na thakle token lagbe
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride('public', targets)) return true;

    const req = context.switchToHttp().getRequest();
    const token = req.headers.authorization?.replace('Bearer ', '');
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET!);
    } catch {
      throw new UnauthorizedException('Please log in');
    }

    const roles = this.reflector.getAllAndOverride<string[]>('roles', targets);
    if (roles && !roles.includes(req.user.role)) {
      throw new ForbiddenException('You do not have access');
    }
    return true;
  }
}
