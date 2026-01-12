import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('raw_telemetry')
// Index for "Show me the path of Vehicle X between Time A and B"
@Index(['vehicleId', 'timestamp'])
export class RawTelemetry {
  @PrimaryColumn({ type: 'timestamptz' })
  timestamp: Date;

  @PrimaryColumn('uuid')
  vehicleId: string;

  @Column({ type: 'double precision' })
  latitude: number;

  @Column({ type: 'double precision' })
  longitude: number;

  @Column({ type: 'smallint', default: 0 })
  speed: number;

  @Column({ type: 'smallint', default: 0 })
  course: number; // Heading 0-360

  @Column({ type: 'smallint', default: 0 })
  altitude: number;

  @Column({ type: 'smallint', default: 0 })
  satellites: number;

  // Stores all raw sensors from Wialon (inputs, ADCs, CAN bus)
  // Querying inside this JSONB is slower, so we extract key metrics above
  @Column({ type: 'jsonb' })
  rawParams: Record<string, number | string | boolean>;
}
