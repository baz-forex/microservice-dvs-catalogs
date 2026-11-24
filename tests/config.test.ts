import { loadConfig } from '../src/config/config';

describe('configuration validation', () => {
  it('allows persistence settings to be selected by the application module', () => {
    expect(loadConfig({ NODE_ENV: 'production', USE_IN_MEMORY: 'false', MICROSERVICE_PORT: '5050' }).port).toBe(5050);
  });
  it('uses the legacy proxy header names by default', () => {
    const config = loadConfig({ NODE_ENV: 'test', MICROSERVICE_PORT: '5050' });
    expect({ token: config.tokenHeader, access: config.accessHeader }).toEqual({ token: 'token', access: 'x-id-acceso' });
    expect(config.collections.CATALOG_CURRENCIES_COLLECTION).toBe('catMonedas');
  });
  it('requires the microservice port', () => {
    expect(() => loadConfig({ NODE_ENV: 'test' })).toThrow('MICROSERVICE_PORT');
  });
});
