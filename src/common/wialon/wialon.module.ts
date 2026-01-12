import { Module, Global } from '@nestjs/common';
import { WialonClientService } from './wialon-client.service';

@Global() // Optional: Makes it available everywhere without importing it in every module
@Module({
  providers: [WialonClientService],
  exports: [WialonClientService], // <--- Crucial: allows other modules to use it
})
export class WialonModule {}
