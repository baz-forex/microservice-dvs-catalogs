# Validación de variables de ambiente

## Propósito

Este documento describe cómo este microservicio define, carga, valida, transforma y consume sus variables de ambiente. Está pensado como referencia para implementar el mismo mecanismo en otro microservicio NestJS + TypeScript.

La implementación utiliza:

- `.env.example` como plantilla de nombres esperados.
- `dotenv` para cargar los valores desde `.env`.
- `envalid` para validar y convertir los valores.
- `@nestjs/config` para integrar la validación con el contenedor de configuración de NestJS.

Archivos principales:

- `[.env.example](/Users/phinder2024/Devs/BAZ/backend/TDM_COINPRO/microservice-tdm-superviser/.env.example)`
- `[src/validate-env.ts](/Users/phinder2024/Devs/BAZ/backend/TDM_COINPRO/microservice-tdm-superviser/src/validate-env.ts)`
- `[src/config/configuration.ts](/Users/phinder2024/Devs/BAZ/backend/TDM_COINPRO/microservice-tdm-superviser/src/config/configuration.ts)`
- `[src/app.module.ts](/Users/phinder2024/Devs/BAZ/backend/TDM_COINPRO/microservice-tdm-superviser/src/app.module.ts)`
- `[src/main.ts](/Users/phinder2024/Devs/BAZ/backend/TDM_COINPRO/microservice-tdm-superviser/src/main.ts)`

## 1. `.env.example` es una plantilla, no un validador

`.env.example` contiene nombres de variables, pero no valores ni reglas de tipo. Por ejemplo:

```dotenv
MICROSERVICE_URL
MICROSERVICE_PORT
DOCUMENT_DB_DATABASE
```

Este archivo sirve para comunicar qué nombres debe configurar cada ambiente. No es leído automáticamente por `envalid` y no determina si una variable es obligatoria, numérica o una URL.

Para ejecutar el servicio se debe crear `.env` a partir de esta plantilla y asignar valores reales:

```bash
cp .env.example .env
```

Las credenciales, llaves privadas y secretos no deben agregarse al repositorio.

## 2. Registro de las variables en `validate-env.ts`

La función exportada es:

```ts
export const validateEnv = (config: Record<string, unknown>) => {
  const clean = cleanEnv(config, {
    // reglas...
  });

  const validatedConfig = { ...config, ...clean };
  process.env = { ...process.env, ...validatedConfig } as unknown as typeof process.env;

  return validatedConfig;
};
```

El segundo argumento de `cleanEnv` es el contrato real de configuración. Cada propiedad tiene el nombre exacto de una variable y un validador de `envalid`.

### Validadores utilizados

| Validador | Comportamiento | Variables en este servicio |
| --- | --- | --- |
| `str()` | Exige que el valor sea una cadena; sin `default`, la variable es obligatoria. | Llaves, secretos, nombres, prefijos y rutas |
| `num()` | Convierte el valor a número y rechaza valores no numéricos. | `DOCUMENT_DB_CONNECTION_ATTEMPTS`, `DOCUMENT_DB_CONNECTION_TIMEOUT` |
| `port()` | Convierte y valida un puerto válido. | `MICROSERVICE_PORT` |
| `url()` | Valida que el valor sea una URL válida. | `MICROSERVICE_URL` |
| `choices` | Limita el valor a una lista permitida. | `NODE_ENV` |

Una variable es obligatoria cuando se usa un validador sin `default`. Por ejemplo:

```ts
PROXY_SECRET_KEY: str(),
```

Si falta `PROXY_SECRET_KEY`, `cleanEnv` reporta un error; el reporter por defecto de `envalid` imprime el detalle y termina el proceso Node con código 1.

Una variable es opcional cuando tiene `default`. Por ejemplo:

```ts
MICROSERVICE_PORT: port({ default: 4051 }),
MICROSERVICE_URL: url({ default: 'http://localhost:4051' }),
```

Si no están definidas, se usan esos valores. Si sí están definidas, se validan y se convierten.

## 3. Reglas vigentes por variable

### Entorno y servidor

| Variable | Regla | Default |
| --- | --- | --- |
| `NODE_ENV` | `str` y uno de `development`, `test`, `production`, `staging` | `development` |
| `MICROSERVICE_URL` | `url` | `http://localhost:4051` |
| `MICROSERVICE_PORT` | `port` | `4051` |
| `MICROSERVICE_PREFIX` | `str` | `/` |
| `MICROSERVICE_VERSION` | `str` | `1` |

### DocumentDB/MongoDB

| Variable | Regla | Default |
| --- | --- | --- |
| `DOCUMENT_DB_DATABASE` | `str` | Obligatoria |
| `DOCUMENT_DB_CERTIFICATED_NAME` | `str` | Obligatoria |
| `DOCUMENT_DB_CREDENTIALS_SECRET` | `str` | Obligatoria |
| `DOCUMENT_DB_CONNECTION_ATTEMPTS` | `num` | `3` |
| `DOCUMENT_DB_CONNECTION_TIMEOUT` | `num` | `90000` |
| `DOCUMENT_DB_URI` | `str` | URI MongoDB/DocumentDB de ejemplo definida en el código |

Aunque estas variables se validan, la conexión activa en `[src/app.module.ts]` está configurada actualmente con `mongodb://localhost:27017/tdtDB`. Por lo tanto, cambiar únicamente `DOCUMENT_DB_URI` no cambia esa conexión local en el estado actual del proyecto.

### Proxy, seguridad y criptografía

Las siguientes variables usan `str()` sin default y son obligatorias:

```text
PROXY_HEADER_NAME
PROXY_SECRET_KEY
SECURITY_HEADER_NAME
SECURITY_SERVICE_URL
SECURITY_PREFIX
SECURITY_SERVICE_VERSION
SECURITY_SERVICE_KEYS_PATH
SECURITY_ENCRYPTION_TTL
SECURITY_ENCRYPTION_SYMMETRIC_KEY
SECURITY_ENCRYPTION_HMACKEY
ASYMMETRIC_CRYPTO_PUBLIC_KEY
ASYMMETRIC_CRYPTO_PRIVATE_KEY
```

### Monitoreo

También son obligatorias mediante `str()`:

```text
AWS_LOG_REGION
AWS_LOG_BUCKET
AWS_LOG_PREFIX
AWS_LOG_MAX_SIZE
TEMP_FILES_PATH
```

## 4. Paso a paso del arranque

### Paso 1: se prepara el ambiente

El proceso recibe variables del sistema y, localmente, se recomienda cargarlas desde `.env`. `.env.example` solamente sirve como referencia para crear ese archivo.

### Paso 2: `dotenv` carga `.env`

En `src/config/configuration.ts` se ejecuta:

```ts
import dotenv from 'dotenv';
dotenv.config();
```

Esto agrega las variables de `.env` a `process.env`. Las variables que ya existan en el entorno del proceso conservan prioridad según el comportamiento de `dotenv`.

### Paso 3: se hace una validación temprana

El mismo archivo ejecuta inmediatamente:

```ts
validateEnv(process.env);
```

Esta validación ocurre al cargar el módulo de configuración. Su objetivo práctico es detener pronto el proceso si faltan variables o tienen un formato inválido, antes de que la aplicación intente usarlas.

### Paso 4: Nest registra el módulo de configuración

En `src/app.module.ts` se registra:

```ts
ConfigModule.forRoot({
  load: [configuration],
  isGlobal: true,
  cache: true,
  validate: validateEnv
});
```

Cada opción cumple una función:

- `load: [configuration]` construye la configuración agrupada (`server`, `mongoConnection`, `asymmetricCryptoKeys`, etcétera).
- `isGlobal: true` permite inyectar `ConfigService` sin importar `ConfigModule` en cada módulo.
- `cache: true` conserva los valores para las lecturas posteriores.
- `validate: validateEnv` registra la función como validador oficial de Nest.

Como `configuration.ts` también llama directamente a `validateEnv`, en el flujo actual la función puede ejecutarse dos veces durante el arranque: una al evaluar `configuration.ts` y otra como callback de `ConfigModule.forRoot`. La función es idempotente para este uso, porque vuelve a leer y normalizar los mismos valores.

### Paso 5: `envalid` valida y normaliza

`cleanEnv(config, specs)` recorre las reglas registradas:

1. Busca cada variable por su nombre.
2. Si no existe y tiene `default`, usa el default.
3. Si no existe y no tiene `default`, registra un error de variable faltante.
4. Ejecuta el validador (`str`, `num`, `port` o `url`).
5. Convierte los valores cuando corresponde, por ejemplo texto numérico a `number`.
6. Rechaza valores inválidos o valores de `NODE_ENV` fuera de `choices`.
7. Si hay errores, el reporter por defecto los muestra y el arranque no debe continuar.

### Paso 6: se combinan variables conocidas y no conocidas

El resultado se arma así:

```ts
const validatedConfig = { ...config, ...clean };
```

Esto conserva variables de ambiente que no tienen una regla en el objeto de `cleanEnv`, y reemplaza las variables registradas por sus valores normalizados o por sus defaults.

Por ejemplo, una variable no registrada no es rechazada por esta implementación. En cambio, una variable registrada sí debe cumplir su regla.

### Paso 7: se actualiza `process.env`

La función escribe los valores normalizados de vuelta en `process.env`:

```ts
process.env = { ...process.env, ...validatedConfig } as unknown as typeof process.env;
```

Así, el resto de la aplicación puede leer los defaults y conversiones mediante `process.env` o mediante `ConfigService`. La conversión de TypeScript es un cast; no agrega validación por sí misma.

### Paso 8: la aplicación consume configuración agrupada

La función `configuration()` transforma las variables planas en una estructura de configuración:

```ts
server: {
  url: process.env.MICROSERVICE_URL,
  prefix: process.env.MICROSERVICE_PREFIX,
  port: process.env.MICROSERVICE_PORT,
  version: process.env.MICROSERVICE_VERSION
}
```

Después, `src/main.ts` obtiene la sección `server` con `ConfigService` y usa `url`, `port`, `prefix` y `version` para iniciar Nest, configurar el prefijo global, el versionado y Swagger.

## 5. Relación entre `.env.example` y `validate-env.ts`

Actualmente todos los nombres no comentados de `.env.example` tienen una regla en `validate-env.ts`. La única variable registrada que no aparece en `.env.example` es `NODE_ENV`.

El bloque S3 está comentado en `.env.example`:

```dotenv
# AWS_ACCESS_KEY_ID
# AWS_SECRET_ACCESS_KEY
# AWS_REGION
# BUCKET_NAME
# S3_API_VERSION
```

Por estar precedidos por `#`, no son declaraciones activas del archivo de ejemplo y tampoco tienen reglas en `validate-env.ts`. No deben considerarse parte del contrato vigente sin una decisión explícita de implementación.

También existe `AWS_LOG_ENABLED` en una lectura directa de `src/app.module.ts`, pero no aparece en `.env.example` ni en `validate-env.ts`. Su comportamiento actual es:

```ts
process.env.AWS_LOG_ENABLED === 'false' ? [] : [MonitoringModule]
```

Por lo tanto, el monitoreo se habilita por defecto y solo se deshabilita cuando la cadena vale exactamente `false`. Esta variable es una discrepancia que conviene corregir o documentar al replicar el patrón.

## 6. Cómo replicarlo en otro microservicio

### Paso 1: definir el contrato de nombres

Crear `.env.example` con una variable por línea, sin secretos reales. Incluir únicamente variables que el servicio realmente use y distinguir las opcionales de las obligatorias en la documentación.

### Paso 2: instalar dependencias

```bash
pnpm add envalid @nestjs/config dotenv
```

### Paso 3: crear el validador

Crear `src/validate-env.ts` y registrar una regla por variable:

```ts
import { cleanEnv, num, port, str, url } from 'envalid';

export const validateEnv = (config: Record<string, unknown>) => {
  const clean = cleanEnv(config, {
    NODE_ENV: str({
      choices: ['development', 'test', 'production', 'staging'],
      default: 'development'
    }),
    SERVICE_PORT: port({ default: 4051 }),
    SERVICE_URL: url({ default: 'http://localhost:4051' }),
    REQUIRED_SECRET: str(),
    RETRY_COUNT: num({ default: 3 })
  });

  const validatedConfig = { ...config, ...clean };
  process.env = { ...process.env, ...validatedConfig } as typeof process.env;
  return validatedConfig;
};
```

### Paso 4: cargar dotenv antes de consumir configuración

En el módulo de configuración:

```ts
import dotenv from 'dotenv';
dotenv.config();

import { validateEnv } from './validate-env';
validateEnv(process.env);
```

Es preferible centralizar la carga y la validación para evitar que distintos módulos lean `process.env` antes de normalizarlo.

### Paso 5: registrar el callback en Nest

```ts
ConfigModule.forRoot({
  isGlobal: true,
  cache: true,
  load: [configuration],
  validate: validateEnv
});
```

Si se conserva la llamada directa de `validateEnv` en `configuration.ts`, documentar que existe una doble invocación o eliminar una de las dos después de verificar que ningún módulo dependa de la validación temprana.

### Paso 6: mantener sincronizados ejemplo y reglas

Verificar en cada cambio:

- Cada variable usada por la aplicación está en `.env.example`.
- Cada variable obligatoria tiene `str()`, `num()`, `port()`, `url()` u otro validador sin default.
- Cada variable opcional tiene un `default` razonable y documentado.
- El nombre, tipo, default y formato coinciden entre el ejemplo, el validador y el consumo.
- No se agregan secretos ni llaves privadas al archivo de ejemplo.

### Paso 7: probar casos positivos y negativos

Como mínimo, probar:

1. Arranque con todas las variables obligatorias válidas.
2. Arranque sin una variable obligatoria: debe fallar.
3. Puerto, número o URL con formato inválido: debe fallar.
4. Variable opcional ausente: debe usar su default.
5. `NODE_ENV` fuera de la lista permitida: debe fallar.
6. Confirmación de que los consumidores reciben los valores normalizados.

## 7. Checklist de implementación

- [ ] `.env.example` documenta el contrato de nombres, sin secretos.
- [ ] `dotenv.config()` se ejecuta antes de leer la configuración.
- [ ] Existe una función `validateEnv` con reglas explícitas.
- [ ] Las variables obligatorias no tienen `default`.
- [ ] Las variables opcionales sí tienen `default` documentado.
- [ ] Los números usan `num` o `port`, no `str`.
- [ ] Las URLs usan `url`.
- [ ] Los valores restringidos usan `choices`.
- [ ] `ConfigModule.forRoot` registra `validate: validateEnv`.
- [ ] La configuración agrupada se consume mediante `ConfigService`.
- [ ] Se probaron faltantes, formatos inválidos y defaults.
- [ ] No se confunde una variable usada directamente con una variable validada.

## 8. Observaciones específicas del microservicio actual

- `.env.example` no contiene asignaciones, solo nombres; por ello funciona como inventario/documentación.
- `NODE_ENV` se valida y tiene default, pero falta en `.env.example`.
- Las variables S3 están comentadas y no están registradas en `validate-env.ts`.
- `AWS_LOG_ENABLED` se usa para seleccionar `MonitoringModule`, pero no está validada ni documentada en `.env.example`.
- `DOCUMENT_DB_URI` se valida, pero la conexión efectiva actual usa una URI local fija en `src/app.module.ts`.
- No hay una prueba dedicada a `validateEnv`; la configuración queda excluida de la cobertura en `vitest.config.ts`. Para otro microservicio se recomienda agregar pruebas unitarias de la función de validación y del contrato de arranque.

