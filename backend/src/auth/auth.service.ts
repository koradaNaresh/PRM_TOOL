import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  isApplicationRole,
  JWT_AUDIENCE,
  JWT_ISSUER,
} from './auth.constants';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateAccountStatusDto } from './dto/update-account-status.dto';
import { AuthenticatedUser } from './interfaces/authenticated-user.interface';
import { PasswordResetMailer } from './password-reset.mailer';
import { PrismaService } from '../database/prisma.service';
import { authUserInclude, UserWithAccess } from './users/auth-user.include';

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
}

@Injectable()
export class AuthService {
  private readonly accessSecret: string;
  private readonly refreshTtlSeconds: number;
  private readonly accessTtlSeconds: number;
  private readonly maxFailedLoginAttempts: number;
  private readonly loginLockMinutes: number;
  private readonly passwordResetTtlMinutes: number;
  private readonly dummyPasswordHash = bcrypt.hash(
    randomBytes(32).toString('base64url'),
    12,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly resetMailer: PasswordResetMailer,
  ) {
    this.accessSecret = config.getOrThrow<string>('JWT_ACCESS_SECRET');
    this.accessTtlSeconds = Number(config.getOrThrow<string>(
      'JWT_ACCESS_TTL_SECONDS',
    ));
    this.refreshTtlSeconds = Number(config.getOrThrow<string>(
      'JWT_REFRESH_TTL_SECONDS',
    ));
    this.maxFailedLoginAttempts = Number(config.getOrThrow<string>(
      'AUTH_MAX_FAILED_LOGIN_ATTEMPTS',
    ));
    this.loginLockMinutes = Number(config.getOrThrow<string>(
      'AUTH_LOGIN_LOCK_MINUTES',
    ));
    this.passwordResetTtlMinutes = Number(config.getOrThrow<string>(
      'PASSWORD_RESET_TTL_MINUTES',
    ));
  }

  async register(input: RegisterDto): Promise<{
    id: string;
    email: string;
    status: string;
  }> {
    assertPasswordLength(input.password);
    const email = normalizeEmail(input.email);
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException('An account with this email already exists.');
    }

    const buyerRole = await this.prisma.role.findUnique({
      where: { name: 'ROLE_BUYER' },
      select: { id: true },
    });
    if (!buyerRole) {
      throw new InternalServerErrorException(
        'Application roles are not seeded. Run the backend seed command.',
      );
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    try {
      const user = await this.prisma.user.create({
        data: {
          name: input.name.trim(),
          email,
          organization: input.organization.trim(),
          passwordHash,
          buyerSegment: input.buyerSegment,
          status: 'PENDING',
          roles: {
            create: {
              roleId: buyerRole.id,
              isPrimary: true,
            },
          },
        },
        select: { id: true, email: true, status: true },
      });
      return user;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }
      throw error;
    }
  }

  async login(input: LoginDto): Promise<AuthTokenPair> {
    assertPasswordLength(input.password);
    const user = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(input.username) },
      include: authUserInclude,
    });
    const hash = user?.passwordHash ?? (await this.dummyPasswordHash);
    const passwordMatches = await bcrypt.compare(input.password, hash);
    if (!user) {
      throw new UnauthorizedException('Username or password is incorrect.');
    }

    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      throw new UnauthorizedException('Username or password is incorrect.');
    }
    if (!passwordMatches) {
      const updated = await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: { increment: 1 } },
        select: { failedLoginAttempts: true },
      });
      if (updated.failedLoginAttempts >= this.maxFailedLoginAttempts) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: {
            lockedUntil: new Date(
              Date.now() + this.loginLockMinutes * 60_000,
            ),
          },
        });
      }
      throw new UnauthorizedException('Username or password is incorrect.');
    }
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Username or password is incorrect.');
    }

    const activeUser = await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
      include: authUserInclude,
    });
    const pair = await this.createTokenPair(activeUser);
    await this.prisma.refreshToken.create({
      data: pair.refreshTokenRecord,
    });
    return pair.tokens;
  }

  async refresh(refreshToken: string | undefined): Promise<AuthTokenPair> {
    if (!refreshToken) {
      throw new UnauthorizedException('A refresh session is required.');
    }
    const tokenHash = hashToken(refreshToken);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { include: authUserInclude } },
    });
    if (!storedToken) {
      throw new UnauthorizedException('The refresh session is invalid.');
    }

    if (storedToken.revokedAt) {
      await this.revokeAllRefreshTokens(storedToken.userId);
      throw new UnauthorizedException('The refresh session has been revoked.');
    }

    const now = new Date();
    if (storedToken.expiresAt <= now) {
      await this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: now },
      });
      throw new UnauthorizedException('The refresh session has expired.');
    }

    const user = storedToken.user;
    if (
      user.status !== 'ACTIVE' ||
      !this.hasPrimaryRole(user) ||
      user.roles.length === 0
    ) {
      await this.revokeAllRefreshTokens(user.id);
      throw new UnauthorizedException('The account is not available.');
    }

    const pair = await this.createTokenPair(user);
    const rotated = await this.prisma.$transaction(async (transaction) => {
      const revoked = await transaction.refreshToken.updateMany({
        where: {
          id: storedToken.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { revokedAt: now },
      });
      if (revoked.count !== 1) {
        return false;
      }
      await transaction.refreshToken.create({
        data: pair.refreshTokenRecord,
      });
      return true;
    });
    if (!rotated) {
      await this.revokeAllRefreshTokens(user.id);
      throw new UnauthorizedException('The refresh session has already been used.');
    }
    return pair.tokens;
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }
    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: hashToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async currentUser(userId: string): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: authUserInclude,
    });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('The account is not available.');
    }
    return this.toAuthenticatedUser(user);
  }

  async changePassword(
    userId: string,
    input: ChangePasswordDto,
  ): Promise<void> {
    assertPasswordLength(input.currentPassword);
    assertPasswordLength(input.newPassword);
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
    if (!user || !(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
      throw new UnauthorizedException('The current password is incorrect.');
    }
    if (await bcrypt.compare(input.newPassword, user.passwordHash)) {
      throw new BadRequestException(
        'The new password must be different from the current password.',
      );
    }

    await this.replacePassword(user.id, input.newPassword);
  }

  async forgotPassword(input: ForgotPasswordDto): Promise<void> {
    if (!this.resetMailer.isConfigured) {
      throw new ServiceUnavailableException(
        'Password recovery email delivery is not configured.',
      );
    }

    const email = normalizeEmail(input.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, status: true },
    });
    const token = randomBytes(48).toString('base64url');
    if (user?.status === 'ACTIVE') {
      const expiresAt = new Date(
        Date.now() + this.passwordResetTtlMinutes * 60_000,
      );
      await this.prisma.$transaction([
        this.prisma.passwordResetToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        }),
        this.prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: hashToken(token),
            expiresAt,
          },
        }),
      ]);
    }

    try {
      await this.resetMailer.sendResetToken(email, token);
    } catch (error) {
      if (user?.status === 'ACTIVE') {
        await this.prisma.passwordResetToken.updateMany({
          where: { tokenHash: hashToken(token), usedAt: null },
          data: { usedAt: new Date() },
        });
      }
      throw error;
    }
  }

  async resetPassword(input: ResetPasswordDto): Promise<void> {
    assertPasswordLength(input.newPassword);
    const email = normalizeEmail(input.email);
    const token = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(input.token) },
      include: { user: { select: { id: true, email: true, status: true } } },
    });
    const now = new Date();
    if (
      !token ||
      token.usedAt ||
      token.expiresAt <= now ||
      token.user.email !== email ||
      token.user.status !== 'ACTIVE'
    ) {
      throw new UnauthorizedException('The password reset token is invalid or expired.');
    }

    await this.replacePassword(token.userId, input.newPassword, token.id);
  }

  async updateAccountStatus(
    userId: string,
    input: UpdateAccountStatusDto,
  ): Promise<{ id: string; status: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });
    if (!user) {
      throw new NotFoundException('The account was not found.');
    }

    const updated = await this.prisma.$transaction(async (transaction) => {
      const account = await transaction.user.update({
        where: { id: userId },
        data: {
          status: input.status,
          sessionVersion: { increment: 1 },
        },
        select: { id: true, status: true },
      });
      if (input.status !== 'ACTIVE') {
        await transaction.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return account;
    });
    return updated;
  }

  private async replacePassword(
    userId: string,
    password: string,
    resetTokenId?: string,
  ): Promise<void> {
    assertPasswordLength(password);
    const passwordHash = await bcrypt.hash(password, 12);
    await this.prisma.$transaction(async (transaction) => {
      if (resetTokenId) {
        const consumed = await transaction.passwordResetToken.updateMany({
          where: {
            id: resetTokenId,
            usedAt: null,
            expiresAt: { gt: new Date() },
          },
          data: { usedAt: new Date() },
        });
        if (consumed.count !== 1) {
          throw new UnauthorizedException(
            'The password reset token is invalid or expired.',
          );
        }
      }
      await transaction.user.update({
        where: { id: userId },
        data: {
          passwordHash,
          failedLoginAttempts: 0,
          lockedUntil: null,
          sessionVersion: { increment: 1 },
        },
      });
      await transaction.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await transaction.passwordResetToken.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: new Date() },
      });
    });
  }

  private async createTokenPair(user: UserWithAccess): Promise<{
    tokens: AuthTokenPair;
    refreshTokenRecord: {
      userId: string;
      tokenHash: string;
      expiresAt: Date;
    };
  }> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, sv: user.sessionVersion, typ: 'access' },
      {
        secret: this.accessSecret,
        expiresIn: this.accessTtlSeconds,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        jwtid: randomUUID(),
      },
    );
    const refreshToken = randomBytes(48).toString('base64url');
    const expiresAt = new Date(
      Date.now() + this.refreshTtlSeconds * 1000,
    );
    return {
      tokens: {
        accessToken,
        refreshToken,
        user: this.toAuthenticatedUser(user),
      },
      refreshTokenRecord: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt,
      },
    };
  }

  private toAuthenticatedUser(user: UserWithAccess): AuthenticatedUser {
    const roleNames = user.roles.map((userRole) => userRole.role.name);
    if (!roleNames.every(isApplicationRole)) {
      throw new InternalServerErrorException(
        'The account has an unsupported role configuration.',
      );
    }
    const primaryRole = user.roles.find((userRole) => userRole.isPrimary)?.role
      .name;
    if (
      !primaryRole ||
      !isApplicationRole(primaryRole) ||
      !roleNames.includes(primaryRole)
    ) {
      throw new InternalServerErrorException(
        'The account has no valid primary role.',
      );
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      organization: user.organization,
      role: primaryRole,
      roles: roleNames,
      permissions: [
        ...new Set(
          user.roles.flatMap((userRole) =>
            userRole.role.permissions.map(
              (rolePermission) => rolePermission.permission.key,
            ),
          ),
        ),
      ],
      partnerId: user.partnerId,
      buyerSegment: user.buyerSegment,
    };
  }

  private hasPrimaryRole(user: UserWithAccess): boolean {
    return user.roles.some(
      (userRole) =>
        userRole.isPrimary && isApplicationRole(userRole.role.name),
    );
  }

  private async revokeAllRefreshTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function assertPasswordLength(password: string): void {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new BadRequestException('Passwords must not exceed 72 UTF-8 bytes.');
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}
