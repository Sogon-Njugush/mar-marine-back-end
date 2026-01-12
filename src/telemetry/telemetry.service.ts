import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IngestTelemetryDto } from './dto/create-telemetry.dto';
import { RawTelemetry } from './entities/telemetry.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class TelemetryService {
  constructor(
    @InjectRepository(RawTelemetry)
    private telemetryRepo: Repository<RawTelemetry>,
    private eventEmitter: EventEmitter2,
  ) {}

  async ingest(data: IngestTelemetryDto) {
    // 1. Save Raw Data
    const record = this.telemetryRepo.create(data);
    await this.telemetryRepo.save(record);

    // 2. Broadcast Event for Trip Logic
    this.eventEmitter.emit('telemetry.new', data);

    return { success: true };
  }

  async getHistory(vehicleId: string, from: Date, to: Date) {
    return this.telemetryRepo
      .createQueryBuilder('t')
      .where('t.vehicleId = :vehicleId', { vehicleId })
      .andWhere('t.timestamp BETWEEN :from AND :to', { from, to })
      .orderBy('t.timestamp', 'ASC')
      .getMany();
  }
}
