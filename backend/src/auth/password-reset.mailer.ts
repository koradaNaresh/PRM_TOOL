import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

@Injectable()
export class PasswordResetMailer {
  private readonly transport: Transporter | null;
  private readonly from: string | null;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    const portValue = config.get<string>('SMTP_PORT');
    const user = config.get<string>('SMTP_USER');
    const password = config.get<string>('SMTP_PASSWORD');
    const from = config.get<string>('SMTP_FROM');
    const port = portValue ? Number(portValue) : undefined;

    this.from = from ?? null;
    this.transport =
      host && port && user && password
        ? createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass: password },
          })
        : null;
  }

  get isConfigured(): boolean {
    return this.transport !== null && this.from !== null;
  }

  async sendResetToken(email: string, token: string): Promise<void> {
    if (!this.transport || !this.from) {
      throw new ServiceUnavailableException(
        'Password recovery email delivery is not configured.',
      );
    }

    await this.transport.sendMail({
      from: this.from,
      to: email,
      subject: 'PRM account password reset',
      text: [
        'A password reset was requested for this email address.',
        '',
        `One-time reset token: ${token}`,
        '',
        'Submit this token to POST /api/v1/auth/reset-password with your email and new password.',
        'If you did not request a password reset, ignore this message.',
      ].join('\n'),
    });
  }
}
