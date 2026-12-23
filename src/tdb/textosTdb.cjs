// =============================================================================
// Los textos de `tdb` que lee una persona o el agente (ayuda, errores, avisos y la salida de
// texto), en español y en inglés. `textosTdb()` elige por `TESSERA_IDIOMA`, que deja el main en
// el entorno: 'en' es inglés y cualquier otra cosa, español. Los valores del `--json` no pasan
// por aquí. Sin dependencias; lo usan los `tdb*.cjs` y los errores de Entra del adaptador de SQL Server.
// Decisiones: docs/decisiones/app/idioma.md
// =============================================================================
'use strict'

const es = {
  // --- tdb.cjs ---
  soloLecturaNoConsulta: (alias, permitidas) =>
    `"${alias}" es de SOLO LECTURA y esa sentencia no es una consulta.\n` + `    Permitidas: ${permitidas}.`,
  faltaArgumento: (nombre) => `Falta el argumento <${nombre}>. Use 'tdb help'.`,
  argAlias: 'alias',
  argSql: 'SQL',
  argTabla: 'tabla',
  stdinVacio: 'No llegó nada por la entrada estándar.\n' + "    Desde bash:  tdb query <base> --stdin <<'SQL'  …  SQL",
  faltaRutaFile: 'Falta la ruta después de --file.',
  noExisteArchivo: (ruta) => `No existe el archivo "${ruta}".`,
  archivoVacio: (ruta) => `El archivo "${ruta}" está vacío.`,
  sqlExpandido:
    'Su shell parece haber expandido una variable DENTRO del SQL: la consulta contiene\n' +
    '    una ruta del sistema incrustada. Suele ocurrir en cmd.exe con un LIKE que\n' +
    '    contiene %algo%, y no daría error: devolvería otras filas.\n' +
    '\n' +
    '    Envíelo por la entrada estándar, que no pasa por ningún analizador del shell:\n' +
    "      tdb query <base> --stdin <<'SQL'  …  SQL",
  comandoDesconocido: (cmd) => `Comando desconocido: "${cmd}". Use 'tdb help'.`,

  // --- tdbAyuda.cjs ---
  ayudaClaves: (kv) => `
  En ${kv}, query acepta comandos de redis-cli, con sus comillas; varios, uno por
  línea (se ejecutan en orden y se detienen en el primer error; # inicia un comentario).
  "SELECT <n>" cambia de base para las líneas siguientes.

    tdb query miredis "HGETALL usuario:1"
    tdb query miredis --stdin <<'REDIS'
    SELECT 1
    TYPE "clave con espacios"
    LRANGE cola:tareas 0 9
    REDIS

  tdb schema <alias> ["<patrón>"] lista las claves (un SCAN acotado, nunca KEYS) con su tipo
  y su TTL; no hay tablas, así que el comando describe no se aplica. En este tipo de
  conexión tdb SOLO LEE, también en las conexiones de escritura: se admiten los comandos
  de lectura (GET, HGETALL, SCAN, TYPE…); KEYS, CONFIG, FLUSHALL y toda escritura se
  rechazan siempre. Para escribir, utilice la consola de Tessera.
`,
  ayudaDocumentos: (docs) => `
  En ${docs}, query acepta la sintaxis de mongosh, INTERPRETADA (no se ejecuta
  JavaScript): una sentencia por comando, y "use <base>" en la primera línea para otra base.

    tdb query mimongo "db.clientes.find({ nombre: 'Ana' }).sort({ edad: -1 }).limit(5)"

  Con operadores ($gt, $group…), use --stdin: el shell expandiría el $.

    tdb query mimongo --stdin <<'JS'
    use otra
    db.pedidos.aggregate([{ $group: { _id: '$cliente', n: { $sum: 1 } } }])
    JS

  En estas conexiones tdb impone el modo de solo lectura: se admiten find, aggregate sin
  $out ni $merge, countDocuments, distinct…; la garantía real es usar un usuario con el rol read.
`,
  ayuda: (limite, sinCandado, documentos, claves) => `
  tdb — consulta las bases de datos configuradas en Tessera (perfil activo)

    tdb ls                          Listar las conexiones montadas en esta sesión
    tdb doctor                      Diagnosticar por qué no funciona (shell, contexto, PATH)
    tdb test <alias>                Comprobar que la conexión responde
    tdb query <alias> "<SQL>"       Ejecutar una consulta (tope ${limite} filas)
    tdb schema <alias>              Tablas y claves foráneas de la base
    tdb describe <alias> <TABLA>    Columnas, tipos, PK y referencias
    tdb sessions <alias>            Sesiones abiertas de su usuario
    tdb driver ls | install <id>    Clientes de base de datos

  Opciones:
    --json          Salida JSON (para uso automatizado)
    --limit N       Cambiar el tope de filas de 'query'
    --stdin         El SQL entra por la entrada estándar, no por la línea de comandos
    --file <ruta>   El SQL se lee de un archivo

  SQL LARGO O CON SÍMBOLOS: envíelo por --stdin. En la línea de comandos el SQL
  pasa por el analizador del shell y cada shell lo altera a su manera (cmd expande
  %VAR%, bash expande $ y comillas). Desde bash, con el delimitador entrecomillado:

    tdb query mibase --stdin <<'SQL'
    SELECT * FROM clientes WHERE nombre LIKE '%García%'
    SQL

  Las conexiones son de SOLO LECTURA salvo que se indique lo contrario en Tessera:
  el rechazo lo hace el servidor (en una base de archivo, la guardia de Tessera),
  no este comando. ${sinCandado} no tiene ese candado: ahí lo impone tdb, que rechaza
  toda escritura, todo EXEC y toda transacción antes de enviar, y revierte cada lote.
  En ${sinCandado}, GO en su propia línea separa lotes, como en sqlcmd.
${documentos}${claves}`,

  // --- tdbSalida.cjs ---
  sinFilas: '  (sin filas)',
  binario: (n) => `<binario ${n} bytes>`,

  // --- tdbRegistro.cjs (copia de los textos de `mensajesRegistro.ts` del main) ---
  formatoAjeno:
    'Este tdb no reconoce el formato del registro de conexiones (db-connections.json),\n' +
    '    así que no ve ninguna. Puede venir de una versión más nueva de Tessera (actualice\n' +
    '    Tessera para usarlas) o de una edición manual del archivo; Tessera no lo modifica.',
  ilegibleNoJson: 'no es JSON válido',
  ilegibleNoAbre: (codigo) => `no se pudo abrir (${codigo})`,
  respaldoInservible: ', y su copia de respaldo (db-connections.json.bak) tampoco sirve',
  respaldoLegible:
    ', y su copia de respaldo (db-connections.json.bak), aunque se lee, no se usa: la próxima ' +
    'escritura sustituiría el registro sin haber podido guardarlo aparte',
  remedioRoto: 'corríjalo (suele ser una edición manual: una coma de más, una comilla sin cerrar)',
  remedioInaccesible: 'revise sus permisos, o si otro programa lo tiene abierto en exclusiva,',
  registroIlegible: (que, copia, remedio) =>
    `Este tdb no puede leer el registro de conexiones (db-connections.json): ${que}${copia}, ` +
    'así que no ve ninguna. Tessera no lo modifica para no perder su contenido: ' +
    `${remedio} y reinicie Tessera, que lo lee al iniciar.`,

  // --- tdbContexto.cjs ---
  sinContexto:
    'Esta terminal no lleva el contexto de bases de datos de Tessera.\n' +
    '    Suele deberse a una de estas dos causas:\n' +
    '      - La terminal se abrió ANTES de montar la base. Use "Reiniciar terminal" en la\n' +
    '        terminal inferior, o "Reiniciar" en la cabecera del agente.\n' +
    '      - No es una terminal de Tessera (una consola abierta fuera de la app).\n' +
    '\n' +
    '    Diagnóstico completo:  tdb doctor',

  // --- tdbConexiones.cjs ---
  sinNombre: '(sin nombre)',
  motorDesconocidoNombre: 'desconocido',
  unaDeOtroPerfil: 'una conexión de otro perfil',
  idRepetido: (nombre, otra) =>
    `"${nombre}" comparte su identificador con ${otra}: este tdb no puede distinguirlas\n` +
    '    y usa la primera del registro. Tessera la conserva sin cambios; elimínela desde\n' +
    '    Tessera si sobra.',
  motorDesconocido: (nombre, motor) => `"${nombre}" es de un motor (${motor}) que este tdb no conoce: actualice Tessera`,
  formaDesconocida: (nombre) =>
    `"${nombre}" está guardada de una forma que este tdb no reconoce.\n` +
    '    Puede venir de una versión más nueva de Tessera (actualice Tessera para usarla) o de una\n' +
    '    edición manual del archivo; Tessera la conserva sin cambios.',
  ningunaDisponible: '(ninguna)',
  noHayConexion: (alias, disponibles, otras) =>
    `No hay ninguna conexión llamada "${alias}" en este perfil.\n    Disponibles: ${disponibles}` +
    (otras > 0 ? `\n    (y ${otras} que este tdb no sabe usar: tdb ls)` : ''),

  // --- tdbConectar.cjs ---
  destinoCambiadoEntorno: (alias) =>
    `La conexión "${alias}" cambió desde que se abrió esta terminal (su servidor, puerto,\n` +
    '    base o usuario ya no son los de entonces), así que tdb no le manda la contraseña de\n' +
    '    entonces. Reinicie la terminal (o "Reiniciar" en la cabecera del agente) para usarla;\n' +
    '    si el problema persiste (db-connections.json se editó manualmente con Tessera abierta), reinicie Tessera.',
  destinoCambiadoPuente: (alias) =>
    `La conexión "${alias}" del registro no es la que tiene cargada Tessera (cambió mientras\n` +
    '    tdb la leía, o se editó db-connections.json manualmente con Tessera abierta), así que tdb no\n' +
    '    le envía su contraseña. Vuelva a intentarlo; si el problema persiste, reinicie Tessera.',
  puenteNoRespondeOpcional: (alias) =>
    `El puente de Tessera no responde, así que tdb no puede saber si "${alias}" tiene contraseña.\n` +
    `    Reinicie la terminal; si el problema persiste, reinicie Tessera.  (tdb doctor)`,
  secretoNoLlego: (alias) =>
    `"${alias}" tiene contraseña guardada, pero no llegó a esta terminal (se guardó después\n` +
    '    de abrirla). Reinicie la terminal (o "Reiniciar" en la cabecera del agente) para usarla.',
  puenteNoRespondeObligatorio: (alias) =>
    `El puente de Tessera no responde, así que no hay credenciales para "${alias}".\n` +
    `    La contraseña SÍ está guardada; lo que falla es la conexión con Tessera.\n` +
    `    Reinicie la terminal; si el problema persiste, reinicie Tessera.  (tdb doctor)`,
  sinContrasena: (alias) =>
    `No hay contraseña para "${alias}" en esta sesión.\n` +
    `    Guárdela con "Editar conexión…" en la vista Bases de datos de Tessera y vuelva a abrir la terminal.`,
  tunelSinPuente: (alias) =>
    `"${alias}" va por un túnel SSH, y ese túnel lo abre Tessera: esta terminal no puede comunicarse con Tessera\n` +
    '    (el puente no responde o no está). Reinicie la terminal; si el problema persiste, reinicie Tessera.  (tdb doctor)',
  tunelFallo: (alias, detalle) => `No se pudo abrir el túnel SSH de "${alias}": ${detalle}`,
  tunelSinRespuesta: 'Tessera no respondió a tiempo.',

  // --- tdbConsulta.cjs ---
  responde: (alias, ms, modo) => `\n  ✓ ${alias} responde en ${ms} ms (${modo})`,
  avisoTest: (aviso) => `    Aviso: ${aviso}\n`,
  sinDocumentos: '  (sin documentos)',
  documentos: (n, hayMas) =>
    hayMas ? `  ${n} documento(s) (TOPE alcanzado: hay más; use --limit N para ver más)\n` : `  ${n} documento(s)\n`,
  filas: (n, tope) => (tope ? `\n  ${n} filas (TOPE alcanzado; use --limit N para ver más)\n` : `\n  ${n} fila(s)\n`),
  conjunto: (i, n) => `  Conjunto ${i} de ${n}:\n`,
  salidaServidor: '  Salida del servidor:',

  // --- tdbEsquema.cjs ---
  clavesSinInfo: '\n  No se pueden leer las claves por base (sin permiso para INFO).',
  basesConClaves: '\n  Bases con claves:\n',
  marcaActual: '◄ actual',
  otraBaseClaves: '\n  Para otra base, "SELECT <n>" en la primera línea del query.',
  filtroPatron: (patron) => `, patrón ${patron}`,
  clavesDe: (alias, base, filtro, n, hayMas) => `\n  Claves de ${alias} (base ${base}${filtro}) — ${n}${hayMas ? ' (hay más)' : ''}\n`,
  ningunaClave: (hayMas) => (hayMas ? '  (ninguna en lo recorrido; hay más por recorrer)' : '  (ninguna)'),
  topeScan: (alias) => [
    `\n  TOPE: el SCAN no se recorrió entero. Acote con un patrón (tdb schema ${alias} "usuario:*")`,
    '  o use --limit N para ver más.'
  ],
  sinTablasClaves: (etiqueta, alias) =>
    `\n  ${etiqueta} no tiene tablas ni claves foráneas. Para consultar una clave:  tdb query ${alias} "TYPE <clave>"\n`,
  coleccionesDe: (alias, base, n) => `\n  Colecciones de ${alias}${base ? ` (base ${base})` : ''} — ${n}\n`,
  noFijaBase: (alias, actual) => `\n  "${alias}" no fija base: lo anterior es de "${actual}". Bases a las que puede acceder:\n`,
  otraBaseDocumentos: (alias) => [
    '\n  Para consultar otra base, "use <BASE>" en la primera línea de la sentencia; y aquí:',
    `    tdb describe ${alias} <BASE>.<COLECCION>`
  ],
  sinForaneasDocumentos: (etiqueta) => [
    `\n  ${etiqueta} no tiene claves foráneas: las referencias entre colecciones`,
    '  son una convención de la aplicación ($lookup).'
  ],
  camposDeColeccion: (alias) => `\n  Campos e índices de una colección:  tdb describe ${alias} <COLECCION>\n`,
  esquemaDe: (alias, n) => `\n  Esquema de ${alias} — ${n} tabla(s)\n`,
  foraneas: (n) => `\n  Claves foráneas (${n}):\n`,
  otraBaseSql: (alias) => [
    '\n  Las tablas de otra base se nombran base.esquema.tabla, también aquí:',
    `    tdb describe ${alias} <BASE>.<ESQUEMA>.<TABLA>`
  ],
  detalleTabla: (alias) => `\n  Detalle de una tabla:  tdb describe ${alias} <TABLA>\n`,
  coleccionNoExiste: (tabla, alias, usuario) =>
    `La colección "${tabla}" no existe en "${alias}"${usuario ? ` o no es visible para ${usuario}` : ''}.`,
  tablaNoVisible: (tabla, usuario) => `La tabla "${tabla}" no existe o no es visible para ${usuario}.`,
  tablaNoExiste: (tabla, alias) => `La tabla "${tabla}" no existe en "${alias}".`,
  muestraDocumentos: '\n  Campos de primer nivel de una MUESTRA de documentos: un campo poco frecuente puede no aparecer.',
  indices: '\n  Índices:\n',
  referencias: '\n  Referencias:\n',
  si: 'sí',
  no: 'no',
  sesionesSql: (usuario, alias) => `\n  Sesiones abiertas de ${usuario} en ${alias}:\n`,
  conexionesClaves: (usuario, alias) => `\n  Conexiones de ${usuario ? usuario : 'default'} en ${alias}:\n`,
  operacionesDocumentos: (usuario, alias) =>
    `\n  Operaciones en curso de ${usuario ? usuario : 'esta conexión (sin usuario)'} en ${alias}:\n`,
  notaSesiones:
    `\n  La última es ESTA consulta y se cerrará al terminar el comando.\n` +
    `  Tessera no mantiene conexiones abiertas entre invocaciones.\n`,

  // --- tdbLs.cjs ---
  columnasLs: ['ALIAS', 'MOTOR', 'DESTINO', 'USUARIO', 'MODO', 'ENTORNO'],
  destinoMotorDesconocido: 'motor desconocido: actualice Tessera',
  destinoFormaDesconocida: 'forma no reconocida (ver debajo)',
  destinoIdRepetido: 'id repetido (ver debajo)',
  sinConexionesEspacio: (n) => [
    '\n  El agente de datos no tiene ninguna base montada.',
    `  El perfil tiene ${n}: móntelas con el botón de bases de`,
    '  datos de su cabecera, y marque las que desee que vea.\n'
  ],
  sinConexionesProyecto: (n) => [
    '\n  Este PROYECTO no tiene ninguna base montada.',
    `  El perfil tiene ${n}: móntelas con el icono de base de`,
    '  datos en la cabecera del agente, y marque las que desee usar aquí.\n'
  ],
  sinConexionesPerfil: [
    '\n  No hay conexiones configuradas en este perfil.',
    '  Añádalas en la vista Bases de datos de Tessera (icono de base de datos).\n'
  ],
  ningunaVisible: ['\n  Ninguna conexión visible en esta sesión.', '  Ejecute  tdb doctor  para ver con qué perfil y ámbito se inició.\n'],
  entornoProduccion: 'PRODUCCIÓN',
  entornoPruebas: 'pruebas',
  entornoDesarrollo: 'desarrollo',
  modoEscritura: 'escritura',
  modoSoloLectura: 'solo lectura',
  avisoProduccion: (lista) => [`\n  PRODUCCIÓN: ${lista}.`, '  No escribas en ella salvo que el usuario lo pida explícitamente.'],
  unaDeOtroPerfilCorta: 'una de otro perfil',
  conQuien: (nombre, otra) => `${nombre} (con ${otra})`,
  noUsablesPorMotor: (lista) => [
    `\n  Requieren una versión más nueva de Tessera: ${lista}.`,
    '  Este tdb no conoce su motor y no puede consultarlas: actualice Tessera.'
  ],
  noUsablesPorForma: (lista) => [
    `\n  No se reconoce cómo están guardadas: ${lista}.`,
    '  Pueden venir de una versión más nueva de Tessera (actualice Tessera para usarlas) o de una',
    '  edición manual del archivo; Tessera las conserva sin cambios. Este tdb no puede consultarlas.'
  ],
  noUsablesPorId: (lista) => [
    `\n  Comparten su identificador con otra conexión: ${lista}.`,
    '  Este tdb no puede distinguirlas y usa la primera del registro; Tessera las conserva',
    '  sin cambios. Elimine desde Tessera la que sobre.'
  ],

  // --- tdbDoctor.cjs ---
  shellDesconocido: 'desconocido (invocación directa, sin atajo)',
  sinAtajo: '(invocación directa, sin atajo)',
  sinPerfil: '(sin TESSERA_PROFILE)',
  sinRegistro: '(sin TESSERA_DB_REGISTRY)',
  sinDrivers: '(sin TESSERA_DB_DRIVERS)',
  rutaHorneada: '(no definida: el atajo usó su ruta incorporada)',
  rutaDelEquipo: '(ruta del equipo: no se muestra dentro del contenedor)',
  carpetaDelEquipo: '[carpeta del equipo]',
  noExisteConRespaldo: '  <-- NO EXISTE (se usa su copia de respaldo, .bak)',
  noExiste: '  <-- NO EXISTE',
  ambitoSinAcotar: 'sin acotar (ve todas las del perfil)',
  ambitoEspacio: 'acotado al agente de datos',
  ambitoProyecto: 'acotado a este proyecto',
  etiquetas: {
    shell: 'shell',
    ejecutable: 'ejecutable',
    guion: 'guion',
    atajo: 'atajo',
    atajoEnPath: 'atajo en PATH',
    perfil: 'perfil',
    registro: 'registro',
    drivers: 'drivers',
    ambito: 'ámbito',
    puente: 'puente',
    conexiones: 'conexiones',
    secretos: 'secretos'
  },
  enPath: (posicion) => `sí (posición ${posicion})`,
  noEnPath: 'NO',
  estadoPuente: (estado) => estado,
  conexionesVisibles: (visibles, enPerfil) => `${visibles} visibles de ${enPerfil} en el perfil`,
  secretosContados: (puente, entorno) => `${puente} del puente, ${entorno} en el entorno`,
  doctorSinContexto: [
    '  ✗ Esta terminal NO lleva el contexto de Tessera.',
    '    Reinicie la terminal (o reinicie el agente) DESPUÉS de montar la base.'
  ],
  doctorRegistroNoExiste: ['  ✗ El registro apunta a un archivo que no existe.', '    Puede que la terminal la abriera otra instalación de Tessera.'],
  doctorPuenteCaido: [
    '  ✗ El puente de Tessera no responde.',
    '    La lista puede estar desactualizada y no habrá contraseñas.',
    '    Reinicie la terminal; si el problema persiste, reinicie Tessera.'
  ],
  doctorSinBasesEspacio: '  ! Contexto correcto, pero el agente de datos no tiene ninguna base montada.',
  doctorSinBasesProyecto: '  ! Contexto correcto, pero este proyecto no tiene ninguna base montada.',
  doctorMontalas: '    Móntelas con el icono de base de datos en la cabecera del agente.',
  doctorOtroDestino: (lista) => `Cambiaron desde que Tessera entregó su contraseña: ${lista}. ` + 'tdb no se la manda a su destino actual.',
  doctorRecargaOReinicia: '    Reinicie la terminal (o reinicie el agente); si el problema persiste, reinicie Tessera.',
  doctorSinContrasena: [
    '  ! Hay conexiones visibles sin contraseña en esta sesión.',
    '    Guárdela con "Editar conexión…" en la vista Bases de datos y reinicie la terminal.'
  ],
  doctorFaltaArchivo: (lista) => `No se encuentra el archivo de: ${lista}.`,
  doctorArchivoMovido: '    Se movió, se borró o está en un disco desconectado. tdb test <nombre> dice cuál.',
  doctorTodoBien: '  ✓ Todo en orden. Pruebe:  tdb ls',
  doctorRespaldo: (formatoAjeno) =>
    'El registro (db-connections.json) no existe: se usa su copia de respaldo (db-connections.json.bak)' +
    (formatoAjeno ? '.' : ', y Tessera lo recreará en su próxima escritura.'),

  // --- tdbDriver.cjs ---
  columnasDrivers: ['ID', 'NOMBRE', 'MB', 'CUBRE', 'ESTADO'],
  instalado: 'instalado',
  noInstalado: 'no instalado',
  servidorRespondio: (estado, texto) => `el servidor respondió ${estado} ${texto}`,
  noEsZip: 'lo descargado no es un ZIP',
  descomprimiendo: '  Descomprimiendo…',
  paqueteSinCentinela: (centinela) => `el paquete no contiene ${centinela}`,
  driverDesconocido: (id) => `Driver desconocido: "${id}". Consulte los disponibles con: tdb driver ls`,
  yaInstalado: (nombre) => `\n  ${nombre} ya está instalado.\n`,
  sinCarpetaDrivers: (variable) => 'No se puede determinar dónde instalar los drivers (falta ' + variable + ').',
  dmgLoInstalaTessera: (nombre) =>
    `${nombre} se publica como imagen de disco y lo instala Tessera:\n` +
    `    "Descargar" en "Clientes de base de datos", en el diálogo de la conexión (vista Bases de datos).`,
  descargando: (nombre, mb) => `\n  Descargando ${nombre} (${mb} MB)…`,
  instaladoEn: (nombre, destino) => `\n  ✓ ${nombre} instalado en ${destino}\n`,
  noSeInstalo: (nombre, motivo) =>
    `No se pudo instalar ${nombre}: ${motivo}\n` +
    `    Alternativa: descárguelo manualmente y regístrelo con "Seleccionar carpeta…" en\n` +
    `    "Clientes de base de datos", en el diálogo de la conexión (vista Bases de datos).`,
  subcomandoDriver: (sub) => `Subcomando de driver desconocido: "${sub}". Use ls | install.`,
  // --- SQL Server con Microsoft Entra (entraSqlserver.cjs, sqlserverComun.cjs, sqlserver.cjs) ---
  entra: {
    modoTdb: 'nativo, Microsoft Entra (entidad de servicio)',
    sinIdAplicacion: 'La conexión usa Microsoft Entra pero no tiene el id. de la aplicación.',
    sinSecreto: 'La conexión usa Microsoft Entra pero no tiene el secreto de cliente.',
    sinCifradoVerificado:
      'Con Microsoft Entra la conexión tiene que cifrarse y verificar el certificado del servidor: el token de acceso viaja al servidor. Edite la conexión.',
    sinToken: 'Microsoft Entra no concedió el token de acceso.',
    rechazoToken: (causa) => `Microsoft Entra no concedió el token de acceso: ${causa}`,
    sinDetalle: 'sin detalle',
    respuestaSinToken: 'respuesta sin token',
    destinoNoAdmitido: (motivo) =>
      `El servidor pidió iniciar sesión con Microsoft Entra en un destino no admitido (${motivo}); no se envió el secreto.`,
    motivoSinInquilino: 'no indicó el inquilino ni el recurso',
    motivoNoEsUrl: 'la dirección de inicio de sesión no es una URL',
    motivoSinHttps: 'no usa https',
    motivoUsuarioOPuerto: 'lleva usuario o puerto',
    motivoConsultaOFragmento: 'lleva consulta o fragmento',
    motivoHostAjeno: (host) => `el host ${host} no es de Microsoft Entra`,
    motivoRutaNoInquilino: 'la ruta no es solo el identificador del inquilino',
    motivoRecursoAjeno: (recurso) => `el recurso ${recurso} no es el de SQL`,
    motivoAlcanceAjeno: 'el alcance pedido no es el del recurso',
    otraVersionTedious: (esperada, instalada) =>
      `El inicio de sesión con Microsoft Entra está escrito para tedious ${esperada} y está instalado ${instalada}.`,
    sinFedAuthInfo: (version) =>
      `tedious ${version} no expone la respuesta de autenticación federada: no se puede iniciar sesión con Microsoft Entra.`
  }
}

/** Los estados del puente de `ctx.puente` (valores internos) tal como se leen en inglés. */
const PUENTE_EN = {
  vivo: 'alive',
  'no responde': 'not responding',
  'sin puente': 'no bridge',
  'esperado pero sin datos en el entorno': 'expected, but missing from the environment'
}

const en = {
  soloLecturaNoConsulta: (alias, permitidas) =>
    `"${alias}" is READ-ONLY and that statement is not a query.\n` + `    Allowed: ${permitidas}.`,
  faltaArgumento: (nombre) => `Missing argument <${nombre}>. See 'tdb help'.`,
  argAlias: 'alias',
  argSql: 'SQL',
  argTabla: 'table',
  stdinVacio: 'Nothing was received on standard input.\n' + "    From bash:  tdb query <db> --stdin <<'SQL'  …  SQL",
  faltaRutaFile: 'Missing path after --file.',
  noExisteArchivo: (ruta) => `The file "${ruta}" does not exist.`,
  archivoVacio: (ruta) => `The file "${ruta}" is empty.`,
  sqlExpandido:
    'Your shell seems to have expanded a variable INSIDE the SQL: the query has a\n' +
    '    system path embedded in it. This usually happens in cmd.exe with a LIKE that\n' +
    '    contains %something%, and it would not fail: it would return different rows.\n' +
    '\n' +
    '    Pass it through standard input, which bypasses every parser:\n' +
    "      tdb query <db> --stdin <<'SQL'  …  SQL",
  comandoDesconocido: (cmd) => `Unknown command: "${cmd}". See 'tdb help'.`,

  ayudaClaves: (kv) => `
  In ${kv}, query accepts redis-cli commands, with their quoting; several, one per
  line (they run in order and stop at the first error; # starts a comment).
  "SELECT <n>" switches the database for the following lines.

    tdb query myredis "HGETALL user:1"
    tdb query myredis --stdin <<'REDIS'
    SELECT 1
    TYPE "key with spaces"
    LRANGE queue:tasks 0 9
    REDIS

  tdb schema <alias> ["<pattern>"] lists the keys (a bounded SCAN, never KEYS) with their
  type and TTL; there are no tables, so describe does not apply. Here tdb ONLY READS, even
  on write connections: read commands are allowed (GET, HGETALL, SCAN, TYPE…), but KEYS,
  CONFIG, FLUSHALL and all writes are rejected. To write, use the Tessera console.
`,
  ayudaDocumentos: (docs) => `
  In ${docs}, query accepts mongosh syntax, INTERPRETED (no JavaScript is run):
  one statement per command, and "use <db>" on the first line to switch databases.

    tdb query mymongo "db.customers.find({ name: 'Ana' }).sort({ age: -1 }).limit(5)"

  With operators ($gt, $group…), use --stdin: the shell would expand the $.

    tdb query mymongo --stdin <<'JS'
    use other
    db.orders.aggregate([{ $group: { _id: '$customer', n: { $sum: 1 } } }])
    JS

  Here tdb enforces read-only: find, aggregate without $out or $merge, countDocuments,
  distinct… are allowed; the real guarantee is a user with the read role.
`,
  ayuda: (limite, sinCandado, documentos, claves) => `
  tdb — query the databases configured in Tessera (active profile)

    tdb ls                          List the connections mounted in this session
    tdb doctor                      Diagnose problems (shell, context, PATH)
    tdb test <alias>                Check that the connection responds
    tdb query <alias> "<SQL>"       Run a query (limit ${limite} rows)
    tdb schema <alias>              List tables and foreign keys
    tdb describe <alias> <TABLE>    Show columns, types, PK and references
    tdb sessions <alias>            List your user's open sessions
    tdb driver ls | install <id>    Manage database clients

  Options:
    --json          JSON output (for automated use)
    --limit N       Change the row limit for 'query'
    --stdin         Read the SQL from standard input, not from the command line
    --file <path>   Read the SQL from a file

  LONG SQL OR SQL WITH SYMBOLS: pass it with --stdin. On the command line the SQL
  goes through the shell's parser, and each shell mangles it in its own way (cmd
  expands %VAR%, bash expands $ and quotes). From bash, quote the delimiter:

    tdb query mydb --stdin <<'SQL'
    SELECT * FROM customers WHERE name LIKE '%García%'
    SQL

  Connections are READ-ONLY unless marked otherwise in Tessera: the server enforces it
  (for a file database, Tessera's guard does), not this command. ${sinCandado} has
  no such lock: there tdb enforces it, rejecting every write, every EXEC and every
  transaction before sending, and rolling back each batch.
  In ${sinCandado}, GO on its own line separates batches, as in sqlcmd.
${documentos}${claves}`,

  sinFilas: '  (no rows)',
  binario: (n) => `<binary ${n} bytes>`,

  formatoAjeno:
    'This tdb does not recognize the format of the connections registry (db-connections.json),\n' +
    '    so it sees none of them. It might come from a newer version of Tessera (update\n' +
    '    to use them) or from a manual edit of the file; Tessera does not modify it.',
  ilegibleNoJson: 'it is not valid JSON',
  ilegibleNoAbre: (codigo) => `it could not be opened (${codigo})`,
  respaldoInservible: ', and its backup copy (db-connections.json.bak) is not usable either',
  respaldoLegible:
    ', and its backup copy (db-connections.json.bak), although readable, is not used: the next ' +
    'write would replace the registry without saving a copy first',
  remedioRoto: 'fix it (it is usually a manual edit: an extra comma, an unclosed quote)',
  remedioInaccesible: 'check its permissions, or whether another program has it open exclusively,',
  registroIlegible: (que, copia, remedio) =>
    `This tdb cannot read the connections registry (db-connections.json): ${que}${copia}, ` +
    'so it sees none of them. Tessera does not modify it, to avoid losing its contents: ' +
    `${remedio} and restart Tessera, which reads it at startup.`,

  sinContexto:
    'This terminal does not have the Tessera database context.\n' +
    '    It is usually one of these two causes:\n' +
    '      - The terminal was opened BEFORE the database was mounted. Use "Restart terminal" on the\n' +
    '        bottom terminal, or "Restart" in the agent header.\n' +
    '      - It is not a Tessera terminal (a console opened outside the app).\n' +
    '\n' +
    '    Full diagnosis:  tdb doctor',

  sinNombre: '(unnamed)',
  motorDesconocidoNombre: 'unknown',
  unaDeOtroPerfil: 'a connection from another profile',
  idRepetido: (nombre, otra) =>
    `"${nombre}" shares its identifier with ${otra}: this tdb cannot tell them apart\n` +
    '    and uses the first one in the registry. Tessera keeps it as is; delete it from\n' +
    '    Tessera if you do not need it.',
  motorDesconocido: (nombre, motor) => `"${nombre}" uses an engine (${motor}) that this tdb does not recognize: update Tessera`,
  formaDesconocida: (nombre) =>
    `"${nombre}" is saved in a format this tdb does not recognize.\n` +
    '    It might come from a newer version of Tessera (update to use it) or from a\n' +
    '    manual edit of the file; Tessera keeps it as is.',
  ningunaDisponible: '(none)',
  noHayConexion: (alias, disponibles, otras) =>
    `There is no connection named "${alias}" in this profile.\n    Available: ${disponibles}` +
    (otras > 0 ? `\n    (and ${otras} this tdb cannot use: tdb ls)` : ''),

  destinoCambiadoEntorno: (alias) =>
    `The connection "${alias}" changed after this terminal was opened (its server, port,\n` +
    '    database or user are no longer the same), so tdb does not send it the password saved\n' +
    '    at that time. Restart the terminal (or "Restart" in the agent header) to use it;\n' +
    '    if the problem persists (db-connections.json was edited manually while Tessera was open), restart Tessera.',
  destinoCambiadoPuente: (alias) =>
    `The connection "${alias}" in the registry is not the one Tessera has loaded (it changed while\n` +
    '    tdb was reading it, or db-connections.json was edited manually while Tessera was open), so tdb\n' +
    '    does not send its password. Try again; if the problem persists, restart Tessera.',
  puenteNoRespondeOpcional: (alias) =>
    `The Tessera bridge is not responding, so tdb cannot tell whether "${alias}" has a password.\n` +
    `    Restart the terminal; if the problem persists, restart Tessera.  (tdb doctor)`,
  secretoNoLlego: (alias) =>
    `"${alias}" has a saved password, but it did not reach this terminal (it was saved after\n` +
    '    the terminal opened). Restart the terminal (or "Restart" in the agent header) to use it.',
  puenteNoRespondeObligatorio: (alias) =>
    `The Tessera bridge is not responding, so there are no credentials for "${alias}".\n` +
    `    The password IS saved; the connection to Tessera is what fails.\n` +
    `    Restart the terminal; if the problem persists, restart Tessera.  (tdb doctor)`,
  sinContrasena: (alias) =>
    `There is no password for "${alias}" in this session.\n` +
    `    Save it with "Edit connection…" in the Tessera Databases view and reopen the terminal.`,
  tunelSinPuente: (alias) =>
    `"${alias}" goes through an SSH tunnel that Tessera opens, and this terminal cannot reach Tessera\n` +
    '    (the bridge is not responding or is missing). Restart the terminal; if the problem persists, restart Tessera.  (tdb doctor)',
  tunelFallo: (alias, detalle) => `Could not open the SSH tunnel for "${alias}": ${detalle}`,
  tunelSinRespuesta: 'Tessera did not respond in time.',

  responde: (alias, ms, modo) => `\n  ✓ ${alias} responds in ${ms} ms (${modo})`,
  avisoTest: (aviso) => `    Warning: ${aviso}\n`,
  sinDocumentos: '  (no documents)',
  documentos: (n, hayMas) => {
    const nombre = n === 1 ? 'document' : 'documents'
    return hayMas ? `  ${n} ${nombre} (LIMIT reached; use --limit N for more)\n` : `  ${n} ${nombre}\n`
  },
  filas: (n, tope) =>
    tope ? `\n  ${n} rows (LIMIT reached; use --limit N for more)\n` : `\n  ${n} row${n === 1 ? '' : 's'}\n`,
  conjunto: (i, n) => `  Result set ${i} of ${n}:\n`,
  salidaServidor: '  Server output:',

  clavesSinInfo: '\n  Cannot read the keys per database (no permission for INFO).',
  basesConClaves: '\n  Databases with keys:\n',
  marcaActual: '◄ current',
  otraBaseClaves: '\n  For another database, put "SELECT <n>" on the first line of the query.',
  filtroPatron: (patron) => `, pattern ${patron}`,
  clavesDe: (alias, base, filtro, n, hayMas) => `\n  Keys in ${alias} (database ${base}${filtro}) — ${n}${hayMas ? ' (there are more)' : ''}\n`,
  ningunaClave: (hayMas) => (hayMas ? '  (none in the scanned range; more remains to scan)' : '  (none)'),
  topeScan: (alias) => [
    `\n  LIMIT: the SCAN was not completed. Narrow it with a pattern (tdb schema ${alias} "user:*")`,
    '  or use --limit N for more.'
  ],
  sinTablasClaves: (etiqueta, alias) =>
    `\n  ${etiqueta} has no tables or foreign keys. To inspect a key:  tdb query ${alias} "TYPE <key>"\n`,
  coleccionesDe: (alias, base, n) => `\n  Collections in ${alias}${base ? ` (database ${base})` : ''} — ${n}\n`,
  noFijaBase: (alias, actual) => `\n  "${alias}" does not set a database: the list above is from "${actual}". Databases you can access:\n`,
  otraBaseDocumentos: (alias) => [
    '\n  To query another database, put "use <DATABASE>" on the first line of the statement; here:',
    `    tdb describe ${alias} <DATABASE>.<COLLECTION>`
  ],
  sinForaneasDocumentos: (etiqueta) => [
    `\n  ${etiqueta} has no foreign keys: references between collections`,
    '  are an application convention ($lookup).'
  ],
  camposDeColeccion: (alias) => `\n  Fields and indexes of a collection:  tdb describe ${alias} <COLLECTION>\n`,
  esquemaDe: (alias, n) => `\n  Schema of ${alias} — ${n} table${n === 1 ? '' : 's'}\n`,
  foraneas: (n) => `\n  Foreign keys (${n}):\n`,
  otraBaseSql: (alias) => [
    '\n  Tables in another database are named database.schema.table, here too:',
    `    tdb describe ${alias} <DATABASE>.<SCHEMA>.<TABLE>`
  ],
  detalleTabla: (alias) => `\n  Details of a table:  tdb describe ${alias} <TABLE>\n`,
  coleccionNoExiste: (tabla, alias, usuario) =>
    `The collection "${tabla}" does not exist in "${alias}"${usuario ? ` or is not visible to ${usuario}` : ''}.`,
  tablaNoVisible: (tabla, usuario) => `The table "${tabla}" does not exist or is not visible to ${usuario}.`,
  tablaNoExiste: (tabla, alias) => `The table "${tabla}" does not exist in "${alias}".`,
  muestraDocumentos: '\n  Top-level fields from a SAMPLE of documents: a rare field might not appear.',
  indices: '\n  Indexes:\n',
  referencias: '\n  References:\n',
  si: 'yes',
  no: 'no',
  sesionesSql: (usuario, alias) => `\n  Open sessions of ${usuario} on ${alias}:\n`,
  conexionesClaves: (usuario, alias) => `\n  Connections of ${usuario ? usuario : 'the default user'} on ${alias}:\n`,
  operacionesDocumentos: (usuario, alias) =>
    `\n  Operations in progress for ${usuario ? usuario : 'this connection (no user)'} on ${alias}:\n`,
  notaSesiones:
    `\n  The last one is THIS query; it ends when the command finishes.\n` +
    `  Tessera does not keep connections open between invocations.\n`,

  columnasLs: ['ALIAS', 'ENGINE', 'TARGET', 'USER', 'MODE', 'ENVIRONMENT'],
  destinoMotorDesconocido: 'unknown engine: update Tessera',
  destinoFormaDesconocida: 'unrecognized format (see below)',
  destinoIdRepetido: 'duplicate id (see below)',
  sinConexionesEspacio: (n) => [
    '\n  The data agent has no database mounted.',
    `  The profile has ${n}: mount them with the databases button`,
    '  in its header, and select the ones you want it to see.\n'
  ],
  sinConexionesProyecto: (n) => [
    '\n  This PROJECT has no database mounted.',
    `  The profile has ${n}: mount them with the database icon`,
    '  in the agent header, and select the ones you want here.\n'
  ],
  sinConexionesPerfil: [
    '\n  There are no connections configured in this profile.',
    '  Add them in the Tessera Databases view (database icon).\n'
  ],
  ningunaVisible: ['\n  No connection is visible in this session.', '  Run  tdb doctor  to see which profile and scope it started with.\n'],
  entornoProduccion: 'PRODUCTION',
  entornoPruebas: 'testing',
  entornoDesarrollo: 'development',
  modoEscritura: 'write',
  modoSoloLectura: 'read-only',
  avisoProduccion: (lista) => [`\n  PRODUCTION: ${lista}.`, '  Do not write to it unless the user explicitly asks for it.'],
  unaDeOtroPerfilCorta: 'one from another profile',
  conQuien: (nombre, otra) => `${nombre} (with ${otra})`,
  noUsablesPorMotor: (lista) => [
    `\n  They need a newer version of Tessera: ${lista}.`,
    '  This tdb does not recognize their engine and cannot query them: update Tessera.'
  ],
  noUsablesPorForma: (lista) => [
    `\n  Their saved format is not recognized: ${lista}.`,
    '  They might come from a newer version of Tessera (update to use them) or from a',
    '  manual edit of the file; Tessera keeps them as is. This tdb cannot query them.'
  ],
  noUsablesPorId: (lista) => [
    `\n  They share their identifier with another connection: ${lista}.`,
    '  This tdb cannot tell them apart and uses the first one in the registry; Tessera keeps',
    '  them as is. Delete the one you do not need from Tessera.'
  ],

  shellDesconocido: 'unknown (direct invocation, no shortcut)',
  sinAtajo: '(direct invocation, no shortcut)',
  sinPerfil: '(no TESSERA_PROFILE)',
  sinRegistro: '(no TESSERA_DB_REGISTRY)',
  sinDrivers: '(no TESSERA_DB_DRIVERS)',
  rutaHorneada: '(not set: the shortcut used its built-in path)',
  rutaDelEquipo: '(host path: not shown inside the container)',
  carpetaDelEquipo: '[host folder]',
  noExisteConRespaldo: '  <-- DOES NOT EXIST (its backup copy, .bak, is used)',
  noExiste: '  <-- DOES NOT EXIST',
  ambitoSinAcotar: 'not restricted (sees the whole profile)',
  ambitoEspacio: 'restricted to the data agent',
  ambitoProyecto: 'restricted to this project',
  etiquetas: {
    shell: 'shell',
    ejecutable: 'executable',
    guion: 'script',
    atajo: 'shortcut',
    atajoEnPath: 'in PATH',
    perfil: 'profile',
    registro: 'registry',
    drivers: 'drivers',
    ambito: 'scope',
    puente: 'bridge',
    conexiones: 'connections',
    secretos: 'secrets'
  },
  enPath: (posicion) => `yes (position ${posicion})`,
  noEnPath: 'NO',
  estadoPuente: (estado) => PUENTE_EN[estado] || estado,
  conexionesVisibles: (visibles, enPerfil) => `${visibles} visible out of ${enPerfil} in the profile`,
  secretosContados: (puente, entorno) => `${puente} from the bridge, ${entorno} in the environment`,
  doctorSinContexto: [
    '  ✗ This terminal does NOT have the Tessera context.',
    '    Restart the terminal (or restart the agent) AFTER mounting the database.'
  ],
  doctorRegistroNoExiste: ['  ✗ The registry points to a file that does not exist.', '    Another Tessera installation might have opened this terminal.'],
  doctorPuenteCaido: [
    '  ✗ The Tessera bridge is not responding.',
    '    The list might be out of date, and passwords will not be available.',
    '    Restart the terminal; if the problem persists, restart Tessera.'
  ],
  doctorSinBasesEspacio: '  ! The context is correct, but the data agent has no database mounted.',
  doctorSinBasesProyecto: '  ! The context is correct, but this project has no database mounted.',
  doctorMontalas: '    Mount them with the database icon in the agent header.',
  doctorOtroDestino: (lista) => `They changed after Tessera provided their password: ${lista}. ` + 'tdb does not send it to their current target.',
  doctorRecargaOReinicia: '    Restart the terminal (or restart the agent); if the problem persists, restart Tessera.',
  doctorSinContrasena: [
    '  ! Some visible connections have no password in this session.',
    '    Save it with "Edit connection…" in the Databases view and restart the terminal.'
  ],
  doctorFaltaArchivo: (lista) => `The files for these cannot be found: ${lista}.`,
  doctorArchivoMovido: '    They were moved or deleted, or they are on a disconnected drive. tdb test <name> says which one.',
  doctorTodoBien: '  ✓ All good. Try:  tdb ls',
  doctorRespaldo: (formatoAjeno) =>
    'The registry (db-connections.json) does not exist: its backup copy (db-connections.json.bak) is used' +
    (formatoAjeno ? '.' : ', and Tessera will recreate it on its next write.'),

  columnasDrivers: ['ID', 'NAME', 'MB', 'COVERS', 'STATUS'],
  instalado: 'installed',
  noInstalado: 'not installed',
  servidorRespondio: (estado, texto) => `the server responded with ${estado} ${texto}`,
  noEsZip: 'the download is not a ZIP',
  descomprimiendo: '  Extracting…',
  paqueteSinCentinela: (centinela) => `the package does not contain ${centinela}`,
  driverDesconocido: (id) => `Unknown driver: "${id}". List the available ones with: tdb driver ls`,
  yaInstalado: (nombre) => `\n  ${nombre} is already installed.\n`,
  sinCarpetaDrivers: (variable) => 'Cannot tell where to install drivers (' + variable + ' is not set).',
  dmgLoInstalaTessera: (nombre) =>
    `${nombre} is distributed as a disk image, so Tessera installs it:\n` +
    `    use "Download" in "Database clients", in the connection dialog (Databases view).`,
  descargando: (nombre, mb) => `\n  Downloading ${nombre} (${mb} MB)…`,
  instaladoEn: (nombre, destino) => `\n  ✓ ${nombre} installed in ${destino}\n`,
  noSeInstalo: (nombre, motivo) =>
    `Could not install ${nombre}: ${motivo}\n` +
    `    Alternative: download it manually and register it with "Select folder…" in\n` +
    `    "Database clients", in the connection dialog (Databases view).`,
  subcomandoDriver: (sub) => `Unknown driver subcommand: "${sub}". Use ls | install.`,
  entra: {
    modoTdb: 'native, Microsoft Entra (service principal)',
    sinIdAplicacion: 'The connection uses Microsoft Entra but has no application ID.',
    sinSecreto: 'The connection uses Microsoft Entra but has no client secret.',
    sinCifradoVerificado:
      'With Microsoft Entra the connection must be encrypted and verify the server certificate: the access token is sent to the server. Edit the connection.',
    sinToken: 'Microsoft Entra did not grant the access token.',
    rechazoToken: (causa) => `Microsoft Entra did not grant the access token: ${causa}`,
    sinDetalle: 'no details',
    respuestaSinToken: 'response without a token',
    destinoNoAdmitido: (motivo) =>
      `The server asked to sign in with Microsoft Entra at a destination that is not allowed (${motivo}); the secret was not sent.`,
    motivoSinInquilino: 'it did not specify the tenant or the resource',
    motivoNoEsUrl: 'the sign-in address is not a URL',
    motivoSinHttps: 'it does not use https',
    motivoUsuarioOPuerto: 'it includes a user or a port',
    motivoConsultaOFragmento: 'it includes a query or a fragment',
    motivoHostAjeno: (host) => `the host ${host} is not a Microsoft Entra host`,
    motivoRutaNoInquilino: 'the path is not just the tenant identifier',
    motivoRecursoAjeno: (recurso) => `the resource ${recurso} is not the SQL one`,
    motivoAlcanceAjeno: 'the requested scope is not the resource scope',
    otraVersionTedious: (esperada, instalada) =>
      `Signing in with Microsoft Entra is written for tedious ${esperada}, and ${instalada} is installed.`,
    sinFedAuthInfo: (version) =>
      `tedious ${version} does not expose the federated authentication response: cannot sign in with Microsoft Entra.`
  }
}

/** Los textos del idioma de esta invocación: inglés solo con `TESSERA_IDIOMA=en`. */
function textosTdb() {
  return process.env.TESSERA_IDIOMA === 'en' ? en : es
}

module.exports = { textosTdb, es, en }
