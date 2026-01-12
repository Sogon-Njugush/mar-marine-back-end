import { Module } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { VehiclesController } from './vehicles.controller';
import { VehiclesSyncService } from './vehicles.sync.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Vehicle } from './entities/vehicle.entity';
import { WialonModule } from 'src/common/wialon/wialon.module';

@Module({
  imports: [TypeOrmModule.forFeature([Vehicle]), WialonModule],
  controllers: [VehiclesController],
  providers: [VehiclesService, VehiclesSyncService],
})
export class VehiclesModule {}
