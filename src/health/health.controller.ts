import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get('health')
  health(): { status: 'ok'; service: string } { return { status: 'ok', service: 'microservice-dvs-catalogs' }; }

  @Get('readiness')
  readiness(): { status: 'ready'; service: string } { return { status: 'ready', service: 'microservice-dvs-catalogs' }; }
}
