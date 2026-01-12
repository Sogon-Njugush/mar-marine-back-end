import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicle } from './entities/vehicle.entity';
import { WialonClientService } from '../common/wialon/wialon-client.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class VehiclesSyncService implements OnModuleInit {
  private readonly logger = new Logger(VehiclesSyncService.name);
  // The name of the report you created in Wialon.
  // The system will search for this specific name.
  private readonly TARGET_REPORT_NAME = 'Motion';

  constructor(
    @InjectRepository(Vehicle)
    private vehicleRepo: Repository<Vehicle>,
    private wialonClient: WialonClientService,
    private config: ConfigService,
  ) {}

  async onModuleInit() {
    this.logger.log(
      '🚀 Server started. Auto-detecting Wialon Config & Syncing...',
    );
    await this.syncVehicles();
  }

  //   @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  @Cron('0 2 * * * *')
  async handleCron() {
    this.logger.log('🕛 Midnight Cron. Syncing vehicles...');
    await this.syncVehicles();
  }

  async syncVehicles() {
    try {
      // 1. Login
      const token = this.config.getOrThrow<string>('WIALON_TOKEN');
      const sessionId = await this.wialonClient.login(token);

      // 2. AUTO-DISCOVERY: Find the Resource and Template IDs
      const { resourceId, templateId } = await this.findRequiredIds(sessionId);

      if (!resourceId || !templateId) {
        this.logger.error(
          `❌ Could not auto-detect a report named "${this.TARGET_REPORT_NAME}". Sync aborted.`,
        );
        return;
      }
      this.logger.log(
        `✅ Auto-Configured: Resource=${resourceId}, Template=${templateId}`,
      );

      // 3. Fetch Units
      const wialonUnits = await this.fetchAllUnits(sessionId);
      this.logger.log(`📡 Found ${wialonUnits.length} units in Wialon.`);

      // 4. Upsert Loop
      let created = 0,
        updated = 0;

      for (const unit of wialonUnits) {
        const existing = await this.vehicleRepo.findOneBy({
          wialonUnitId: unit.id,
        });

        if (existing) {
          if (existing.plateNumber !== unit.nm) {
            existing.plateNumber = unit.nm;
            await this.vehicleRepo.save(existing);
            updated++;
          }
        } else {
          // CREATE using the Auto-Detected IDs
          const newVehicle = this.vehicleRepo.create({
            wialonUnitId: unit.id,
            vin: `AUTO-${unit.id}`,
            plateNumber: unit.nm,
            wialonResourceId: resourceId, // <--- Dynamically inserted
            wialonReportTemplateId: templateId, // <--- Dynamically inserted
            fuelConfig: { tankSizeLiters: 100, fuelSensorParam: 'io_1' },
          });

          await this.vehicleRepo.save(newVehicle);
          created++;
        }
      }

      this.logger.log(
        `🎉 Sync Complete. Created: ${created}, Updated: ${updated}`,
      );
    } catch (error) {
      this.logger.error('❌ Vehicle Sync Failed:', error);
    }
  }

  // --- HELPER 1: Search for Units ---
  private async fetchAllUnits(sessionId: string) {
    const axios = require('axios');
    const response = await axios.get(
      'https://hst-api.wialon.com/wialon/ajax.html',
      {
        params: {
          svc: 'core/search_items',
          sid: sessionId,
          params: JSON.stringify({
            spec: {
              itemsType: 'avl_unit',
              propName: 'sys_name',
              propValueMask: '*',
              sortType: 'sys_name',
            },
            force: 1,
            flags: 1,
            from: 0,
            to: 0,
          }),
        },
      },
    );
    if (response.data.error)
      throw new Error(`Unit Search Error: ${response.data.error}`);
    return response.data.items || [];
  }

  // --- HELPER 2: Search for Resources & Templates (The "Magic" Part) ---
  private async findRequiredIds(
    sessionId: string,
  ): Promise<{ resourceId: number; templateId: number }> {
    const axios = require('axios');
    // We search for resources ('avl_resource') and ask for flag 8192 (Reports) + 1 (Base) = 8193
    const response = await axios.get(
      'https://hst-api.wialon.com/wialon/ajax.html',
      {
        params: {
          svc: 'core/search_items',
          sid: sessionId,
          params: JSON.stringify({
            spec: {
              itemsType: 'avl_resource',
              propName: 'sys_name',
              propValueMask: '*',
              sortType: 'sys_name',
            },
            force: 1,
            flags: 8193, // Critical: Loads the reports inside the resource
            from: 0,
            to: 0,
          }),
        },
      },
    );

    if (response.data.error)
      throw new Error(`Resource Search Error: ${response.data.error}`);
    const resources = response.data.items || [];

    // Loop through all resources to find our report
    for (const res of resources) {
      if (res.rep) {
        // 'rep' contains the templates
        const templates = Object.values(res.rep) as any[];

        // 1. Try to find one matching the specific name
        const match = templates.find((t) => t.n === this.TARGET_REPORT_NAME);

        if (match) {
          return { resourceId: res.id, templateId: match.id };
        }

        // 2. Fallback: If no exact name match, just pick the FIRST one found (Optional)
        if (templates.length > 0) {
          this.logger.warn(
            `⚠️ Exact report "${this.TARGET_REPORT_NAME}" not found. Using "${templates[0].n}" instead.`,
          );
          return { resourceId: res.id, templateId: templates[0].id };
        }
      }
    }

    return { resourceId: 0, templateId: 0 };
  }
}
