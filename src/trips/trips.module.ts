import { Module } from '@nestjs/common';
import { TripsService } from './trips.service';
import { TripsController } from './trips.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Trip } from './entities/trip.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity'; // <--- Import Vehicle
import { WialonModule } from 'src/common/wialon/wialon.module';
import { TripsAutomationService } from './trips.automation.service'; // <--- Import Automation Service

@Module({
  imports: [TypeOrmModule.forFeature([Trip, Vehicle]), WialonModule],
  controllers: [TripsController],
  providers: [TripsService, TripsAutomationService],
})
export class TripsModule {}
