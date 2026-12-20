# Persistencia de reservas con PostgreSQL y Prisma

Esta versión reemplaza el almacenamiento principal en `data/reservas.json` por PostgreSQL. El archivo JSON se conserva como respaldo y como fuente para una importación inicial de reservas antiguas.

## 1. Preparar PostgreSQL

En pgAdmin, crea una base de datos llamada `salvaje_restobar`.

En `backend/.env`, configura la cadena de conexión con tus propios datos. Ejemplo para PostgreSQL local:

```env
DATABASE_URL="postgresql://postgres:TU_PASSWORD@localhost:5432/salvaje_restobar?schema=public"
```

No compartas el archivo `.env` ni subas sus credenciales a GitHub. Si no existe `backend/.env`, copia `.env.example` y completa los valores.

## 2. Instalar y generar Prisma Client

Abre una terminal dentro de la carpeta `backend` y ejecuta:

```bash
npm install
npm run db:generate
```

El backend está escrito en JavaScript ESM. Por eso el esquema usa el generador JavaScript `prisma-client-js`; la conexión PostgreSQL de Prisma 7 se realiza mediante `@prisma/adapter-pg`.

## 3. Aplicar la migración

Con PostgreSQL iniciado y `DATABASE_URL` configurado, ejecuta:

```bash
npm run db:migrate
```

Este comando aplica las migraciones ubicadas en `prisma/migrations` y crea las tablas que declara `schema.prisma`.

Para aplicar únicamente migraciones ya creadas en otro entorno:

```bash
npm run db:deploy
```

## 4. Importar las reservas antiguas

Si todavía conservas `backend/data/reservas.json`, ejecuta:

```bash
npm run db:import-json
```

El proceso importa las reservas a PostgreSQL, relaciona cada reserva con un cliente por su teléfono y conserva los identificadores antiguos. Es idempotente: puede volver a ejecutarse sin duplicar las reservas que ya existen. El archivo JSON no se elimina ni se modifica.

Si no necesitas los datos antiguos, puedes omitir este paso.

## 5. Iniciar el backend

```bash
npm run dev
```

El servidor comprueba la conexión con PostgreSQL antes de empezar a escuchar en el puerto 3001. Si la base de datos no está disponible o la cadena de conexión es incorrecta, no iniciará.

## 6. Operaciones de la API

Todas las rutas se encuentran bajo `http://localhost:3001/api`.

| Operación | Método y ruta | Acceso |
|---|---|---|
| Registrar reserva | `POST /reservas` | Público |
| Listar reservas | `GET /reservas` | Administrador |
| Confirmar o rechazar | `PATCH /reservas/:id/estado` | Administrador |
| Eliminar reserva pendiente | `DELETE /reservas/:id` | Administrador |

El listado, la actualización y la eliminación requieren el encabezado `Authorization: Bearer TOKEN`, obtenido desde `POST /auth/login`.

### Ejemplo para registrar una reserva

```json
{
  "nombre_cliente": "Juan Pérez",
  "telefono": "999999999",
  "tipo_reserva": "PAREJA",
  "fecha": "2027-01-10",
  "hora": "19:00",
  "cantidad_personas": 2,
  "consumo_estimado": 120
}
```

### Ejemplo para confirmar una reserva

```json
{
  "estado": "CONFIRMADA"
}
```

### Ejemplo para rechazar una reserva

```json
{
  "estado": "RECHAZADA",
  "motivo_rechazo": "No hay mesas disponibles para ese horario."
}
```

La eliminación solo está permitida para reservas pendientes. Las reservas confirmadas o rechazadas se conservan como historial.

## 7. Qué cambió en el código

- `src/lib/prisma.js`: instancia única de Prisma Client con el adaptador PostgreSQL.
- `src/services/reservas.service.js`: operaciones asíncronas sobre PostgreSQL, transacciones y conversión al formato que ya consume React.
- `src/controllers/reservas.controller.js`: controladores asíncronos.
- `src/routes/api.routes.js`: rutas CRUD de reservas.
- `src/server.js`: conexión a PostgreSQL antes de iniciar el servidor y cierre de la conexión al salir.
- `scripts/importar-reservas-json.js`: importación de datos antiguos.
- `prisma.config.ts`: configuración que utiliza Prisma CLI para leer `DATABASE_URL`.
