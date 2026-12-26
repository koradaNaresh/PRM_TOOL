import { validateEnvironment } from './environment.validation';

describe('validateEnvironment', () => {
  const validEnvironment = {
    DATABASE_URL: 'postgresql://localhost/prm',
    CORS_ORIGINS: 'http://localhost:4200',
    JWT_ACCESS_SECRET: 'access-secret-with-at-least-32-characters',
    JWT_REFRESH_SECRET: 'refresh-secret-that-is-also-at-least-32-characters',
  };

  it('accepts the required database URL and applies the default port', () => {
    expect(
      validateEnvironment(validEnvironment),
    ).toMatchObject({
      PORT: '3000',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '2592000',
    });
  });

  it('rejects an invalid database URL and invalid port', () => {
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        DATABASE_URL: 'mysql://localhost/prm',
      }),
    ).toThrow('DATABASE_URL');
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        PORT: '70000',
      }),
    ).toThrow('PORT');
  });

  it('rejects weak, reused, and invalid-duration JWT configuration', () => {
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        JWT_ACCESS_SECRET: 'short',
      }),
    ).toThrow('JWT_ACCESS_SECRET');
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        JWT_REFRESH_SECRET: validEnvironment.JWT_ACCESS_SECRET,
      }),
    ).toThrow('must be different');
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        JWT_REFRESH_TTL_SECONDS: '60',
      }),
    ).toThrow('must exceed');
  });
});
