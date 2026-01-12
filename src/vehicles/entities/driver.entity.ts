import { Trip } from 'src/trips/entities/trip.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  Index,
} from 'typeorm';

@Entity('drivers')
export class Driver {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, nullable: true })
  @Index()
  wialonDriverId: number; // If syncing driver lists from Wialon

  @Column({ length: 100 })
  fullName: string;

  @Column({ unique: true, length: 50 })
  licenseNumber: string;

  @Column({ unique: true, length: 50, nullable: true })
  rfidTag: string; // The raw tag code received in telemetry (e.g., '01020304ABCD')

  @Column({ nullable: true })
  phoneNumber: string;

  @OneToMany(() => Trip, (trip) => trip.driver)
  trips: Trip[];
}
