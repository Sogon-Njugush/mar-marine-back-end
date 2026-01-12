import { IsNumber, IsString, IsObject, IsDateString } from 'class-validator';

export class IngestTelemetryDto {
  @IsString()
  vehicleId: string;

  @IsDateString()
  timestamp: string;

  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;

  @IsNumber()
  speed: number;

  @IsObject()
  params: Record<string, any>; // Raw sensors: { "io_1": 1, "adc1": 12.5 }
}
