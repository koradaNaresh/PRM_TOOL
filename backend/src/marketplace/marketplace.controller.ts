import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { apiSuccess } from '../common/api-response';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import {
  InitializeMarketplaceResourceDto,
  MarketplaceRecordDto,
  UpdateMarketplaceRecordDto,
} from './dto/marketplace-record.dto';
import { MarketplaceService } from './marketplace.service';

@ApiTags('marketplace')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('marketplace')
export class MarketplaceController {
  constructor(private readonly marketplace: MarketplaceService) {}

  @Get(':resource')
  @ApiOperation({ summary: 'List the current user’s marketplace records' })
  async list(
    @Param('resource') resource: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return apiSuccess(
      `${resource} loaded successfully.`,
      await this.marketplace.list(resource, user),
    );
  }

  @Post(':resource/initialize')
  @ApiOperation({ summary: 'Load initial marketplace rows once for this user' })
  async initialize(
    @Param('resource') resource: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: InitializeMarketplaceResourceDto,
  ) {
    return apiSuccess(
      `${resource} initialization checked.`,
      await this.marketplace.initialize(resource, user, input.records),
    );
  }

  @Post(':resource')
  @ApiOperation({ summary: 'Create a marketplace record for the current user' })
  async create(
    @Param('resource') resource: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: MarketplaceRecordDto,
  ) {
    return apiSuccess(
      'Marketplace record created successfully.',
      await this.marketplace.create(resource, user, input),
    );
  }

  @Patch(':resource/:id')
  @ApiOperation({ summary: 'Update a marketplace record owned by the current user' })
  async update(
    @Param('resource') resource: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: UpdateMarketplaceRecordDto,
  ) {
    const updated = await this.marketplace.update(resource, user, id, input);
    return apiSuccess(
      updated ? 'Marketplace record updated successfully.' : 'Record not found.',
      updated,
    );
  }

  @Delete(':resource/:id')
  @ApiOperation({ summary: 'Delete a marketplace record owned by the current user' })
  async delete(
    @Param('resource') resource: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return apiSuccess(
      'Marketplace record deleted.',
      await this.marketplace.delete(resource, user, id),
    );
  }
}
