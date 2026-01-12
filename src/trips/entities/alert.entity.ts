import { Vehicle } from 'src/vehicles/entities/vehicle.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum AlertSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

@Entity('alerts')
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Vehicle, (v) => v.alerts)
  @Index()
  vehicle: Vehicle;

  @Column({ type: 'timestamptz' })
  timestamp: Date;

  @Column({ length: 50 })
  type: string; // e.g., 'SPEEDING', 'GEOFENCE_EXIT', 'SOS'

  @Column({ type: 'enum', enum: AlertSeverity, default: AlertSeverity.INFO })
  severity: AlertSeverity;

  @Column({ type: 'text', nullable: true })
  description: string; // e.g., "Speed 120km/h in 80km/h zone"

  @Column({ type: 'double precision' })
  latitude: number;

  @Column({ type: 'double precision' })
  longitude: number;

  @Column({ default: false })
  isAcknowledged: boolean; // For operator dashboard

  @Column({ nullable: true })
  acknowledgedBy: string; // User ID of operator

  @CreateDateColumn()
  createdAt: Date;
}
