import 'dotenv/config';

export interface AppConfig {
  nodeEnv: string;
  port: number;
  microserviceUrl: string;
  microservicePrefix: string;
  microserviceVersion: string;
  microservicePath: string;
  useInMemory: boolean;
  mongoUri?: string;
  catalogsDb?: string;
  tokenHeader: string;
  accessHeader: string;
  verificationHeader?: string;
  logLevel: string;
  collections: Record<string, string>;
}

const defaults: Record<string, string> = {
  CATALOG_NATIONALITIES_COLLECTION: 'catNacionalidades',
  CATALOG_STATES_COLLECTION: 'catEstados',
  CATALOG_CURRENCIES_COLLECTION: 'catMonedas',
  CATALOG_IDENTIFICATIONS_COLLECTION: 'catIdentificaciones',
  CATALOG_QUOTE_STATUS_COLLECTION: 'catEstatusCotizacion',
  CATALOG_OPERATION_TYPES_COLLECTION: 'catTipoOperacion',
  CATALOG_CLIENT_TYPES_COLLECTION: 'catTipoCliente',
  CATALOG_CAMPAIGN_PROFILE_COLLECTION: 'catPerfilClienteCampanias',
  CATALOG_CAMPAIGN_LIMIT_TYPE_COLLECTION: 'catTipoLimiteCampanias',
  CATALOG_CAMPAIGN_ACCUMULATED_TYPE_COLLECTION: 'catTipoAcumuladoCampanias',
  CATALOG_CAMPAIGN_STATUS_COLLECTION: 'catEstatusCampanias',
  CATALOG_CAMPAIGN_AGE_RANGE_COLLECTION: 'catRangoEdadesCampanias'
};

function normalizePath(value: string): string {
  const path = value.trim().replace(/^\/+|\/+$/g, '');
  return path ? `/${path}` : '';
}

function normalizeVersion(value: string): string {
  const version = value.trim().replace(/^\/+|\/+$/g, '');
  if (!version) return '';
  return version.startsWith('v') ? version : `v${version}`;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const useInMemory = env.USE_IN_MEMORY === 'true' || env.NODE_ENV === 'test';
  const required = ['MICROSERVICE_PORT'];
  const missing = required.filter(key => !env[key]?.trim());
  if (missing.length > 0) throw new Error(`Missing required configuration: ${missing.join(', ')}`);

  const collections = Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [key, env[key]?.trim() || fallback])
  );
  const port = Number(env.MICROSERVICE_PORT);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('MICROSERVICE_PORT must be a valid TCP port');
  }
  const microservicePrefix = normalizePath(env.MICROSERVICE_PREFIX || '');
  const microserviceVersion = normalizeVersion(env.MICROSERVICE_VERSION || '');
  const microservicePath = `${microservicePrefix}/${microserviceVersion}`.replace(/\/+/g, '/').replace(/\/$/, '');
  const microserviceUrl = (env.MICROSERVICE_URL?.trim() || `http://localhost:${port}`).replace(/\/+$/, '');

  return {
    nodeEnv: env.NODE_ENV || 'development',
    port,
    microserviceUrl,
    microservicePrefix,
    microserviceVersion,
    microservicePath,
    useInMemory,
    ...(env.MONGO_URI?.trim() ? { mongoUri: env.MONGO_URI.trim() } : {}),
    ...(env.CATALOGS_DB?.trim() ? { catalogsDb: env.CATALOGS_DB.trim() } : {}),
    tokenHeader: env.PROXY_TOKEN_HEADER?.trim() || 'token',
    accessHeader: env.PROXY_ACCESS_HEADER?.trim() || 'x-id-acceso',
    ...(env.PROXY_VERIFICATION_HEADER?.trim() ? { verificationHeader: env.PROXY_VERIFICATION_HEADER.trim() } : {}),
    logLevel: env.LOG_LEVEL || 'info',
    collections
  };
}
