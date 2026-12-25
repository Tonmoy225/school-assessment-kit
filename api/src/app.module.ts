import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController, AuthGuard } from './auth';
import { SetupController } from './setup';
import { MarksController } from './marks';
import { ManageController } from './manage';

@Module({
  controllers: [AuthController, SetupController, MarksController, ManageController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
