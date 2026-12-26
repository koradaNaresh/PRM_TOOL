import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { apiSuccess } from '../common/api-response';
import { AuthService } from './auth.service';
import { REFRESH_COOKIE_NAME } from './auth.constants';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateAccountStatusDto } from './dto/update-account-status.dto';
import { CurrentUser } from './decorators/current-user.decorator';
import { Permissions } from './decorators/permissions.decorator';
import { Roles } from './decorators/roles.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { RolesGuard } from './guards/roles.guard';
import { AuthenticatedUser } from './interfaces/authenticated-user.interface';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Register a pending buyer account' })
  async register(@Body() input: RegisterDto) {
    return apiSuccess(
      'Registration received. An administrator must activate the account.',
      await this.auth.register(input),
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Sign in using an email address and password' })
  async login(
    @Body() input: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { refreshToken, ...session } = await this.auth.login(input);
    this.setRefreshCookie(response, refreshToken);
    return apiSuccess('Signed in successfully.', session);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Rotate the refresh session and issue a new access token' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { refreshToken, ...session } = await this.auth.refresh(
      request.cookies?.[REFRESH_COOKIE_NAME],
    );
    this.setRefreshCookie(response, refreshToken);
    return apiSuccess('Session refreshed successfully.', session);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke the current refresh session' })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.logout(request.cookies?.[REFRESH_COOKIE_NAME]);
    this.clearRefreshCookie(response);
    return apiSuccess('Signed out successfully.', null);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the current authenticated user and grants' })
  async me(@CurrentUser() user: AuthenticatedUser) {
    return apiSuccess('Current user loaded successfully.', user);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change the current user password and revoke sessions' })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: ChangePasswordDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.changePassword(user.id, input);
    this.clearRefreshCookie(response);
    return apiSuccess('Password changed. Sign in again to continue.', null);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 3, ttl: 600_000 } })
  @ApiOperation({ summary: 'Send a password reset token to the supplied email' })
  async forgotPassword(@Body() input: ForgotPasswordDto) {
    await this.auth.forgotPassword(input);
    return apiSuccess(
      'If an active account exists, password reset instructions have been sent.',
      null,
    );
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Reset a password with a one-time email token' })
  async resetPassword(@Body() input: ResetPasswordDto) {
    await this.auth.resetPassword(input);
    return apiSuccess(
      'Password reset successfully. Sign in with the new password.',
      null,
    );
  }

  @Patch('users/:userId/status')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles('ROLE_ADMIN')
  @Permissions('users.update')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate, deactivate, or suspend a user account' })
  async updateAccountStatus(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body() input: UpdateAccountStatusDto,
  ) {
    return apiSuccess(
      'Account status updated successfully.',
      await this.auth.updateAccountStatus(userId, input),
    );
  }

  private setRefreshCookie(response: Response, token: string): void {
    response.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'strict',
      path: '/api/v1/auth',
      maxAge:
        Number(this.config.getOrThrow<string>('JWT_REFRESH_TTL_SECONDS')) *
        1000,
    });
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'strict',
      path: '/api/v1/auth',
    });
  }
}
