import { Alert } from 'src/trips/entities/alert.entity';
import { Trip } from 'src/trips/entities/trip.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('vehicles')
export class Vehicle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  @Index()
  wialonUnitId: number; // The internal ID from Wialon (e.g., 40231)

  @Column({ nullable: true })
  wialonResourceId: number; // ID of the account resource

  @Column({ nullable: true })
  wialonReportTemplateId: number; // ID of the report template

  @Column({ unique: true, length: 50 })
  vin: string;

  @Column({ length: 100, nullable: true })
  plateNumber: string;

  @Column({ length: 100, nullable: true })
  makeModel: string;

  // Configuration for Fuel Calculations (critical for local validation)
  @Column({ type: 'jsonb', default: {} })
  fuelConfig: {
    tankSizeLiters: number;
    expectedMpg: number;
    fuelSensorParam: string; // e.g., 'adc1', 'fuel_lvl'
    voltageToLitersMap?: Record<string, number>; // Simple calibration table
  };

  // Current State (Snapshot for fast filtering)
  @Column({ type: 'timestamptz', nullable: true })
  lastCommunication: Date;

  @Column({ type: 'boolean', default: false })
  isOnline: boolean;

  @OneToMany(() => Trip, (trip) => trip.vehicle)
  trips: Trip[];

  @OneToMany(() => Alert, (alert) => alert.vehicle)
  alerts: Alert[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
