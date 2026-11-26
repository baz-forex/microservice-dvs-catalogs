import request from 'supertest';
import { ConfigService } from '@nestjs/config';
import { HMACService, SymmetricGCMcryptoService } from '@gs/crypto';
import { createApplication } from '../src/main';
import { CorporateKeysGuard } from '../src/modules/catalogs/infrastructure/keys.guard';

const syntheticKeys = {
  symmetricKey: Buffer.alloc(32, 7).toString('base64'),
  hmacKey: Buffer.alloc(32, 11).toString('base64')
};

function encrypt(value: string, field: string): string {
  const hmac = new HMACService(new ConfigService({
    hmacEncryption: { key: Buffer.alloc(32, 3).toString('base64') }
  }));
  return new SymmetricGCMcryptoService(hmac).encrypt(
    syntheticKeys.symmetricKey,
    value,
    syntheticKeys.hmacKey,
    field,
    'AES_GCM'
  );
}

describe('Catalogos HTTP smoke', () => {
  it('exposes versioned health/status and protects catalog routes', async () => {
    const { app, config } = await createApplication();
    await app.init();
    expect(app.get(CorporateKeysGuard)).toBeInstanceOf(CorporateKeysGuard);
    const basePath = config.microservicePath;
    await request(app.getHttpServer()).get(`${basePath}/health`).expect(200).expect('Ok');
    await request(app.getHttpServer()).get(`${basePath}/status`).expect(200).expect({});
    await request(app.getHttpServer()).get(`${basePath}/readiness`).expect(404);
    const unauthorized = await request(app.getHttpServer()).get(`${basePath}/api/catalogos/divisas`).expect(401);
    expect(unauthorized.headers['x-codigo']).toBe('401.Portal-Divisas-Configuraciones-Catalogos.401401');
    expect(unauthorized.body.detalle).toEqual(expect.any(Array));
    const missingAccess = await request(app.getHttpServer()).get(`${basePath}/api/catalogos/divisas`).set('token', 'synthetic-token').expect(401);
    expect(missingAccess.headers['x-codigo']).toBe('401.Portal-Divisas-Configuraciones-Catalogos.401401');
    expect(missingAccess.body.detalle).toEqual([
      'El x-id-acceso está expirado o no es válido, favor de solicitar uno nuevo'
    ]);
    const notFound = await request(app.getHttpServer()).get(`${basePath}/api/catalogos/divisas`).set('token', 'synthetic-token').set('x-id-acceso', 'synthetic-access').expect(404);
    expect(notFound.body).toMatchObject({
      codigo: '404.Portal-Divisas.404',
      mensaje: 'No existe información.'
    });
    expect(notFound.body).not.toHaveProperty('detalle');
    await request(app.getHttpServer()).get(`${basePath}/api/tef/catOperaciones`).set('token', 'synthetic-token').set('x-id-acceso', 'synthetic-access').expect(404);
    const invalid = await request(app.getHttpServer())
      .put(`${basePath}/api/catalogos/divisas`)
      .set('token', 'synthetic-token')
      .set('x-id-acceso', 'synthetic-access')
      .send({ activo: 'yes', unexpected: true })
      .expect(400);
    expect(invalid.body).toMatchObject({
      codigo: '400.Portal-Divisas.400',
      mensaje: 'Petición no válida.'
    });
    expect(invalid.body).not.toHaveProperty('detalle');
    expect(invalid.body.detalles).toEqual(expect.arrayContaining([
      expect.stringContaining('activo'),
      expect.stringContaining('unexpected')
    ]));
    const docs = await request(app.getHttpServer()).get(`${basePath}/swagger-json`).expect(200);
    const catalogPaths = Object.keys(docs.body.paths).filter((route: string) => route.startsWith(`${basePath}/api/catalogos/`));
    expect(catalogPaths).toHaveLength(13);
    expect(catalogPaths.reduce((count: number, route: string) => count + Object.keys(docs.body.paths[route]).length, 0)).toBe(14);
    expect(Object.keys(docs.body.paths).some((route: string) => route.includes(`${basePath}/api/tef/`))).toBe(false);
    await app.close();
  });

  it('decrypts an encrypted currency registration payload', async () => {
    const { app, config } = await createApplication();
    await app.init();

    const result = await request(app.getHttpServer())
      .post(`${config.microservicePath}/api/catalogos/divisas/registrar`)
      .set('token', 'synthetic-token')
      .set('x-id-acceso', 'synthetic-access')
      .send({
        id: encrypt('HTTP-ENCRYPTED', 'id'),
        descripcion: encrypt('Synthetic', 'descripcion'),
        activo: encrypt('true', 'activo')
      })
      .expect(201);

    expect(result.body).toMatchObject({
      codigo: '200.Portal-Divisas.200',
      mensaje: 'Operación exitosa.'
    });
    expect(result.body).not.toHaveProperty('detalle');
    await app.close();
  });
});
