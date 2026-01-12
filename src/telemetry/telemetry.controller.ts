import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { IngestTelemetryDto } from './dto/create-telemetry.dto';

@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  /**
   * INGESTION ENDPOINT
   * Receives raw GPS data.
   * Expected volume: High.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED) // Returns 201
  async ingest(@Body() data: IngestTelemetryDto) {
    return this.telemetryService.ingest(data);
  }

  /**
   * DEBUG/HISTORY ENDPOINT
   * Fetch raw logs for a specific vehicle within a time range.
   * Usage: GET /telemetry/uuid-123?from=2023-10-01&to=2023-10-02
   */
  @Get(':vehicleId')
  async getHistory(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    // Default to last 24 hours if dates are missing
    const dateTo = to ? new Date(to) : new Date();
    const dateFrom = from
      ? new Date(from)
      : new Date(Date.now() - 24 * 60 * 60 * 1000);

    return this.telemetryService.getHistory(vehicleId, dateFrom, dateTo);
  }
}
