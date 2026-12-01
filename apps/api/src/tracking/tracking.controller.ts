import { Controller, Get, Query } from '@nestjs/common';
import { TrackingService } from './tracking.service';

@Controller('tracking')
export class TrackingController {
  constructor(private readonly tracking: TrackingService) {}
  @Get('status')
  status(@Query('trainNumber') trainNumber: string, @Query('date') date: string) {
    return this.tracking.status(trainNumber, date);
  }
}
