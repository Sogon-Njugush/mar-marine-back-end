import { IsString, IsInt, IsOptional, IsObject } from 'class-validator';

export class CreateVehicleDto {
  @IsString()
  vin: string;

  @IsInt()
  wialonUnitId: number; // Critical for linking to Wialon

  @IsString()
  @IsOptional()
  plateNumber?: string;

  @IsObject()
  @IsOptional()
  config?: {
    fuelTankSizeLiters: number;
    ignitionSensorCode: string; // e.g., 'io_1'
  };
}
