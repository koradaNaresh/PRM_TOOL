import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { canWriteMarketplaceResource } from './marketplace.authorization';
import {
  MarketplaceRecordDto,
  UpdateMarketplaceRecordDto,
} from './dto/marketplace-record.dto';

export const MARKETPLACE_RESOURCES = [
  'parts',
  'suppliers',
  'inventory',
  'rfqs',
] as const;

export type MarketplaceResource = (typeof MARKETPLACE_RESOURCES)[number];

type MarketplaceCreateData = MarketplaceRecordDto & {
  id: string;
  owner: string;
  amount: number;
  updated: string;
  sortOrder: number;
};

@Injectable()
export class MarketplaceService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    resourceName: string,
    user: AuthenticatedUser,
  ): Promise<MarketplaceRecordDto[]> {
    const resource = this.assertResource(resourceName);
    const rows = await this.findRows(resource, user.id);
    return rows.map((row) => this.toRecord(row));
  }

  async initialize(
    resourceName: string,
    user: AuthenticatedUser,
    records: MarketplaceRecordDto[],
  ): Promise<{ initialized: boolean }> {
    const resource = this.assertResource(resourceName);
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const marker = await transaction.marketplaceSeed.createMany({
          data: [{ ownerUserId: user.id, resource }],
          skipDuplicates: true,
        });
        if (marker.count === 0) return { initialized: false };

        const defaults = records.map((record, index) =>
          this.toCreateData(record, user, index, records.length),
        );
        switch (resource) {
          case 'parts':
            await transaction.part.createMany({
              data: defaults.map((record) => ({
                ownerUserId: user.id,
                id: record.id,
                name: record.name,
                status: record.status,
                manufacturer: record.manufacturer,
                owner: record.owner,
                amount: record.amount,
                updated: record.updated,
                sortOrder: record.sortOrder,
              })),
            });
            break;
          case 'suppliers':
            await transaction.marketplaceSupplier.createMany({
              data: defaults.map((record) => ({
                ownerUserId: user.id,
                id: record.id,
                name: record.name,
                status: record.status,
                location: record.location,
                owner: record.owner,
                amount: record.amount,
                updated: record.updated,
                sortOrder: record.sortOrder,
              })),
            });
            break;
          case 'inventory':
            await transaction.inventoryItem.createMany({
              data: defaults.map((record) => ({
                ownerUserId: user.id,
                id: record.id,
                name: record.name,
                status: record.status,
                owner: record.owner,
                amount: record.amount,
                updated: record.updated,
                sortOrder: record.sortOrder,
              })),
            });
            break;
          case 'rfqs':
            await transaction.rfq.createMany({
              data: defaults.map((record) => ({
                ownerUserId: user.id,
                id: record.id,
                name: record.name,
                status: record.status,
                owner: record.owner,
                amount: record.amount,
                updated: record.updated,
                partNumber: record.partNumber,
                quantity: record.quantity,
                dueDate: record.dueDate,
                notes: record.notes,
                sortOrder: record.sortOrder,
              })),
            });
            break;
        }
        return { initialized: true };
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('A marketplace record with that ID already exists.');
      }
      throw error;
    }
  }

  async create(
    resourceName: string,
    user: AuthenticatedUser,
    input: MarketplaceRecordDto,
  ): Promise<MarketplaceRecordDto> {
    const resource = this.assertResource(resourceName);
    this.assertCanWrite(resource, user);
    const rows = await this.findRows(resource, user.id);
    const data = {
      ...this.toCreateData(input, user),
      sortOrder: (rows[0]?.sortOrder ?? 0) + 1,
    };
    try {
      const row = await this.createRow(resource, user.id, data);
      return this.toRecord(row);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('A marketplace record with that ID already exists.');
      }
      throw error;
    }
  }

  async update(
    resourceName: string,
    user: AuthenticatedUser,
    id: string,
    input: UpdateMarketplaceRecordDto,
  ): Promise<MarketplaceRecordDto | null> {
    const resource = this.assertResource(resourceName);
    this.assertCanWrite(resource, user);
    this.assertRecordId(id);
    const current = await this.findRow(resource, user.id, id);
    if (!current) return null;

    const data = this.toUpdateData(resource, input);
    const row = await this.updateRow(resource, user.id, id, data);
    return row ? this.toRecord(row) : null;
  }

  async delete(
    resourceName: string,
    user: AuthenticatedUser,
    id: string,
  ): Promise<boolean> {
    const resource = this.assertResource(resourceName);
    this.assertCanWrite(resource, user);
    this.assertRecordId(id);
    const result = await this.deleteRow(resource, user.id, id);
    return result.count > 0;
  }

  private assertResource(value: string): MarketplaceResource {
    if (MARKETPLACE_RESOURCES.includes(value as MarketplaceResource)) {
      return value as MarketplaceResource;
    }
    throw new BadRequestException('Unsupported marketplace resource.');
  }

  private assertRecordId(id: string): void {
    if (!id.trim() || id.length > 64) {
      throw new BadRequestException('Marketplace record ID is invalid.');
    }
  }

  private assertCanWrite(
    resource: MarketplaceResource,
    user: AuthenticatedUser,
  ): void {
    if (!canWriteMarketplaceResource(resource, user.role)) {
      throw new ForbiddenException('Your role cannot modify this marketplace resource.');
    }
  }

  private toCreateData(
    record: MarketplaceRecordDto,
    user: AuthenticatedUser,
    index = 0,
    count = 0,
  ): MarketplaceCreateData {
    return {
      ...record,
      id: record.id?.trim() || randomUUID(),
      owner: record.owner?.trim() || user.name,
      amount: record.amount ?? 0,
      updated: record.updated ?? 'Just now',
      sortOrder: count ? count - index : 0,
    };
  }

  private toUpdateData(
    resource: MarketplaceResource,
    input: UpdateMarketplaceRecordDto,
  ) {
    const common = {
      ...(input.name === undefined ? {} : { name: input.name }),
      ...(input.status === undefined ? {} : { status: input.status }),
      ...(input.owner === undefined ? {} : { owner: input.owner }),
      ...(input.amount === undefined ? {} : { amount: input.amount }),
      updated: new Date().toISOString(),
    };
    switch (resource) {
      case 'parts':
        return {
          ...common,
          ...(input.manufacturer === undefined
            ? {}
            : { manufacturer: input.manufacturer }),
        };
      case 'suppliers':
        return {
          ...common,
          ...(input.location === undefined ? {} : { location: input.location }),
        };
      case 'inventory':
        return common;
      case 'rfqs':
        return {
          ...common,
          ...(input.partNumber === undefined
            ? {}
            : { partNumber: input.partNumber }),
          ...(input.quantity === undefined ? {} : { quantity: input.quantity }),
          ...(input.dueDate === undefined ? {} : { dueDate: input.dueDate }),
          ...(input.notes === undefined ? {} : { notes: input.notes }),
        };
    }
  }

  private async findRows(resource: MarketplaceResource, ownerUserId: string) {
    switch (resource) {
      case 'parts':
        return this.prisma.part.findMany({
          where: { ownerUserId },
          orderBy: { sortOrder: 'desc' },
        });
      case 'suppliers':
        return this.prisma.marketplaceSupplier.findMany({
          where: { ownerUserId },
          orderBy: { sortOrder: 'desc' },
        });
      case 'inventory':
        return this.prisma.inventoryItem.findMany({
          where: { ownerUserId },
          orderBy: { sortOrder: 'desc' },
        });
      case 'rfqs':
        return this.prisma.rfq.findMany({
          where: { ownerUserId },
          orderBy: { sortOrder: 'desc' },
        });
    }
  }

  private async findRow(
    resource: MarketplaceResource,
    ownerUserId: string,
    id: string,
  ) {
    switch (resource) {
      case 'parts':
        return this.prisma.part.findUnique({
          where: { ownerUserId_id: { ownerUserId, id } },
        });
      case 'suppliers':
        return this.prisma.marketplaceSupplier.findUnique({
          where: { ownerUserId_id: { ownerUserId, id } },
        });
      case 'inventory':
        return this.prisma.inventoryItem.findUnique({
          where: { ownerUserId_id: { ownerUserId, id } },
        });
      case 'rfqs':
        return this.prisma.rfq.findUnique({
          where: { ownerUserId_id: { ownerUserId, id } },
        });
    }
  }

  private async createRow(
    resource: MarketplaceResource,
    ownerUserId: string,
    data: MarketplaceCreateData,
  ) {
    switch (resource) {
      case 'parts':
        return this.prisma.part.create({
          data: {
            ownerUserId,
            id: data.id,
            name: data.name,
            status: data.status,
            manufacturer: data.manufacturer,
            owner: data.owner,
            amount: data.amount,
            updated: data.updated,
            sortOrder: data.sortOrder,
          },
        });
      case 'suppliers':
        return this.prisma.marketplaceSupplier.create({
          data: {
            ownerUserId,
            id: data.id,
            name: data.name,
            status: data.status,
            location: data.location,
            owner: data.owner,
            amount: data.amount,
            updated: data.updated,
            sortOrder: data.sortOrder,
          },
        });
      case 'inventory':
        return this.prisma.inventoryItem.create({
          data: {
            ownerUserId,
            id: data.id,
            name: data.name,
            status: data.status,
            owner: data.owner,
            amount: data.amount,
            updated: data.updated,
            sortOrder: data.sortOrder,
          },
        });
      case 'rfqs':
        return this.prisma.rfq.create({
          data: {
            ownerUserId,
            id: data.id,
            name: data.name,
            status: data.status,
            owner: data.owner,
            amount: data.amount,
            updated: data.updated,
            partNumber: data.partNumber,
            quantity: data.quantity,
            dueDate: data.dueDate,
            notes: data.notes,
            sortOrder: data.sortOrder,
          },
        });
    }
  }

  private async updateRow(
    resource: MarketplaceResource,
    ownerUserId: string,
    id: string,
    data: Record<string, unknown>,
  ) {
    switch (resource) {
      case 'parts':
        return this.prisma.part.update({
          where: { ownerUserId_id: { ownerUserId, id } },
          data,
        });
      case 'suppliers':
        return this.prisma.marketplaceSupplier.update({
          where: { ownerUserId_id: { ownerUserId, id } },
          data,
        });
      case 'inventory':
        return this.prisma.inventoryItem.update({
          where: { ownerUserId_id: { ownerUserId, id } },
          data,
        });
      case 'rfqs':
        return this.prisma.rfq.update({
          where: { ownerUserId_id: { ownerUserId, id } },
          data,
        });
    }
  }

  private async deleteRow(
    resource: MarketplaceResource,
    ownerUserId: string,
    id: string,
  ) {
    switch (resource) {
      case 'parts':
        return this.prisma.part.deleteMany({ where: { ownerUserId, id } });
      case 'suppliers':
        return this.prisma.marketplaceSupplier.deleteMany({
          where: { ownerUserId, id },
        });
      case 'inventory':
        return this.prisma.inventoryItem.deleteMany({
          where: { ownerUserId, id },
        });
      case 'rfqs':
        return this.prisma.rfq.deleteMany({ where: { ownerUserId, id } });
    }
  }

  private toRecord(row: Awaited<ReturnType<MarketplaceService['findRow']>>): MarketplaceRecordDto {
    if (!row) throw new Error('Cannot map a missing marketplace record.');
    return {
      id: row.id,
      name: row.name,
      status: row.status,
      owner: row.owner,
      amount: row.amount,
      updated: row.updated,
      ...('manufacturer' in row && typeof row.manufacturer === 'string'
        ? { manufacturer: row.manufacturer }
        : {}),
      ...('location' in row && typeof row.location === 'string'
        ? { location: row.location }
        : {}),
      ...('partNumber' in row && typeof row.partNumber === 'string'
        ? { partNumber: row.partNumber }
        : {}),
      ...('quantity' in row && typeof row.quantity === 'number'
        ? { quantity: row.quantity }
        : {}),
      ...('dueDate' in row && typeof row.dueDate === 'string'
        ? { dueDate: row.dueDate }
        : {}),
      ...('notes' in row && typeof row.notes === 'string'
        ? { notes: row.notes }
        : {}),
    };
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }
}
