import request from 'supertest';
import { createApplication } from '../src/main';

describe('Catalogos HTTP smoke', () => {
  it('exposes health and protects catalog routes', async () => {
    const { app, config } = await createApplication();
    await app.init();
    const basePath = config.microservicePath;
    await request(app.getHttpServer()).get(`${basePath}/health`).expect(200).expect({ status: 'ok', service: 'microservice-dvs-catalogs' });
    const unauthorized = await request(app.getHttpServer()).get(`${basePath}/api/catalogos/divisas`).expect(401);
    expect(unauthorized.headers['x-codigo']).toBe('401.Portal-Divisas.401');
    const forbidden = await request(app.getHttpServer()).get(`${basePath}/api/catalogos/divisas`).set('token', 'synthetic-token').expect(403);
    expect(forbidden.headers['x-codigo']).toBe('403.Portal-Divisas.403');
    await request(app.getHttpServer()).get(`${basePath}/api/catalogos/divisas`).set('token', 'synthetic-token').set('x-id-acceso', 'synthetic-access').expect(404);
    await request(app.getHttpServer()).get(`${basePath}/api/tef/catOperaciones`).set('token', 'synthetic-token').set('x-id-acceso', 'synthetic-access').expect(404);
    await request(app.getHttpServer()).put(`${basePath}/api/catalogos/divisas`).set('token', 'synthetic-token').set('x-id-acceso', 'synthetic-access').send({ activo: 'yes' }).expect(400);
    const docs = await request(app.getHttpServer()).get(`${basePath}/swagger-json`).expect(200);
    const catalogPaths = Object.keys(docs.body.paths).filter((route: string) => route.startsWith(`${basePath}/api/catalogos/`));
    expect(catalogPaths).toHaveLength(13);
    expect(catalogPaths.reduce((count: number, route: string) => count + Object.keys(docs.body.paths[route]).length, 0)).toBe(14);
    expect(Object.keys(docs.body.paths).some((route: string) => route.includes(`${basePath}/api/tef/`))).toBe(false);
    await app.close();
  });
});
