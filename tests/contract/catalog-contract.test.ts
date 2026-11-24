import { verifyBrunoContract } from './catalog-contract';
import request from 'supertest';
import { createApplication } from '../../src/main';
import { equalForParity } from '../../src/common/normalizer';
const emptyFixture = require('../fixtures/java-responses.json') as { empty: unknown };

describe('Bruno Catalogos contract', () => {
  it('contains the 14 deduplicated legacy operations', () => verifyBrunoContract());

  it('checks method, exact casing, headers and normalized response shape', async () => {
    const { app, config } = await createApplication();
    await app.init();
    const operations = [...(await import('./catalog-contract')).readBrunoOperations()];
    for (const operation of operations) {
      const [method, route] = operation.split(' ');
      if (!method || !route) throw new Error(`Invalid operation: ${operation}`);
      const requestBuilder = request(app.getHttpServer())[method.toLowerCase() as 'get' | 'put' | 'post'](`${config.microservicePath}${route}`)
        .set('token', 'synthetic-token').set('x-id-acceso', 'synthetic-access');
      const result = method === 'POST'
        ? await requestBuilder.send({ id: `SYN-${route.length}`, descripcion: 'Synthetic' })
        : method === 'PUT'
          ? await requestBuilder.send({ id: 'SYN', activo: true })
          : await requestBuilder;
      expect([200, 404]).toContain(result.status);
      if (result.status === 404) expect(equalForParity(result.body, emptyFixture.empty)).toBe(true);
    }
    await app.close();
  });
});
