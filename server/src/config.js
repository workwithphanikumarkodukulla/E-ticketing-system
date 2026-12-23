export function validateEnvironment(env = process.env) {
  const isProduction = env.NODE_ENV === 'production';
  const required = ['DATABASE_URL', 'JWT_SECRET', 'CLIENT_URL', 'UPI_ID'];
  if (isProduction) required.push('ADMIN_EMAIL', 'ADMIN_PASSWORD', 'JURY_EMAIL', 'JURY_PASSWORD');

  const missing = required.filter((name) => !env[name]?.trim());
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  if (Boolean(env.JURY_EMAIL?.trim()) !== Boolean(env.JURY_PASSWORD?.trim())) {
    throw new Error('JURY_EMAIL and JURY_PASSWORD must be configured together.');
  }
  if (env.JURY_EMAIL && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.JURY_EMAIL)) {
    throw new Error('JURY_EMAIL must be a valid email address.');
  }
  if (env.JURY_PASSWORD && env.JURY_PASSWORD.length < 16) {
    throw new Error('JURY_PASSWORD must contain at least 16 characters.');
  }

  if (/^(replace|change|your)[-_ ]/i.test(env.JWT_SECRET)) {
    throw new Error('JWT_SECRET must be replaced with a cryptographically random value.');
  }
  if (env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters.');
  }
  if (isProduction && env.ADMIN_PASSWORD.length < 16) {
    throw new Error('ADMIN_PASSWORD must contain at least 16 characters.');
  }

  let clientOrigins;
  try {
    clientOrigins = env.CLIENT_URL.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
      .map((origin) => new URL(origin).origin);
  } catch {
    throw new Error('CLIENT_URL must contain one or more valid HTTP(S) origins.');
  }

  if (clientOrigins.some((origin) => !/^https?:\/\//.test(origin))) {
    throw new Error('CLIENT_URL origins must use HTTP or HTTPS.');
  }
  if (isProduction && clientOrigins.some((origin) => origin.startsWith('http://'))) {
    throw new Error('Production CLIENT_URL origins must use HTTPS.');
  }

  if (!/^[\w.-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(env.UPI_ID)) {
    throw new Error('UPI_ID must be a valid UPI address.');
  }
  if (!/^postgres(ql)?:\/\//i.test(env.DATABASE_URL)) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection URL.');
  }

  return { isProduction, clientOrigins };
}
