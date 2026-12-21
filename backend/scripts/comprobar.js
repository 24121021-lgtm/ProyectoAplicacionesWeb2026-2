import 'dotenv/config'
import pg from 'pg'

if (!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL')
const db = new pg.Client({connectionString:process.env.DATABASE_URL})
const expected = {
  usuarios:'id_usuario nombre usuario password_hash activo',
  reservas:'id_reserva nombre_contacto telefono fecha hora cantidad_personas estado fecha_registro id_usuario',
  productos:'id_producto nombre descripcion categoria precio imagen_url disponible'
}
const extra = ['tipo_reserva','consumo_estimado','motivo_rechazo']
try {
  await db.connect()
  await db.query('BEGIN READ ONLY')
  const {rows} = await db.query("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='public'")
  const has = (table,col) => rows.some(r=>r.table_name===table && r.column_name===col)
  const tables = [...new Set(rows.map(r=>r.table_name))]
  console.log('Tablas y vistas visibles en public',tables)
  if (!tables.length) {
    console.log('Sin tablas visibles. Comprueba la base de destino antes de instalar.')
  } else {
    const missing = Object.entries(expected).flatMap(([table,list])=>list.split(' ').filter(col=>!has(table,col)).map(col=>table+'.'+col))
    if (missing.length) throw new Error('Faltan columnas esperadas. Detén la instalación. '+missing.join(', '))
    const pending = extra.filter(col=>!has('reservas',col))
    console.log('Columnas nuevas pendientes',pending)
    if (tables.includes('_prisma_migrations')) {
      const history = (await db.query('SELECT migration_name,finished_at,rolled_back_at FROM public._prisma_migrations')).rows
      console.table(history)
      if(history.some(r=>!['0_base','1_detalle_reservas'].includes(r.migration_name)||!r.finished_at||r.rolled_back_at))
        throw new Error('Historial distinto o incompleto. No apliques migraciones sobre esta base.')
    }
    if(pending.length && pending.length!==extra.length) throw new Error('Actualización parcial. Revisa la estructura.')
    console.table((await db.query('SELECT categoria,count(*) AS cantidad FROM public.productos GROUP BY categoria ORDER BY categoria')).rows)
    console.table((await db.query('SELECT estado,count(*) AS cantidad FROM public.reservas GROUP BY estado')).rows)
  }
  await db.query('ROLLBACK')
} catch (e) {
  console.error(e.message)
  process.exitCode=1
} finally { await db.end() }
