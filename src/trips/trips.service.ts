import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Trip } from './entities/trip.entity';
import { WialonClientService } from 'src/common/wialon/wialon-client.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TripsService {
  private readonly logger = new Logger(TripsService.name);

  constructor(
    @InjectRepository(Trip)
    private tripRepo: Repository<Trip>,
    private wialonClient: WialonClientService,
    private configService: ConfigService,
  ) {}

  findAll(vehicleId: string) {
    return this.tripRepo.find({
      where: { vehicle: { id: vehicleId } },
      order: { startTime: 'DESC' },
    });
  }

  async syncWithWialon(tripId: string) {
    const trip = await this.tripRepo.findOne({
      where: { id: tripId },
      relations: ['vehicle'],
    });

    if (!trip || trip.isSynced) return trip;

    this.logger.log(`Syncing Trip ${tripId} with Wialon...`);

    try {
      // 1. Authenticate (Ideally, handle token refresh internally)
      const token = this.configService.getOrThrow<string>('WIALON_TOKEN');
      await this.wialonClient.login(token);

      // 2. Define Time Window (with buffer)
      const from = Math.floor(trip.startTime.getTime() / 1000) - 120; // -2 mins
      const to = Math.floor(trip.endTime.getTime() / 1000) + 120; // +2 mins

      // FIX: Pass all 5 arguments
      await this.wialonClient.executeReport(
        trip.vehicle.wialonUnitId, // Arg 1: Unit ID
        trip.vehicle.wialonResourceId, // Arg 2: Resource ID (Where the report is saved)
        trip.vehicle.wialonReportTemplateId, // Arg 3: Template ID (The specific report)
        from, // Arg 4: Start Time
        to, // Arg 5: End Time
      );

      // 4. Fetch Rows & Parse
      const rows = await this.wialonClient.getReportRows();

      // Assume Row format: [index, time_start, time_end, distance, fuel_consumed]
      // This mapping depends on your Wialon Template setup!
      if (rows.length > 0) {
        const summary = rows[0].c;
        trip.distanceKm = parseFloat(summary[3]);
        trip.fuelConsumedLiters = parseFloat(summary[4]);

        // FIX 2: Change property name here
        trip.isSynced = true;

        await this.tripRepo.save(trip);
      }

      return trip;
    } catch (error) {
      this.logger.error(`Failed to sync trip: ${error.message}`);
      throw error;
    }
  }
}
