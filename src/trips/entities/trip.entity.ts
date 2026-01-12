import { Driver } from 'src/vehicles/entities/driver.entity';
import { Vehicle } from 'src/vehicles/entities/vehicle.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  Index,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';

@Entity('trips')
@Index(['vehicle', 'startTime']) // For "Get vehicle history"
@Index(['driver', 'startTime']) // For "Get driver payroll/performance"
export class Trip {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Vehicle, (v) => v.trips, { nullable: false })
  vehicle: Vehicle;

  @Column({ type: 'timestamptz' })
  startTime: Date;

  @Column({ type: 'timestamptz', nullable: true })
  endTime: Date;

  // --- Official Metrics (Synced from Wialon) ---

  @Column({ type: 'float', default: 0 })
  distanceKm: number;

  @Column({
    type: 'float',
    default: 0,
    comment: 'Engine hours in hours (e.g., 1.5)',
  })
  engineHours: number;

  @Column({ type: 'float', default: 0 })
  fuelConsumedLiters: number;

  @Column({ type: 'float', default: 0 })
  avgFuelConsumption100Km: number;

  @Column({ type: 'int', default: 0 })
  maxSpeed: number;

  @Column({ type: 'int', default: 0 })
  idlingDurationSeconds: number; // Time spent with Engine ON but Speed 0

  @Column({ type: 'text', nullable: true })
  startAddress: string;

  @Column({ type: 'text', nullable: true })
  endAddress: string;

  // Sync Status flags
  @Column({ default: false })
  isFinished: boolean; // Trip detected as over

  @Column({ default: false })
  isSynced: boolean; // Wialon API data merged

  @CreateDateColumn()
  createdAt: Date;
  @ManyToOne(() => Driver, (driver) => driver.trips, { nullable: true })
  @JoinColumn({ name: 'driverId' })
  driver: Driver;
}
