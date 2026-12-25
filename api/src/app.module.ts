import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController, AuthGuard } from './auth';
import { SetupController } from './setup';
import { MarksController } from './marks';

@Module({
  controllers: [AuthController, SetupController, MarksController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
