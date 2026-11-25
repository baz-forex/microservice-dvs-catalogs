# Microservice DVS Catalogs

Microservicio NestJS para los catálogos de Divisas, compatible con el contrato
legacy de `Portal-Divisas`.

## Requisitos

- Node.js exactamente `v26.12.1`
- pnpm `12.5.1`
- NestJS `v11.x`
- MongoDB o AWS DocumentDB cuando no se use memoria
- AWS CLI y acceso a CodeArtifact para instalar las dependencias privadas

Las versiones de Node.js y pnpm están fijadas en `package.json`. La versión de
Node.js también está declarada en `.nvmrc` y `.node-version`. Las dependencias
del núcleo de NestJS y el CLI (`@nestjs/common`, `@nestjs/core`,
`@nestjs/platform-express`, `@nestjs/mongoose`, `@nestjs/swagger` y
`@nestjs/cli`) se mantienen en la línea mayor `11.x`; los módulos
complementarios conservan sus propias versiones compatibles.
La configuración `nodeVersion` y `engineStrict` de `pnpm-workspace.yaml` impide
instalar el proyecto con otra versión de Node.js.

## Instalación

```bash
nvm use
cp .env.example .env
./downloadeps.sh
```

Antes de instalar, verifica las versiones:

```bash
node --version  # v26.12.1
pnpm --version  # 12.5.1
```

`downloadeps.sh` configura temporalmente el acceso a CodeArtifact y limpia las
credenciales al finalizar. No uses `pnpm install` directamente.

## Configuración

La aplicación requiere `MICROSERVICE_PORT`. En el modo normal, también requiere
la configuración de la base de datos activa.

### Desarrollo con memoria

Útil para pruebas locales sin una base de datos:

```dotenv
NODE_ENV=development
MICROSERVICE_PORT=3000
USE_IN_MEMORY=true
```

También se activa automáticamente cuando `NODE_ENV=test`.

### MongoDB

```dotenv
NODE_ENV=development
MICROSERVICE_PORT=3000
DATABASE_ENGINE=mongodb
MONGO_URI=mongodb://localhost:27017
CATALOGS_DB=catalogs
```

### DocumentDB

Usa `DATABASE_ENGINE=documentdb` y configura `DOCUMENT_DB_DATABASE`,
`DOCUMENT_DB_CONNECTION_ATTEMPTS`, `DOCUMENT_DB_CONNECTION_TIMEOUT`,
`DOCUMENT_DB_CERTIFICATED_NAME`, `DOCUMENT_DB_CREDENTIALS_SECRET` y
`DOCUMENT_DB_URI`. La validación local no sustituye la comprobación de red,
certificados, secretos y permisos contra un clúster real.

`MICROSERVICE_PREFIX` y `MICROSERVICE_VERSION` forman el prefijo global de las
URLs. Los nombres de las colecciones tienen valores legacy por defecto y pueden
sobrescribirse mediante `.env.example`.

## Ejecución

```bash
pnpm start:dev
```

Para ejecutar la compilación:

```bash
pnpm build
pnpm start
```

Con `MICROSERVICE_URL`, `MICROSERVICE_PREFIX` y
`MICROSERVICE_VERSION` configurados, las URLs se construyen a partir de esos
valores. Sin prefijo adicional, la aplicación expone:

- Health: `GET /health`
- Swagger UI: `GET /swagger`
- Documento OpenAPI: `GET /swagger-json`

## API de catálogos

Todas las rutas de catálogo requieren los headers configurados para el proxy.
Por defecto son:

```http
token: <valor proporcionado por el proxy>
x-id-acceso: <valor proporcionado por el proxy>
```

No se registran ni se incluyen tokens, credenciales o datos personales en
fixtures y logs.

| Método | Ruta |
| --- | --- |
| GET | `/api/catalogos/paises` |
| GET | `/api/catalogos/estados` |
| GET | `/api/catalogos/divisas` |
| PUT | `/api/catalogos/divisas` |
| POST | `/api/catalogos/divisas/registrar` |
| GET | `/api/catalogos/identificaciones` |
| GET | `/api/catalogos/estatus-cotizacion` |
| GET | `/api/catalogos/TipoOperacion` |
| GET | `/api/catalogos/TipoCliente` |
| GET | `/api/catalogos/campanias/PerfilCliente` |
| GET | `/api/catalogos/campanias/TipoLimite` |
| GET | `/api/catalogos/campanias/TipoAcumulado` |
| GET | `/api/catalogos/campanias/Estatus` |
| GET | `/api/catalogos/campanias/RangoEdades` |

Las respuestas conservan el envelope de `Portal-Divisas`:
`codigo`, `mensaje`, `folio`, `info` y `detalles`. Una consulta sin resultados
responde con `404` y código `SIN_RESULTADOS`; las divisas nuevas y sus límites
comienzan inactivos.

La especificación contractual completa está en
[`docs/contract/catalogos-inventory.md`](docs/contract/catalogos-inventory.md).

## Arquitectura

El módulo de catálogos sigue arquitectura hexagonal y DDD estricto:

```text
presentation -> application -> domain <- infrastructure
```

- `presentation`: controladores, DTOs, headers y serialización.
- `application`: casos de uso.
- `domain`: modelos, reglas e interfaces.
- `infrastructure`: repositorios, proxy y adaptadores de persistencia.

El dominio no depende de NestJS, HTTP, MongoDB ni otros detalles de
infraestructura.

## Pruebas y validaciones

```bash
pnpm lint
pnpm architecture
pnpm test
pnpm build
```

### Herramientas de contrato y paridad

`dist-tools/` contiene JavaScript generado para ejecutar herramientas que no
forman parte del arranque del microservicio:

- `dist-tools/tests/contract/catalog-contract.js` valida las 14 operaciones de
  catálogos de la colección Bruno y confirma que no se publiquen rutas TEF.
- `dist-tools/tests/parity/compare-readings.js` compara una ruta entre Java y
  NestJS usando `src/common/normalizer.ts` para ignorar campos no deterministas.
- `dist-tools/src/common/normalizer.js` es la versión compilada del normalizador
  usado por la prueba de paridad.

Se generan con:

```bash
pnpm build:tools
```

`dist-tools/` es una salida generada. No edites sus archivos manualmente ni los
uses como fuente; realiza los cambios en `src/` o `tests/` y vuelve a ejecutar
`pnpm build:tools` cuando necesites regenerarlos.

Pruebas opcionales con dependencias externas:

```bash
pnpm test:e2e       # requiere GATEWAY_BASE_URL
pnpm test:contract  # requiere la colección Bruno de CATALOGOS
pnpm test:parity    # requiere JAVA_BASE_URL y NEST_BASE_URL
```

Para un smoke test del endpoint de health:

```bash
pnpm smoke
```

`pnpm smoke` usa `PORT` y `/health`; no interpreta el prefijo ni la versión del
microservicio.

## Documentación adicional

- [Inventario contractual](docs/contract/catalogos-inventory.md)
- [Matriz negativa](docs/contract/negative-matrix.md)
- [Handoff operativo](docs/operations/handoff.md)
- [Validación de DocumentDB](docs/operations/documentdb-validation.md)
