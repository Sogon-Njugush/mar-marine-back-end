import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WialonClientService } from '../common/wialon/wialon-client.service';
import { TelemetryService } from './telemetry.service';
import { VehiclesService } from '../vehicles/vehicles.service';
import axios from 'axios';

@Injectable()
export class WialonPollingService implements OnModuleInit {
  private readonly logger = new Logger(WialonPollingService.name);
  private isPolling = false;

  constructor(
    private wialonClient: WialonClientService,
    private config: ConfigService,
    private telemetryService: TelemetryService,
    private vehiclesService: VehiclesService,
  ) {}

  async onModuleInit() {
    // Start polling in the background 5 seconds after boot
    setTimeout(() => this.startPollingLoop(), 5000);
  }

  async startPollingLoop() {
    if (this.isPolling) return;
    this.isPolling = true;
    this.logger.log('📡 Starting Wialon Real-Time Polling...');

    try {
      // 1. Login
      const token = this.config.getOrThrow<string>('WIALON_TOKEN');
      const sessionId = await this.wialonClient.login(token);

      // 2. Subscribe to Live Data (GPS + Sensors) for ALL units
      // We assume units are already in the "Monitoring Panel" or we add them all
      await this.subscribeToUnits(sessionId);

      // 3. Enter the Loop
      while (this.isPolling) {
        try {
          // This call "hangs" until Wialon has data (Long Polling)
          const events = await this.checkUpdates(sessionId);

          await this.processEvents(events);
        } catch (err) {
          this.logger.error('Polling error (retrying in 5s):', err.message);
          await new Promise((r) => setTimeout(r, 5000));
          // Re-login if session expired
          if (err.message.includes('1')) {
            // Error 1 = Invalid Session
            await this.wialonClient.login(token);
          }
        }
      }
    } catch (e) {
      this.logger.error('Fatal Polling Error', e);
    }
  }

  private async subscribeToUnits(sessionId: string) {
    // We need to tell Wialon: "Send me data for these units"
    // Flags: 1 (Base) + 256 (Position) + 1024 (Sensors) = 1281
    // We update the "spec" to listen to all units found in the user's session
    const response = await axios.get(
      'https://hst-api.wialon.com/wialon/ajax.html',
      {
        params: {
          svc: 'core/update_data_flags',
          sid: sessionId,
          params: JSON.stringify({
            spec: [{ type: 'col', size: 0, width: 0, flags: 1281, mode: 0 }],
          }),
        },
      },
    );
    this.logger.log(`Subscribed to ${response.data.length} units.`);
  }

  private async checkUpdates(sessionId: string) {
    const response = await axios.get(
      'https://hst-api.wialon.com/wialon/ajax.html',
      {
        params: {
          svc: 'events/check_updates',
          sid: sessionId,
          params: JSON.stringify({ state: 0 }),
        },
      },
    );
    return response.data;
  }

  private async processEvents(data: any) {
    if (!data || !data.length) return;

    for (const update of data) {
      // 'pos' is GPS data
      if (update.pos) {
        // We need to map Wialon ID -> Our Database UUID
        // This is slow if done one-by-one. In production, cache this Map!
        const vehicle = await this.vehiclesService.findByWialonId(update.i);

        if (vehicle) {
          await this.telemetryService.ingest({
            vehicleId: vehicle.id,
            timestamp: new Date().toISOString(), // Wialon uses update.t (unix), but current time is safer for "now"
            latitude: update.pos.y,
            longitude: update.pos.x,
            speed: update.pos.s || 0,
            params: update.p || {}, // Sensors (Ignition is usually here)
          });
        }
      }
    }
  }
}
