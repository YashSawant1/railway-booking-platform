import { Body, Controller, Get, Post, Query, Req, UseGuards, Patch, Param } from '@nestjs/common';
import { Request } from 'express';
import { TrainsService } from './trains.service';
import { AccessTokenGuard } from '../common/auth.guard';

@Controller()
export class TrainsController {
  constructor(private readonly trains: TrainsService) {}

  @Get('stations')
  stations(@Query('q') q?: string) { return this.trains.stations(q); }

  @Get('trains')
  list() { return this.trains.listTrains(); }

  @Get('trains/search')
  search(@Query('from') from: string, @Query('to') to: string, @Query('date') date: string) {
    return this.trains.search(from, to, date);
  }

  @Patch('admin/trains/:id/deactivate')
  @UseGuards(AccessTokenGuard)
  deactivate(@Req() req: Request, @Param('id') id: string) { return this.trains.deactivateTrain((req as any).user.role, id); }

  @Post('admin/trains')
  @UseGuards(AccessTokenGuard)
  create(@Req() req: Request, @Body() body: any) {
    return this.trains.createTrain((req as any).user.role, body);
  }
}
