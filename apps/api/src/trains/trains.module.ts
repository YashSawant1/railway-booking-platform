import { Module } from '@nestjs/common';
import { TrainsController } from './trains.controller';
import { TrainsService } from './trains.service';
import { AccessTokenGuard } from '../common/auth.guard';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [JwtModule.register({})],
  controllers: [TrainsController],
  providers: [TrainsService, AccessTokenGuard],
})
export class TrainsModule {}
