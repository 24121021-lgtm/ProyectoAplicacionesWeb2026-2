# Diseño y comprobación de la base de datos

## Qué se guarda

La carta y las solicitudes se leen desde PostgreSQL. El cliente pide los datos a Express y Prisma realiza las consultas. La revisión de los directorios src no encontró solicitudes a MockAPI ni reservas persistidas en localStorage o sessionStorage. Se retiraron de la copia los scripts de carga de MockAPI, el importador JSON y el sembrador antiguo que requería seis tablas. El panel mantiene el token en memoria. Recargarlo puede requerir volver a iniciar sesión.

| Tabla | Claves y dependencias funcionales | Decisión |
|---|---|---|
| usuarios | id_usuario y usuario son claves candidatas. Cada una determina nombre, hash y activo. | El usuario de acceso es único. El nombre visible puede repetirse. |
| reservas | id_reserva determina el contacto, teléfono, fecha, hora, cantidad, tipo, consumo, estado, registro, motivo e id_usuario. | El contacto describe esa solicitud. Un teléfono puede ser compartido y no se trata como identificador del cliente. |
| productos | id_producto determina nombre, descripción, categoría, precio, imagen y disponibilidad. | La categoría es un texto controlado. No hay datos adicionales que dependan de esa categoría dentro de la fila. |

Un administrador puede procesar muchas reservas. La clave externa reservas.id_usuario permite NULL para las pendientes. No se duplica el nombre del administrador. El estado Cancelada de PostgreSQL corresponde a RECHAZADA en la API. El adelanto se calcula al consultar según la cantidad de personas. Si se necesita conservar el importe histórico de un pago, hará falta modelar ese hecho por separado.

## Normalización

| Forma | Evaluación bajo las reglas conocidas |
|---|---|
| 1FN | Cada columna guarda un valor del dominio correspondiente. La descripción es texto de presentación. No se usa como una lista de ingredientes que deban consultarse individualmente. |
| 2FN | Todas las claves candidatas identificadas constan de una columna. No hay una parte de la clave de la que pueda depender un atributo. |
| 3FN | No se identifican dependencias transitivas entre atributos no clave. El precio pertenece al producto y el consumo a la solicitud. Se asume que un teléfono no determina un nombre. |
| FNBC | Los determinantes de las dependencias funcionales no triviales identificadas son claves candidatas. Esta conclusión cambia si se añaden otras reglas de negocio. |
| 4FN | No se observan conjuntos independientes de valores múltiples por registro. Si un plato admitiera varias fotos y varios ingredientes consultables, convendría guardar cada relación por separado. |
| 5FN | No se identificó una dependencia de reunión adicional que justifique descomponer estas relaciones. La estructura sola no demuestra todas las reglas posibles de negocio. |

Separar categorías tendría sentido si se almacenaran atributos comunes como orden, foto o descripción de cada grupo. Repetir el nombre de una categoría, por sí solo, no exige otra tabla. El filtro del servicio y el CHECK deben mantenerse coordinados.

## Acceso y reglas de negocio

| Operación | Acceso y comprobación |
|---|---|
| GET /api/categorias y /api/productos | Público. Solo se muestran los grupos configurados que tienen productos. |
| POST /api/reservas | Público. El servidor valida el celular, fecha desde mañana en Lima, horario, cantidad de 1 a 10 y dos personas para PAREJA. El formulario exige tipo y consumo. El servidor admite omitirlos por compatibilidad. |
| GET /api/reservas | Requiere token válido y usuario activo. |
| PATCH /api/reservas/:id/estado | Solo se procesa una pendiente. El rechazo exige motivo de hasta 300 caracteres. La condición del estado se evalúa en la escritura. |
| DELETE /api/reservas/:id | El administrador solo puede borrar pendientes. Devuelve 204 sin cuerpo. Una ya procesada devuelve 409 y una inexistente devuelve 404. |
| POST /api/auth/logout | Revoca la sesión del proceso. Un token cerrado vuelve a recibir 401. |

Se usa bcrypt para las contraseñas y JWT con HS256 y vencimiento. El servidor comprueba la sesión y el usuario en cada ruta protegida. Hay límite de intentos de acceso por IP. La simulación de avisos registra solo el identificador y el estado en consola. No se envían mensajes reales. El mecanismo de sesiones sirve para una sola instancia local. Reiniciarla invalida las sesiones. Para producción quedan pendientes la gestión compartida de sesiones, los límites de solicitudes públicas, HTTPS y una política de retención de datos. La disponibilidad de mesas sigue siendo una decisión manual.

## Evidencia y alcance

El comando npm test dentro del backend inicia PostgreSQL temporal con PGlite, carga las migraciones SQL, genera datos ficticios y usa Express, Prisma y solicitudes HTTP locales. No escribe en la base indicada en el .env. Comprueba una fila previa, la doble carga del catálogo, los filtros, las validaciones, la persistencia de decisiones, la eliminación y el cierre de sesión. Es una prueba funcional local, no una certificación de seguridad ni una prueba de concurrencia de producción.

La base inicial y la ampliación se prueban ejecutando su SQL. La conciliación del historial de Prisma depende del servidor de cada equipo. No se trasladaron los datos personales ni las claves del ZIP original.
