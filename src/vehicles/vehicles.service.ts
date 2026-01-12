import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicle } from './entities/vehicle.entity';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';

@Injectable()
export class VehiclesService {
  private readonly logger = new Logger(VehiclesService.name);

  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
  ) {}

  /**
   * Create a new vehicle manually
   */
  async create(createVehicleDto: CreateVehicleDto): Promise<Vehicle> {
    try {
      const vehicle = this.vehicleRepo.create(createVehicleDto);
      return await this.vehicleRepo.save(vehicle);
    } catch (error) {
      // Handle unique constraint violations (Postgres error code 23505)
      if (error.code === '23505') {
        throw new ConflictException(
          'Vehicle with this VIN or Wialon Unit ID already exists',
        );
      }
      throw error;
    }
  }

  /**
   * Get all vehicles
   */
  findAll(): Promise<Vehicle[]> {
    return this.vehicleRepo.find({
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find one vehicle by UUID
   */
  async findOne(id: string): Promise<Vehicle> {
    // Note: We use findOne with where clause because findOneBy is stricter on types
    const vehicle = await this.vehicleRepo.findOne({
      where: { id },
      // Optional: Load relationships if you need them for the details view
      // relations: ['trips']
    });

    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${id} not found`);
    }

    return vehicle;
  }

  /**
   * Specific helper to find vehicle by Wialon Unit ID
   * Used by the Ingestion Service to map raw data to our DB
   */
  async findByWialonId(wialonUnitId: number): Promise<Vehicle | null> {
    return this.vehicleRepo.findOneBy({ wialonUnitId });
  }

  /**
   * Update an existing vehicle
   */
  async update(
    id: string,
    updateVehicleDto: UpdateVehicleDto,
  ): Promise<Vehicle> {
    // 1. Check if the vehicle exists
    const vehicle = await this.findOne(id); // This will throw NotFoundException if missing

    // 2. Merge the updates into the existing entity
    // This only updates the fields present in the DTO
    this.vehicleRepo.merge(vehicle, updateVehicleDto);

    // 3. Save the updated entity
    try {
      return await this.vehicleRepo.save(vehicle);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictException(
          'Update failed: VIN or Wialon ID already in use',
        );
      }
      throw error;
    }
  }

  /**
   * Remove a vehicle
   */
  async remove(id: string): Promise<{ deleted: boolean; id: string }> {
    const result = await this.vehicleRepo.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException(`Vehicle with ID ${id} not found`);
    }

    return { deleted: true, id };
  }
}
