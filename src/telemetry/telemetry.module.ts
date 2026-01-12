import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TelemetryService } from './telemetry.service';
import { TelemetryController } from './telemetry.controller';
import { RawTelemetry } from './entities/telemetry.entity';

@Module({
  imports: [
    // Registers the RawTelemetry entity with TypeORM for this module
    TypeOrmModule.forFeature([RawTelemetry]),
  ],
  controllers: [TelemetryController],
  providers: [TelemetryService],
  exports: [TelemetryService], // Exported in case other modules need to read telemetry directly
})
export class TelemetryModule {}
