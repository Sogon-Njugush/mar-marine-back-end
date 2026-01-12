import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Trip } from './entities/trip.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { TripsService } from './trips.service';
import { IngestTelemetryDto } from 'src/telemetry/dto/create-telemetry.dto';

@Injectable()
export class TripsAutomationService {
  private readonly logger = new Logger(TripsAutomationService.name);

  // Simple in-memory cache to track previous state.
  // In production, use Redis to survive restarts.
  private lastIgnitionState = new Map<string, boolean>();

  constructor(
    @InjectRepository(Trip) private tripRepo: Repository<Trip>,
    @InjectRepository(Vehicle) private vehicleRepo: Repository<Vehicle>,
    private tripsService: TripsService,
  ) {}

  @OnEvent('telemetry.new')
  async handleTelemetry(payload: IngestTelemetryDto) {
    const { vehicleId, params, timestamp, speed } = payload;

    // 1. Detect Ignition (Assumes 'io_1' is ignition, or speed > 10)
    // You should load this key from vehicle.fuelConfig.ignitionSensorParam
    const isEngineOn = params['io_1'] === 1 || speed > 10;

    // 2. Get previous state
    const wasEngineOn = this.lastIgnitionState.get(vehicleId) || false;

    // 3. Logic: START TRIP
    if (isEngineOn && !wasEngineOn) {
      this.logger.log(`🚗 Ignition ON for ${vehicleId}. Starting Trip...`);

      // Check if there is already an open trip (orphaned)
      const openTrip = await this.tripRepo.findOne({
        where: { vehicle: { id: vehicleId }, isFinished: false },
      });

      if (!openTrip) {
        const newTrip = this.tripRepo.create({
          vehicle: { id: vehicleId } as Vehicle,
          startTime: new Date(timestamp),
          isFinished: false,
          isSynced: false,
        });
        await this.tripRepo.save(newTrip);
      }
    }

    // 4. Logic: END TRIP
    if (!isEngineOn && wasEngineOn) {
      this.logger.log(`🛑 Ignition OFF for ${vehicleId}. Ending Trip...`);

      const openTrip = await this.tripRepo.findOne({
        where: { vehicle: { id: vehicleId }, isFinished: false },
      });

      if (openTrip) {
        openTrip.endTime = new Date(timestamp);
        openTrip.isFinished = true;
        await this.tripRepo.save(openTrip);

        // 5. Trigger Wialon Sync immediately
        this.logger.log(`🔄 Triggering Wialon Sync for Trip ${openTrip.id}...`);
        await this.tripsService.syncWithWialon(openTrip.id);
      }
    }

    // Update Cache
    this.lastIgnitionState.set(vehicleId, isEngineOn);
  }
}
