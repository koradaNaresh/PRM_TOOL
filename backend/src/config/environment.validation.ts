export function validateEnvironment(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const databaseUrl = config['DATABASE_URL'];
  if (
    typeof databaseUrl !== 'string' ||
    !databaseUrl.startsWith('postgresql://')
  ) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection URL.');
  }

  const corsOrigins = config['CORS_ORIGINS'];
  if (typeof corsOrigins !== 'string' || !corsOrigins.trim()) {
    throw new Error('CORS_ORIGINS must contain at least one allowed origin.');
  }

  for (const origin of corsOrigins.split(',')) {
    try {
      new URL(origin.trim());
    } catch {
      throw new Error('CORS_ORIGINS must be a comma-separated list of valid origins.');
    }
  }

  const portValue = config['PORT'] ?? '3000';
  const port = Number(portValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  const accessSecret = readSecret(config, 'JWT_ACCESS_SECRET');
  const refreshSecret = readSecret(config, 'JWT_REFRESH_SECRET');
  if (accessSecret === refreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.');
  }

  const accessTtl = readPositiveInteger(
    config,
    'JWT_ACCESS_TTL_SECONDS',
    900,
  );
  const refreshTtl = readPositiveInteger(
    config,
    'JWT_REFRESH_TTL_SECONDS',
    2_592_000,
  );
  if (refreshTtl <= accessTtl) {
    throw new Error('JWT_REFRESH_TTL_SECONDS must exceed JWT_ACCESS_TTL_SECONDS.');
  }

  const resetTtl = readPositiveInteger(
    config,
    'PASSWORD_RESET_TTL_MINUTES',
    30,
  );
  const maxLoginAttempts = readPositiveInteger(
    config,
    'AUTH_MAX_FAILED_LOGIN_ATTEMPTS',
    5,
  );
  const loginLockMinutes = readPositiveInteger(
    config,
    'AUTH_LOGIN_LOCK_MINUTES',
    15,
  );

  const smtpKeys = [
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASSWORD',
    'SMTP_FROM',
  ] as const;
  const configuredSmtpKeys = smtpKeys.filter(
    (key) => typeof config[key] === 'string' && config[key].trim().length > 0,
  );
  if (configuredSmtpKeys.length > 0 && configuredSmtpKeys.length !== smtpKeys.length) {
    throw new Error('Configure every SMTP_* setting to enable password recovery.');
  }
  const smtpPort =
    configuredSmtpKeys.length === smtpKeys.length
      ? readPositiveInteger(config, 'SMTP_PORT')
      : undefined;
  if (smtpPort !== undefined && smtpPort > 65535) {
    throw new Error('SMTP_PORT must be between 1 and 65535.');
  }

  const bootstrapEmail = config['PRM_BOOTSTRAP_ADMIN_EMAIL'];
  const bootstrapPassword = config['PRM_BOOTSTRAP_ADMIN_PASSWORD'];
  if (Boolean(bootstrapEmail) !== Boolean(bootstrapPassword)) {
    throw new Error(
      'Set both PRM_BOOTSTRAP_ADMIN_EMAIL and PRM_BOOTSTRAP_ADMIN_PASSWORD to seed an administrator.',
    );
  }

  return {
    ...config,
    PORT: String(port),
    JWT_ACCESS_TTL_SECONDS: String(accessTtl),
    JWT_REFRESH_TTL_SECONDS: String(refreshTtl),
    PASSWORD_RESET_TTL_MINUTES: String(resetTtl),
    AUTH_MAX_FAILED_LOGIN_ATTEMPTS: String(maxLoginAttempts),
    AUTH_LOGIN_LOCK_MINUTES: String(loginLockMinutes),
    ...(smtpPort === undefined ? {} : { SMTP_PORT: String(smtpPort) }),
  };
}

function readSecret(config: Record<string, unknown>, key: string): string {
  const value = config[key];
  if (
    typeof value !== 'string' ||
    value.length < 32 ||
    value.startsWith('replace-')
  ) {
    throw new Error(`${key} must be a non-placeholder secret of at least 32 characters.`);
  }
  return value;
}

function readPositiveInteger(
  config: Record<string, unknown>,
  key: string,
  defaultValue?: number,
): number {
  const rawValue = config[key] ?? defaultValue;
  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`${key} must be a positive integer.`);
  }
  return value;
}
