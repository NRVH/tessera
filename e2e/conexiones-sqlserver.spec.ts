// =============================================================================
// SQL Server en la interfaz, sobre la app empaquetada y contra un SQL Server de Docker
// propio (`pruebas-mssql-e2e-<azar>`, puerto elegido por Docker, contraseña al azar): el
// alta con «Confiar en el certificado» autofirmado, el árbol con y sin base fija (nivel
// «Bases» y `FIJAR_BASES`), abrir una tabla, un lote T-SQL con dos conjuntos y un PRINT,
// `USE`, Tx Manual, la casilla de solo lectura (limita a `tdb`, no al usuario) y un bloqueo
// con «Leer sin esperar». Sin Docker o sin la imagen se salta (2,3 GB; no se descarga); la imagen
// es x86-64 (en Apple Silicon, Rosetta; `TESSERA_E2E_MSSQL_IMAGEN` fija otra etiqueta). En serie y
// compartiendo app; antes, sin servidor, el formulario con Microsoft Entra y su secreto guardado.
// =============================================================================

import { expect, test, type Locator, type Page } from '@playwright/test'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { montarAgenteFalso, type AgenteFalso } from './agenteFalso'
import {
  CONSOLA,
  PESTANAS,
  aLaVista,
  celdaResultado,
  crearProyecto,
  desplegar,
  ejecutarTodoSeleccionado,
  elegirDelMenu,
  esperarFinEjecucion,
  fila,
  filaTras,
  verSalida,
  abrirConsolaNueva
} from './consolaAyudas'
import { esperarConsolaLista } from './monaco'
import { celda, PANE } from './rejillaAyudas'
import { abrirTessera, borrarTemporal, MOD, PERFILES_SIN_SANDBOX, type SesionTessera } from './tessera'

const PERFIL = 'personal'
/** La conexión SIN base fija (nivel «Bases»), de escritura: la del diálogo. */
const ALIAS = 'MSSQL-E2E'
/** La conexión CON base fija, de solo lectura: por la API del preload. */
const ALIAS_FIJA = 'MSSQL-FIJA'

/** La imagen (la de `recrear-mssql.sh` de las pruebas del paso). */
const IMAGEN = process.env.TESSERA_E2E_MSSQL_IMAGEN || 'mcr.microsoft.com/mssql/server:2022-latest'
/** Donde la imagen de 2022 trae `sqlcmd` (mssql-tools18: `-C` confía en el certificado propio). */
const SQLCMD = '/opt/mssql-tools18/bin/sqlcmd'

interface SqlServerEfimero {
  host: string
  port: number
  /** La del login `tessera` (y la de `sa`, que solo usa la siembra). */
  contrasena: string
  contenedor: string
  /** Un lote por `sqlcmd` DENTRO del contenedor, como `sa`: otra sesión, ajena a Tessera. */
  sql: (lote: string) => { ok: boolean; out: string; err: string }
  parar: () => void
}

type Arranque = { ok: true; ms: SqlServerEfimero } | { ok: false; motivo: string; fallo: boolean }

function docker(args: string[], entrada?: string): { ok: boolean; out: string; err: string } {
  const r = spawnSync('docker', args, { encoding: 'utf8', input: entrada, windowsHide: true, timeout: 120_000 })
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || String(r.error ?? '')).trim() }
}

const dormir = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

/**
 * Dos bases con una tabla cada una y un login `tessera` (dueño de las dos, con `pruebas`
 * como base por defecto: es la que el árbol enseña de partida). `master`, `model`, `msdb` y
 * `tempdb` completan las SEIS del «N de M».
 */
function siembra(contrasena: string): string {
  return [
    'CREATE DATABASE pruebas;',
    'GO',
    'CREATE DATABASE ventas;',
    'GO',
    'USE pruebas;',
    'CREATE TABLE dbo.t (id int PRIMARY KEY, nombre nvarchar(50) NOT NULL);',
    "INSERT INTO dbo.t VALUES (1, N'Ana'), (2, N'Luis'), (3, N'Eva');",
    'GO',
    'USE ventas;',
    'CREATE TABLE dbo.pedidos (id int PRIMARY KEY, importe decimal(10,2));',
    'INSERT INTO dbo.pedidos VALUES (10, 99.90);',
    'GO',
    `CREATE LOGIN tessera WITH PASSWORD = '${contrasena}', CHECK_POLICY = OFF, DEFAULT_DATABASE = pruebas;`,
    'GO',
    'USE pruebas; CREATE USER tessera FOR LOGIN tessera; ALTER ROLE db_owner ADD MEMBER tessera;',
    'GO',
    'USE ventas; CREATE USER tessera FOR LOGIN tessera; ALTER ROLE db_owner ADD MEMBER tessera;',
    'GO',
    ''
  ].join('\n')
}

async function arrancarSqlServer(): Promise<Arranque> {
  if (!docker(['version', '--format', '{{.Server.Version}}']).ok) {
    return { ok: false, fallo: false, motivo: 'Docker no responde (¿Docker Desktop apagado?)' }
  }
  if (!docker(['image', 'inspect', IMAGEN]).ok) {
    return { ok: false, fallo: false, motivo: `falta la imagen ${IMAGEN} (docker pull ${IMAGEN})` }
  }
  // Mayúscula, minúscula, dígito y símbolo: la política de `sa` del instalador.
  const contrasena = `Aa1!${randomBytes(10).toString('hex')}`
  const contenedor = `pruebas-mssql-e2e-${randomBytes(4).toString('hex')}`
  const ejecucion = docker([
    'run',
    '-d',
    '--rm',
    '--name',
    contenedor,
    '--platform',
    'linux/amd64',
    '-e',
    'ACCEPT_EULA=Y',
    '-e',
    `MSSQL_SA_PASSWORD=${contrasena}`,
    '-p',
    '127.0.0.1::1433',
    IMAGEN
  ])
  if (!ejecucion.ok) return { ok: false, fallo: false, motivo: `no se pudo arrancar el contenedor: ${ejecucion.err}` }
  let borrado = false
  const parar = (): void => {
    if (borrado) return
    borrado = true
    docker(['rm', '-f', '-v', contenedor])
  }
  // Red de seguridad: un worker de Playwright que muere a medias no llega al `afterAll`.
  process.once('exit', parar)

  const puertoTexto = docker(['port', contenedor, '1433/tcp']).out.split('\n')[0] || ''
  const puerto = Number(puertoTexto.slice(puertoTexto.lastIndexOf(':') + 1))
  if (!Number.isInteger(puerto) || puerto <= 0) {
    parar()
    return { ok: false, fallo: false, motivo: `Docker no publicó el puerto (${puertoTexto || 'vacío'})` }
  }
  // La clave viaja por el ENTORNO de `docker exec` (SQLCMDPASSWORD), no por la línea de
  // órdenes de sqlcmd; el lote, por stdin.
  const sql = (lote: string): { ok: boolean; out: string; err: string } =>
    docker(['exec', '-i', '-e', `SQLCMDPASSWORD=${contrasena}`, contenedor, SQLCMD, '-C', '-S', 'localhost', '-U', 'sa', '-b', '-h', '-1', '-W'], lote)
  let listo = false
  for (let i = 0; i < 180 && !listo; i++) {
    listo = sql('SELECT 1;\nGO\n').ok
    if (!listo) await dormir(1_000)
  }
  if (!listo) {
    parar()
    return { ok: false, fallo: false, motivo: 'SQL Server no aceptó conexiones en 180 s' }
  }
  const s = sql(siembra(contrasena))
  if (!s.ok) {
    parar()
    return { ok: false, fallo: true, motivo: `la siembra falló: ${s.err || s.out}` }
  }
  return { ok: true, ms: { host: '127.0.0.1', port: puerto, contrasena, contenedor, sql, parar } }
}

test.describe.configure({ mode: 'serial' })

/** Los datos sembrados de un perfil sin sandbox con un proyecto abierto en modo nativo. */
function sembrarPerfil(datos: string, proyecto: string): void {
  writeFileSync(join(datos, 'profiles.json'), PERFILES_SIN_SANDBOX)
  writeFileSync(
    join(datos, 'workspace-state.json'),
    JSON.stringify({
      version: 1,
      activeProfileId: PERFIL,
      byProfile: {
        [PERFIL]: {
          openProjects: [{ projectHostPath: proyecto, name: 'proyecto-sqlserver', estado: 'active' }],
          activePath: proyecto
        }
      },
      settings: { defaultProjectMode: 'windows', windowsModeProjects: [`${PERFIL}|${proyecto}`] }
    })
  )
}

const TEXTOS_ENTRA = {
  es: {
    bases: 'Bases de datos',
    nueva: 'Nueva conexión',
    opcion: 'Microsoft Entra (entidad de servicio)',
    usuarioEntra: 'Id. de aplicación (cliente)',
    contrasenaEntra: 'Secreto de cliente',
    usuario: 'Usuario',
    contrasena: 'Contraseña',
    cifrar: 'Cifrar la conexión',
    confiar: 'Confiar en el certificado del servidor',
    cancelar: 'Cancelar'
  },
  en: {
    bases: 'Databases',
    nueva: 'New connection',
    opcion: 'Microsoft Entra (service principal)',
    usuarioEntra: 'Application (client) ID',
    contrasenaEntra: 'Client secret',
    usuario: 'User',
    contrasena: 'Password',
    cifrar: 'Encrypt the connection',
    confiar: 'Trust the server certificate',
    cancelar: 'Cancel'
  }
}

/** Lo que desborda o queda cortado en el diálogo (vacío si nada): la página, el cuerpo, las filas, los campos y sus etiquetas. */
function desbordesDelDialogo(dialogo: Locator): Promise<string[]> {
  return dialogo.evaluate((el) => {
    const problemas: string[] = []
    const raiz = document.documentElement
    if (raiz.scrollWidth !== raiz.clientWidth) problemas.push(`la página: ${raiz.scrollWidth} ≠ ${raiz.clientWidth}`)
    const caja = el.getBoundingClientRect()
    if (caja.left < 0 || caja.right > window.innerWidth + 0.5) problemas.push(`el diálogo se sale: ${caja.left}–${caja.right} de ${window.innerWidth}`)
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('.dbc-cuerpo, .dbc-fila, .dbc-campo, .dbc-etiqueta, .dbc-cifrado, .ajustes-fila-etiqueta'))) {
      if (x.scrollWidth !== x.clientWidth) problemas.push(`${x.className} "${(x.textContent ?? '').slice(0, 40)}": ${x.scrollWidth} ≠ ${x.clientWidth}`)
    }
    const cuerpo = el.querySelector<HTMLElement>('.dbc-cuerpo')?.getBoundingClientRect()
    for (const campo of Array.from(el.querySelectorAll<HTMLElement>('.dbc-campo'))) {
      const r = campo.getBoundingClientRect()
      if (cuerpo && r.width > 0 && (r.left < cuerpo.left - 0.5 || r.right > cuerpo.right + 0.5)) problemas.push(`campo fuera del cuerpo: ${campo.textContent?.slice(0, 40)}`)
    }
    return problemas
  })
}

// (E) EL FORMULARIO CON MICROSOFT ENTRA, sin servidor: la opción, las etiquetas de la entidad de
// servicio, el dominio que no sale y el cifrado fijado en cifrar y verificar (sus interruptores
// apagados), en la ventana mínima y en una grande, en español y en inglés.
for (const idioma of ['es', 'en'] as const) {
  test(`(E) formulario: Microsoft Entra como entidad de servicio (${idioma})`, async () => {
    test.setTimeout(120_000)
    const t = TEXTOS_ENTRA[idioma]
    const agente = montarAgenteFalso()
    const proyecto = crearProyecto(agente.raiz)
    let sesion: SesionTessera | null = null
    try {
      sesion = await abrirTessera({ ...agente.env, TESSERA_FORZAR_IDIOMA: idioma }, { sembrar: (datos) => sembrarPerfil(datos, proyecto) })
      const ventana = sesion.ventana
      await expect(ventana.locator('.tabs-projects .project-tab')).toHaveCount(1, { timeout: 30_000 })
      await aLaVista(ventana)
      await ventana.locator(`.activity-item[title="${t.bases}"]`).click()
      await expect(ventana.locator('.db-area:not(.hidden)')).toBeVisible()
      await ventana.locator(`.db-arbol button[aria-label="${t.nueva}"]`).first().click()
      const d = ventana.locator('.db-conexion-modal')
      await expect(d).toBeVisible()
      await d.locator('.dbc-motor-control select').selectOption('sqlserver')
      const cifrar = d.getByRole('switch', { name: t.cifrar, exact: true })
      const confiar = d.getByRole('switch', { name: t.confiar })
      // Con "Confiar" marcado antes: elegir Entra lo devuelve a verificar.
      await confiar.click()
      await expect(confiar).toHaveAttribute('aria-checked', 'true')
      const selector = d.locator('select[data-campo="autenticacion"]')
      await expect(selector.locator('option[value="entraPrincipal"]')).toHaveText(t.opcion)
      await selector.selectOption('entraPrincipal')
      await expect(d.locator('[data-campo="dominio"]'), 'sin dominio').toHaveCount(0)
      await expect(d.locator('label.dbc-campo', { has: ventana.locator('[data-campo="user"]') }).locator('.dbc-etiqueta')).toHaveText(t.usuarioEntra)
      await expect(d.locator('label.dbc-campo', { has: ventana.locator('.dbc-pass') }).locator('.dbc-etiqueta')).toHaveText(t.contrasenaEntra)
      await expect(cifrar).toHaveAttribute('aria-checked', 'true')
      await expect(cifrar).toBeDisabled()
      await expect(confiar).toHaveAttribute('aria-checked', 'false')
      await expect(confiar).toBeDisabled()
      await d.locator('[data-campo="host"]').fill('ejemplo.datawarehouse.fabric.microsoft.com')
      await d.locator('[data-campo="user"]').fill('1a2b3c4d-1111-4222-8333-944455566677')
      for (const [ancho, alto] of [[900, 620], [1600, 1000]] as const) {
        await sesion.app.evaluate(({ BrowserWindow }, [a, h]) => {
          const w = BrowserWindow.getAllWindows()[0]
          w.unmaximize()
          w.setSize(a, h)
        }, [ancho, alto])
        await ventana.waitForTimeout(400)
        await selector.scrollIntoViewIfNeeded()
        expect(await desbordesDelDialogo(d), `nada desborda ni queda cortado a ${ancho}×${alto}`).toEqual([])
      }
      // Volver a un login del servidor: las etiquetas de siempre y el cifrado otra vez editable.
      await selector.selectOption('sql')
      await expect(d.locator('label.dbc-campo', { has: ventana.locator('[data-campo="user"]') }).locator('.dbc-etiqueta')).toHaveText(t.usuario)
      await expect(d.locator('label.dbc-campo', { has: ventana.locator('.dbc-pass') }).locator('.dbc-etiqueta')).toHaveText(t.contrasena)
      await expect(cifrar).toBeEnabled()
      await expect(confiar).toBeEnabled()
      await d.getByRole('button', { name: t.cancelar, exact: true }).click()
      await expect(d).toHaveCount(0)
    } finally {
      await sesion?.cerrar()
      await borrarTemporal(agente.raiz)
    }
  })
}

// (F) EL SECRETO GUARDADO SOLO VALE PARA SU CLASE, sin servidor: al pasar de un usuario de SQL Server
// a Entra el campo deja de decir "(sin cambios)" y avisa de que no hay contraseña; al volver, lo de
// antes; y guardar con Entra sin escribir el secreto deja la conexión sin él.
test('(F) cambiar a Entra no reutiliza la contraseña guardada', async () => {
  test.setTimeout(120_000)
  const agente = montarAgenteFalso()
  const proyecto = crearProyecto(agente.raiz)
  let sesion: SesionTessera | null = null
  try {
    sesion = await abrirTessera(agente.env, { sembrar: (datos) => sembrarPerfil(datos, proyecto) })
    const ventana = sesion.ventana
    await expect(ventana.locator('.tabs-projects .project-tab')).toHaveCount(1, { timeout: 30_000 })
    const alias = 'MSSQL-CLASE'
    const creada = await ventana.evaluate(
      (a) =>
        window.tessera.db.crearConexion({
          profileId: 'personal',
          alias: a,
          motor: 'sqlserver',
          host: 'sql.ejemplo.invalid',
          port: 1433,
          user: 'ana',
          password: 'clave-de-ejemplo',
          readonly: true,
          autenticacion: 'sql',
          tls: { cifrar: true, confiarCertificado: false }
        }),
      alias
    )
    expect(creada.tieneSecreto).toBe(true)
    await aLaVista(ventana)
    await ventana.locator('.activity-item[title="Bases de datos"]').click()
    const conexion = fila(ventana, 'conexion', alias)
    await expect(conexion).toHaveCount(1)
    await conexion.click({ button: 'right' })
    await elegirDelMenu(ventana, 'Editar conexión…')
    const d = ventana.locator('.db-conexion-modal')
    await expect(d).toBeVisible()
    const secreto = d.locator('.dbc-pass input')
    const aviso = d.getByText('Sin contraseña guardada.')
    const selector = d.locator('select[data-campo="autenticacion"]')
    await expect(secreto).toHaveAttribute('placeholder', '(sin cambios)')
    await expect(aviso).toHaveCount(0)
    await secreto.fill('escrita-para-sql')
    await selector.selectOption('entraPrincipal')
    await expect(secreto, 'lo escrito para la otra clase se vacía').toHaveValue('')
    await expect(secreto, 'el guardado ya no vale').not.toHaveAttribute('placeholder', '(sin cambios)')
    await expect(aviso).toBeVisible()
    await selector.selectOption('sql')
    await expect(secreto, 'de vuelta: lo de antes').toHaveAttribute('placeholder', '(sin cambios)')
    await expect(aviso).toHaveCount(0)
    await selector.selectOption('entraPrincipal')
    await d.locator('[data-campo="user"]').fill('1a2b3c4d-1111-4222-8333-944455566677')
    await d.locator('button[type="submit"]').click()
    await expect
      .poll(
        () =>
          ventana.evaluate(async (a) => (await window.tessera.db.listar('personal')).find((c) => c.alias === a) ?? null, alias),
        { timeout: 15_000 }
      )
      .toMatchObject({ autenticacion: 'entraPrincipal', tieneSecreto: false })
  } finally {
    await sesion?.cerrar()
    await borrarTemporal(agente.raiz)
  }
})

/** La conexión del perfil por su alias, leída del main. */
async function conexionPorAlias(
  ventana: Page,
  alias: string
): Promise<{ id: string; readonly: boolean; tls?: { cifrar: boolean; confiarCertificado: boolean }; database?: string } | null> {
  return ventana.evaluate(
    async (a) => {
      const c = (await window.tessera.db.listar(a.perfil)).find((x) => x.alias === a.alias)
      return c ? { id: c.id, readonly: c.readonly, tls: c.tls, database: c.database } : null
    },
    { perfil: PERFIL, alias }
  )
}

test.describe('explorador de BD: SQL Server', () => {
  let s: SesionTessera | null = null
  let ms: SqlServerEfimero | null = null
  let falso: AgenteFalso | null = null
  let motivoSalto: string | null = null

  test.beforeAll(async () => {
    test.setTimeout(300_000)
    const r = await arrancarSqlServer()
    if (!r.ok) {
      if (r.fallo) throw new Error(r.motivo)
      motivoSalto = `sin SQL Server de pruebas: ${r.motivo}`
      return
    }
    ms = r.ms
    const agente = montarAgenteFalso()
    falso = agente
    const proyecto = crearProyecto(agente.raiz)
    s = await abrirTessera(agente.env, { sembrar: (datos) => sembrarPerfil(datos, proyecto) })
    await s.app.evaluate(({ BrowserWindow }) => {
      const w = BrowserWindow.getAllWindows()[0]
      w.unmaximize()
      w.setSize(1600, 1000)
    })
    await expect(s.ventana.locator('.tabs-projects .project-tab')).toHaveCount(1, { timeout: 30_000 })
  })

  test.beforeEach(() => {
    test.skip(motivoSalto !== null, motivoSalto ?? '')
  })

  test.afterAll(async () => {
    await s?.cerrar()
    ms?.parar()
    if (falso) await borrarTemporal(falso.raiz)
  })

  // (0) EL ALTA POR EL DIÁLOGO. Los campos propios de SQL Server, el dominio que solo sale
  // con cuenta de dominio, la ayuda de solo lectura que no promete lo del servidor, y la
  // prueba contra el certificado autofirmado del contenedor.
  test('(0) alta por el diálogo y «Confiar en el certificado y probar»', async () => {
    const ventana = s!.ventana
    const p = ms!
    await aLaVista(ventana)
    await ventana.locator('.activity-item[title="Bases de datos"]').click()
    await expect(ventana.locator('.db-area:not(.hidden)')).toBeVisible()
    await ventana.locator('.db-arbol button[aria-label="Nueva conexión"]').first().click()
    const d = ventana.locator('.db-conexion-modal')
    await expect(d).toBeVisible()
    await d.locator('.dbc-motor-control select').selectOption('sqlserver')
    await expect(d.locator('[data-campo="port"]'), 'el puerto de SQL Server').toHaveValue('1433')
    await expect(d.locator('[data-campo="instancia"]')).toBeVisible()
    await expect(d.locator('[data-campo="database"]')).toHaveAttribute('placeholder', /opcional/)
    // El dominio solo con cuenta de dominio.
    await expect(d.locator('[data-campo="dominio"]')).toHaveCount(0)
    await d.locator('select[data-campo="autenticacion"]').selectOption('ntlm')
    await expect(d.locator('[data-campo="dominio"]')).toBeVisible()
    await d.locator('select[data-campo="autenticacion"]').selectOption('sql')
    await expect(d.locator('[data-campo="dominio"]')).toHaveCount(0)
    // El cifrado: cifrar y verificar por defecto.
    await expect(d.getByRole('switch', { name: 'Cifrar la conexión' })).toHaveAttribute('aria-checked', 'true')
    const confiar = d.getByRole('switch', { name: 'Confiar en el certificado del servidor' })
    await expect(confiar).toHaveAttribute('aria-checked', 'false')
    // Solo lectura PARA LOS AGENTES: aquí lo impone Tessera (tdb), no el servidor.
    await expect(d).toContainText('Tessera impone el modo de solo lectura; para una garantía real, use un usuario con db_datareader')
    await expect(d).toContainText('Usted no tiene esa limitación')

    await d.locator('[data-campo="alias"]').fill(ALIAS)
    await d.locator('[data-campo="host"]').fill(p.host)
    await d.locator('[data-campo="port"]').fill(String(p.port))
    await d.locator('[data-campo="user"]').fill('tessera')
    await d.locator('.dbc-pass input').fill(p.contrasena)
    // Sin la casilla de los agentes; la que la lleva es la fija.
    await d.getByRole('switch', { name: 'Solo lectura para los agentes (recomendado)' }).click()

    // «Guardar y probar»: el certificado del contenedor es autofirmado → falla y lo dice.
    await d.getByRole('button', { name: 'Guardar y probar' }).click()
    const prueba = d.locator('.dbc-prueba')
    await expect(prueba).toHaveClass(/\bfalla\b/, { timeout: 60_000 })
    await expect(prueba).toContainText('"Confiar en el certificado del servidor"')
    await d.getByRole('button', { name: 'Confiar en el certificado y probar' }).click()
    await expect(prueba).toHaveClass(/\bok\b/, { timeout: 60_000 })
    await expect(confiar).toHaveAttribute('aria-checked', 'true')
    const c = await conexionPorAlias(ventana, ALIAS)
    expect(c?.tls, 'la casilla se guardó').toEqual({ cifrar: true, confiarCertificado: true })
    expect(c?.database ?? '', 'sin base fija').toBe('')
    await d.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(d).toHaveCount(0)
    await expect(fila(ventana, 'conexion', ALIAS)).toHaveCount(1)
  })

  // (1) EL ÁRBOL SIN BASE FIJA: el nivel «Bases». De partida se ve la base por defecto del
  // login (pruebas) de las seis del servidor; el popover hace visible `ventas`.
  test('(1) árbol sin base fija: nivel «Bases» con su «N de M»', async () => {
    const ventana = s!.ventana
    const conexion = fila(ventana, 'conexion', ALIAS)
    await desplegar(conexion)
    const insignia = conexion.locator('.db-insignia-esquemas')
    await expect(insignia).toHaveText('1 de 6', { timeout: 60_000 })
    await expect(insignia).toHaveAttribute('aria-label', /^Bases visibles/)
    await expect(fila(ventana, 'base', 'pruebas')).toHaveCount(1)
    await expect(fila(ventana, 'base', 'ventas')).toHaveCount(0)
    await insignia.click()
    const emergente = ventana.locator('.db-esquemas-pop')
    await expect(emergente).toBeVisible()
    await expect(emergente.locator('.db-pop-cabecera')).toContainText('Bases de')
    await emergente
      .locator('.db-pop-fila')
      .filter({ has: ventana.locator('.db-pop-nombre', { hasText: /^ventas$/ }) })
      .click()
    await expect(emergente.locator('.db-pop-cuenta')).toHaveText('2 de 6')
    await ventana.keyboard.press('Enter')
    await expect(emergente).toHaveCount(0)
    await expect(insignia).toHaveText('2 de 6')
    await expect(fila(ventana, 'base', 'ventas')).toHaveCount(1)
    // Base → esquema → carpeta → tabla.
    const base = fila(ventana, 'base', 'pruebas')
    await desplegar(base)
    const dbo = await filaTras(ventana, base, 'esquema', 'mssql-dbo', 'dbo')
    await desplegar(dbo)
    const tablas = await filaTras(ventana, dbo, 'carpeta', 'mssql-tablas', 'tablas')
    await desplegar(tablas)
    await filaTras(ventana, tablas, 'objeto', 'mssql-t', 't')
  })

  // (2) ABRIR UNA TABLA de la base: la pestaña (con la base dentro) y sus filas.
  test('(2) abrir una tabla de una base', async () => {
    const ventana = s!.ventana
    await ventana.locator('[data-e2e="mssql-t"]').dblclick()
    await expect(ventana.locator(PESTANAS).filter({ hasText: 't' }).filter({ hasText: `[${ALIAS}]` })).toHaveClass(/\bactive\b/)
    await expect(celda(ventana, 0, 1)).toHaveText('Ana', { timeout: 60_000 })
    await expect(celda(ventana, 2, 1)).toHaveText('Eva')
    await expect(ventana.locator(`${PANE} .db-rejilla-cuerpo .db-rejilla-fila`), 'las tres filas').toHaveCount(3)
  })

  // (3) EL ÁRBOL CON BASE FIJA: como el de PG (esquemas directamente, sin nivel «Bases»).
  test('(3) árbol con base fija: sin nivel «Bases»', async () => {
    const ventana = s!.ventana
    const p = ms!
    const creada = await ventana.evaluate(
      (c) =>
        window.tessera.db.crearConexion({
          profileId: 'personal',
          alias: c.alias,
          motor: 'sqlserver',
          host: c.host,
          port: c.port,
          database: 'pruebas',
          user: 'tessera',
          password: c.password,
          readonly: true,
          autenticacion: 'sql',
          tls: { cifrar: true, confiarCertificado: true }
        }),
      { alias: ALIAS_FIJA, host: p.host, port: p.port, password: p.contrasena }
    )
    expect(creada.tieneSecreto).toBe(true)
    const conexion = fila(ventana, 'conexion', ALIAS_FIJA)
    await expect(conexion).toHaveCount(1)
    await desplegar(conexion)
    const dbo = await filaTras(ventana, conexion, 'esquema', 'fija-dbo', 'dbo')
    // Lo que cuelga de la fija es el esquema, sin una fila de base en medio.
    const tiposBajo = await conexion.evaluate((el) => {
      const filas = Array.from((el.closest('.db-arbol') ?? document).querySelectorAll('.db-fila'))
      const salida: string[] = []
      for (const f of filas.slice(filas.indexOf(el) + 1)) {
        const t = f.getAttribute('data-tipo') ?? ''
        if (t === 'conexion') break
        salida.push(t)
      }
      return salida
    })
    expect(tiposBajo, 'sin nivel «Bases» en la fija').not.toContain('base')
    expect(tiposBajo[0]).toBe('esquema')
    await desplegar(dbo)
    const tablas = await filaTras(ventana, dbo, 'carpeta', 'fija-tablas', 'tablas')
    await desplegar(tablas)
    await filaTras(ventana, tablas, 'objeto', 'fija-t', 't')
  })

  // (4) LA CONSOLA: un lote con alcance de lote (DECLARE) trae DOS conjuntos y un PRINT en
  // UNA sentencia: dos pestañas («Resultado 1» y «Resultado 1.2») y el PRINT en la Salida.
  // Y `USE` cambia la base que dice la barra.
  test('(4) consola: dos conjuntos y un PRINT; USE cambia la base', async () => {
    const ventana = s!.ventana
    await fila(ventana, 'conexion', ALIAS).click()
    await abrirConsolaNueva(ventana, `${MOD}+KeyN`)
    const barra = ventana.locator(`${CONSOLA} .db-consola-barra`)
    await expect(barra).toContainText('Tx: Auto')
    await ejecutarTodoSeleccionado(ventana, "DECLARE @x int = 1;\nSELECT @x AS a;\nSELECT @x + 1 AS b;\nPRINT 'hola desde T-SQL';")
    await esperarFinEjecucion(ventana)
    await expect(ventana.locator(`${CONSOLA} .db-glifo-error`), 'sin errores').toHaveCount(0)
    const pestanas = ventana.locator(`${CONSOLA} .db-resultados-tabs [role="tab"]`)
    await expect(pestanas).toHaveCount(3, { timeout: 30_000 })
    await expect(pestanas.nth(1)).toContainText('Resultado 1')
    await expect(pestanas.nth(2)).toContainText('Resultado 1.2')
    await expect(celdaResultado(ventana, 0, 0), 'la subpestaña activa es la del segundo conjunto').toHaveText('2')
    const salida = await verSalida(ventana)
    await expect(salida.locator('.db-salida-fila', { hasText: 'hola desde T-SQL' })).toHaveCount(1)
    // USE: la barra dice la base nueva, y lo siguiente corre en ella.
    const dato = ventana.locator(`${CONSOLA} .db-consola-esquema`)
    await expect(dato).toHaveText('pruebas', { timeout: 15_000 })
    await ejecutarTodoSeleccionado(ventana, 'USE ventas')
    await esperarFinEjecucion(ventana)
    await expect(dato).toHaveText('ventas', { timeout: 15_000 })
    await ejecutarTodoSeleccionado(ventana, 'SELECT importe FROM dbo.pedidos')
    await esperarFinEjecucion(ventana)
    await expect(celdaResultado(ventana, 0, 0)).toHaveText('99.90')
    await ejecutarTodoSeleccionado(ventana, 'USE pruebas')
    await esperarFinEjecucion(ventana)
    await expect(dato).toHaveText('pruebas', { timeout: 15_000 })
  })

  // (5) Tx MANUAL: el UPDATE queda pendiente (se ve en la MISMA consola) y Rollback lo
  // deshace.
  test('(5) Tx Manual: UPDATE pendiente y Rollback', async () => {
    const ventana = s!.ventana
    const modo = ventana.locator(`${CONSOLA} .db-consola-tx-modo`)
    const barraTx = ventana.locator(`${CONSOLA} .db-consola-tx`)
    await modo.click()
    await expect(modo).toHaveAttribute('aria-pressed', 'true')
    await expect(ventana.locator(`${CONSOLA} .db-consola-barra`)).toContainText('Tx: Manual')
    await ejecutarTodoSeleccionado(ventana, "UPDATE dbo.t SET nombre = N'Cambiada' WHERE id = 1")
    await esperarFinEjecucion(ventana)
    await expect(barraTx).toContainText('Tx pendiente', { timeout: 15_000 })
    await ejecutarTodoSeleccionado(ventana, 'SELECT nombre FROM dbo.t WHERE id = 1')
    await esperarFinEjecucion(ventana)
    await expect(celdaResultado(ventana, 0, 0)).toHaveText('Cambiada')
    await ventana.locator(`${CONSOLA} button.db-consola-rollback`).click()
    await expect(barraTx).toHaveCount(0, { timeout: 15_000 })
    await ejecutarTodoSeleccionado(ventana, 'SELECT nombre FROM dbo.t WHERE id = 1')
    await esperarFinEjecucion(ventana)
    await expect(celdaResultado(ventana, 0, 0), 'tras Rollback, como estaba').toHaveText('Ana')
    expect(ms!.sql("SELECT nombre FROM pruebas.dbo.t WHERE id = 1;\nGO\n").out, 'el servidor no vio el cambio').toContain('Ana')
  })

  // (6) «SOLO LECTURA PARA LOS AGENTES» (la fija): la casilla limita a `tdb`,
  // no al usuario. La barra lo INFORMA («Solo lectura (agentes)») y un INSERT desde la consola entra; se
  // borra después para dejar la tabla con sus tres filas.
  test('(6) con «Solo lectura para los agentes», el INSERT del usuario entra', async () => {
    const ventana = s!.ventana
    await fila(ventana, 'conexion', ALIAS_FIJA).click()
    await abrirConsolaNueva(ventana, `${MOD}+KeyN`)
    await expect(ventana.locator(`${CONSOLA} .db-consola-barra`)).toContainText('Solo lectura (agentes)')
    await ejecutarTodoSeleccionado(ventana, "INSERT INTO dbo.t VALUES (4, N'Del usuario')")
    await esperarFinEjecucion(ventana)
    await expect(ventana.locator(`${CONSOLA} .db-glifo-error`), 'la escritura NO se rechaza').toHaveCount(0)
    expect(ms!.sql('SELECT COUNT(*) FROM pruebas.dbo.t;\nGO\n').out.trim(), 'el servidor la ve').toContain('4')
    await ejecutarTodoSeleccionado(ventana, 'DELETE FROM dbo.t WHERE id = 4')
    await esperarFinEjecucion(ventana)
    await ejecutarTodoSeleccionado(ventana, 'SELECT COUNT(*) FROM dbo.t')
    await esperarFinEjecucion(ventana)
    await expect(celdaResultado(ventana, 0, 0), 'y vuelve a sus tres filas').toHaveText('3')
  })

  // (7) UN BLOQUEO NO CUELGA LA PESTAÑA. Con un UPDATE sin confirmar en la consola de la
  // conexión de escritura, refrescar la pestaña de `t` espera el tope (LOCK_TIMEOUT) y
  // enseña el aviso con «Reintentar» y «Leer sin esperar»; leer sin esperar enseña lo NO
  // confirmado, con su marca en la barra. Rollback al final.
  test('(7) bloqueo: «Leer sin esperar» enseña lo no confirmado', async () => {
    test.setTimeout(120_000)
    const ventana = s!.ventana
    // La consola de la conexión de escritura (sigue en Tx Manual).
    await ventana.locator(PESTANAS).filter({ hasText: 'consola' }).filter({ hasText: `[${ALIAS}]` }).first().click()
    await esperarConsolaLista(ventana)
    await ejecutarTodoSeleccionado(ventana, "UPDATE dbo.t SET nombre = N'Sin confirmar' WHERE id = 2")
    await esperarFinEjecucion(ventana)
    await expect(ventana.locator(`${CONSOLA} .db-consola-tx`)).toContainText('Tx pendiente', { timeout: 15_000 })
    // La pestaña de la tabla: refrescar la lee otra sesión, que choca con el bloqueo.
    await ventana.locator(PESTANAS).filter({ hasText: `[${ALIAS}]` }).filter({ hasNotText: 'consola' }).first().click()
    await ventana.locator(`${PANE} button[aria-label="Refrescar"]`).first().click()
    const aviso = ventana.locator(`${PANE} .db-datos-aviso`)
    await expect(aviso).toContainText('bloqueada', { timeout: 60_000 })
    await expect(aviso.getByRole('button', { name: 'Reintentar' })).toBeVisible()
    await aviso.getByRole('button', { name: 'Leer sin esperar' }).click()
    await expect(celda(ventana, 1, 1), 'se ve lo no confirmado').toHaveText('Sin confirmar', { timeout: 30_000 })
    await expect(ventana.locator(`${PANE} .db-barra`)).toContainText('leída sin esperar')
    // Deshacer en la consola.
    await ventana.locator(PESTANAS).filter({ hasText: 'consola' }).filter({ hasText: `[${ALIAS}]` }).first().click()
    await ventana.locator(`${CONSOLA} button.db-consola-rollback`).click()
    await expect(ventana.locator(`${CONSOLA} .db-consola-tx`)).toHaveCount(0, { timeout: 15_000 })
  })
})
