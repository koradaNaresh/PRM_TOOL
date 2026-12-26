import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Check API and database availability' })
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      success: true,
      message: 'Health check passed',
      data: { status: 'ok', database: 'ok' },
      meta: {},
    };
  }
}
