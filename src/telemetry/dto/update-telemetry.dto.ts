import { PartialType } from '@nestjs/mapped-types';
import { IngestTelemetryDto } from './create-telemetry.dto';

export class UpdateTelemetryDto extends PartialType(IngestTelemetryDto) {}
