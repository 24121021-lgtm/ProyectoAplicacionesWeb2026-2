import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'

const sql = file => readFileSync(new URL('../' + file, import.meta.url),'utf8')
test('Carta, autenticación y ciclo de reservas en PostgreSQL temporal', async t => {
  const db = await PGlite.create()
  const socket = new PGLiteSocketServer({ db, host:'127.0.0.1', port:0 })
  let server, prisma
  t.after(async () => {
    if (server) server.close()
    await prisma?.$disconnect()
    await socket.stop()
    await db.close()
  })
  await db.exec(sql('prisma/migrations/0_base/migration.sql'))
  await db.exec("INSERT INTO reservas(nombre_contacto,telefono,fecha,hora,cantidad_personas) VALUES ('Anterior','900000000','2099-05-15','13:00',2)")
  await db.exec(sql('prisma/migrations/1_detalle_reservas/migration.sql'))
  assert.equal((await db.query('SELECT tipo_reserva FROM reservas')).rows[0].tipo_reserva,null)
  const seed = sql('sql/carta.sql')
  await db.exec(seed)
  await db.exec(seed)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM productos')).rows[0].n,86)
  const password = randomBytes(16).toString('hex')
  await socket.start()
  const address = socket.getServerConn()
  assert.match(address,/^127\.0\.0\.1:\d+$/)
  process.env.DATABASE_URL = 'postgresql://postgres:postgres@' + address + '/postgres'
  process.env.JWT_SECRET = randomBytes(48).toString('hex')
  process.env.JWT_EXPIRES_IN = '1h'
  process.env.WHATSAPP_MODE = 'simulacion'
  const run = promisify(execFile)
  const env = {...process.env,ADMIN_USER:'demo', ADMIN_PASSWORD:password}
  for (const script of ['comprobar','carta','crear-admin']) {
    await run(process.execPath,['scripts/'+script+'.js'],{env})
  }
  await db.exec(sql('sql/verificar.sql'))
  const {app} = await import('../src/app.js')
  prisma = (await import('../src/lib/prisma.js')).prisma
  server = app.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url = 'http://127.0.0.1:' + server.address().port + '/api/'
  async function call(method,path,status,body,token){
    const headers = {'Content-Type':'application/json'}
    if(token) headers.Authorization = 'Bearer ' + token
    const response = await fetch(url + path,{method,headers,body:JSON.stringify(body)})
    const result = response.status === 204 ? {} : await response.json()
    assert.equal(response.status,status,method+' '+path+' '+(result.mensaje ?? ''))
    return result
  }
  assert.equal((await call('GET','productos',200)).length,86)
  assert.equal((await call('GET','categorias',200)).length,15)
  assert.equal((await call('GET','productos?categoriaId=Pastas',200)).length,16)
  await call('GET','reservas',401)
  await call('DELETE','reservas/1',401)
  await call('PATCH','reservas/1/estado',401,{estado:'CONFIRMADA'})
  const {token} = await call('POST','auth/login',200,{usuario:'demo',password})
  const reserva = {nombre_cliente:'Prueba local',telefono:'900000000',fecha:'2099-05-15',
    hora:'13:00',cantidad_personas:2,tipo_reserva:'PAREJA',consumo_estimado:'120.50'}
  for (const cambio of [{cantidad_personas:3},{fecha:'2099-02-29'},{hora:'03:00'},{consumo_estimado:'1.234'},{telefono:'123'}]) {
    await call('POST','reservas',400,{...reserva,...cambio})
  }
  const crear = async () => (await call('POST','reservas',201,reserva)).id_reserva
  const a = await crear(), b = await crear(), c = await crear()
  const decidir = (id,estado,status,motivo_rechazo) => call('PATCH','reservas/'+id+'/estado',status,{estado,motivo_rechazo},token)
  await decidir(a,'CONFIRMADA',200)
  await decidir(a,'RECHAZADA',409,'Prueba')
  await decidir(b,'RECHAZADA',400,' ')
  await decidir(b,'RECHAZADA',200,'Sin mesas')
  for (const id of [a,b]) await call('DELETE','reservas/'+id,409,undefined,token)
  await call('DELETE','reservas/'+c,204,undefined,token)
  await call('DELETE','reservas/'+c,404,undefined,token)
  const lista = await call('GET','reservas',200,undefined,token)
  const buscar = id => lista.find(r=>r.id_reserva===id)
  assert.equal(buscar(c),undefined)
  assert.equal(buscar(a).procesado_por,'demo')
  assert.equal(buscar(a).estado,'CONFIRMADA')
  assert.equal(buscar(b).motivo_rechazo,'Sin mesas')
  assert.equal(buscar(b).tipo_reserva,'PAREJA')
  assert.equal(buscar(b).consumo_estimado,120.50)
  assert.equal(buscar(b).estado,'RECHAZADA')
  await call('POST','auth/logout',200,{},token)
  await call('GET','reservas',401,undefined,token)
})
