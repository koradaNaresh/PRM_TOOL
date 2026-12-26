import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import {
  JWT_AUDIENCE,
  JWT_ISSUER,
  isApplicationRole,
} from '../auth.constants';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { authUserInclude } from '../users/auth-user.include';

interface AccessTokenPayload {
  sub: string;
  sv: number;
  typ: 'access';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice('Bearer '.length)
      : undefined;
    if (!token) {
      throw new UnauthorizedException('A valid access token is required.');
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(
          error.name,
        )
      ) {
        throw new UnauthorizedException(
          'The access token is invalid or expired.',
        );
      }
      throw error;
    }

    if (
      payload.typ !== 'access' ||
      typeof payload.sub !== 'string' ||
      !Number.isInteger(payload.sv)
    ) {
      throw new UnauthorizedException('The access token is invalid.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: authUserInclude,
    });
    if (
      !user ||
      user.status !== 'ACTIVE' ||
      user.sessionVersion !== payload.sv
    ) {
      throw new UnauthorizedException('The account is not available.');
    }

    const roleNames = user.roles.map((userRole) => userRole.role.name);
    if (!roleNames.every(isApplicationRole)) {
      throw new UnauthorizedException('The account has an unsupported role.');
    }
    const primaryRole = user.roles.find((userRole) => userRole.isPrimary)?.role.name;
    if (
      !primaryRole ||
      !isApplicationRole(primaryRole) ||
      !roleNames.includes(primaryRole)
    ) {
      throw new UnauthorizedException('The account has no active role.');
    }

    const authenticatedUser: AuthenticatedUser = {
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
    request.user = authenticatedUser;
    return true;
  }
}
