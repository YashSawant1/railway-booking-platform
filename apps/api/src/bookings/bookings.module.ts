import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { AccessTokenGuard } from '../common/auth.guard';

@Module({
  imports: [JwtModule.register({})],
  controllers: [BookingsController],
  providers: [BookingsService, AccessTokenGuard],
  exports: [BookingsService],
})
export class BookingsModule {}
