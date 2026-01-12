import { Controller, Get, Post, Param, Query } from '@nestjs/common';
import { TripsService } from './trips.service';

@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Get()
  findAll(@Query('vehicleId') vehicleId: string) {
    return this.tripsService.findAll(vehicleId);
  }

  @Post(':id/sync')
  manualSync(@Param('id') id: string) {
    return this.tripsService.syncWithWialon(id);
  }
}
