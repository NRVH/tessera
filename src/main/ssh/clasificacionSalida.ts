// =============================================================================
// Por qué terminó una sesión SSH que salió con 255 (o, en Windows, con -1), el código que ssh reserva
// para sus propios fallos: huella cambiada o sin confirmar, autenticación, servidor inalcanzable (o
// conexión cortada) o algoritmos. Puro, con la plataforma como parámetro: mira solo las últimas líneas de la salida ya sin
// ANSI y solo mensajes del cliente OpenSSH a principio de línea. Sin ninguno no hay motivo: el 255 pudo
// darlo el comando remoto. Un `ssh` lanzado DENTRO de la sesión escribe los mismos mensajes; la huella
// solo es de la conexión (o de su bastión) si el aviso nombra un `known_hosts` de la carpeta de huellas.
// Decisiones: docs/decisiones/ssh/motor-linea-y-huellas.md
// =============================================================================
import { plataformaActual, type Plataforma } from '../../shared/plataforma.ts'
import type { MotivoSalidaTerminal } from '../../shared/terminal-ipc.ts'

/** El código con que sale ssh cuando falla él y no el comando remoto. */
export const SALIDA_FALLO_SSH = 255

/**
 * ¿Salió ssh por un fallo suyo? El 255 en las dos plataformas. En Windows, además, el `exit(-1)` de un
 * corte sin exit-status del servidor («closed by remote host», «Read from remote host»), que allí llega
 * como -1 o como 4294967295 (el mismo, sin signo) y no como 255; en macOS ese `exit(-1)` ya es 255. Un
 * comando remoto no puede dar ninguno de los dos: su código va de 0 a 255.
 */
export function esSalidaDeFalloSsh(codigo: number | null, plataforma: Plataforma): boolean {
  if (codigo === SALIDA_FALLO_SSH) return true
  return plataforma === 'windows' && (codigo === -1 || codigo === 0xffffffff)
}

/** Las líneas del final que se miran: ssh escribe su mensaje justo antes de salir. */
const LINEAS_FINALES = 15

/**
 * Cómo EMPIEZA cada mensaje del cliente OpenSSH, con sus mayúsculas. Cada espacio admite cero o
 * más blancos: unido a las líneas siguientes, un mensaje partido por el ancho de la terminal vuelve
 * a casar. Solo el principio, porque el final cambia entre versiones y sistemas («Operation timed
 * out» en macOS). `corte`: un corte a mitad de sesión, que ssh escribe detrás del prompt remoto.
 */
const MENSAJES: ReadonlyArray<{ motivo: MotivoSalidaTerminal; principio: string; corte?: true }> = [
  { motivo: 'ssh-huella-cambiada', principio: String.raw`Host key verification failed` },
  { motivo: 'ssh-huella-cambiada', principio: String.raw`@ WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED` },
  // Sin `usuario@host:` delante en los OpenSSH viejos; la lista de métodos lo separa de otros textos.
  {
    motivo: 'ssh-autenticacion',
    principio: String.raw`(?:[^\s@]{1,64}@\S{1,300}?: )?Permission denied \( (?:publickey|password|keyboard-interactive|hostbased|gssapi)`
  },
  {
    motivo: 'ssh-autenticacion',
    principio: String.raw`Received disconnect from \S{1,300}? port \d{1,5}:\d{1,3}: Too many authentication failures`
  },
  { motivo: 'ssh-algoritmos', principio: String.raw`Unable to negotiate with` },
  { motivo: 'ssh-inalcanzable', principio: String.raw`ssh: connect to host` },
  { motivo: 'ssh-inalcanzable', principio: String.raw`ssh: Could not resolve hostname` },
  { motivo: 'ssh-inalcanzable', principio: String.raw`kex_exchange_identification:` },
  { motivo: 'ssh-inalcanzable', principio: String.raw`Connection closed by \S{1,300}? port \d{1,5}` },
  { motivo: 'ssh-inalcanzable', principio: String.raw`Connection to \S{1,300}? port \d{1,5} timed out` },
  { motivo: 'ssh-inalcanzable', principio: String.raw`Timeout, server \S{1,300}? not responding`, corte: true },
  { motivo: 'ssh-inalcanzable', principio: String.raw`client_loop: send disconnect:`, corte: true },
  { motivo: 'ssh-inalcanzable', principio: String.raw`packet_write_wait: Connection to`, corte: true },
  { motivo: 'ssh-inalcanzable', principio: String.raw`Connection to \S{1,300}? closed by remote host`, corte: true },
  { motivo: 'ssh-inalcanzable', principio: String.raw`Read from remote host \S{1,300}?:`, corte: true }
]

const fuente = (principio: string): string => principio.replaceAll(' ', String.raw`\s*`)

/** El rechazo de credenciales con el formato de ssh, que dice a quién: `usuario@host: Permission denied (métodos).` */
const RECHAZO = String.raw`([^\s@]{1,64}@\S{1,300}?): Permission denied \([a-z0-9@.,-]{1,300}\)\.`
/**
 * Lo único que sigue al rechazo de un bastión: lo que escribe el ssh exterior al caer su `ProxyCommand`
 * (una vez por cada salto) y, con `tssh cp`, la despedida de scp.
 */
const CAIDA_DEL_SALTO =
  String.raw`(?: (?:kex_exchange_identification: Connection closed by remote host )?Connection closed by UNKNOWN port 65535)+` +
  String.raw`(?: (?:[^\r\n]{0,300}?scp(?:\.exe)?: Connection closed|lost connection))?\s*$`
const EMPIEZA_RECHAZO = new RegExp(`^${fuente(RECHAZO)}`)
const RECHAZO_DE_BASTION = new RegExp(`^${fuente(RECHAZO)}${fuente(CAIDA_DEL_SALTO)}`)

const PATRONES = MENSAJES.map(({ motivo, principio, corte }) => ({
  motivo,
  alPrincipio: new RegExp(`^(?:${fuente(principio)})`),
  enMitad: corte ? new RegExp(fuente(principio)) : null
}))

/** Con lo que ssh despide la conexión tras un `exit` remoto o tras un corte: no es un fallo. */
const DESPEDIDA = /^Connection to \S{1,300} closed\.\s*$/

/**
 * ¿Nombran esas líneas un archivo de `carpeta`? ssh escribe la ruta de `UserKnownHostsFile` en su aviso
 * («Offending … key in RUTA:1»), con las barras duplicadas en Windows; unidas sin separador, una ruta
 * partida por el ancho de la terminal vuelve a casar.
 */
function nombraCarpeta(lineas: readonly string[], carpeta: string, plataforma: Plataforma): boolean {
  const normal = (s: string): string => {
    const t = s.replace(/[\\/]+/g, '/')
    return plataforma === 'windows' ? t.toLowerCase() : t
  }
  return normal(lineas.join('')).includes(`${normal(carpeta).replace(/\/$/, '')}/`)
}

/** Lo que ssh dice, en estricto, de un servidor sin huella guardada (o solo con la de otro tipo de clave). */
const HUELLA_SIN_CONFIRMAR = /^No \S{1,40} (?:host )?key is known for /

/** Lo que matiza la clasificación según quién lanzó ssh. */
export interface OpcionesClasificacion {
  /**
   * Una línea de una persona (pestaña, explorador SFTP, «Probar»): una huella desconocida en estricto es
   * «sin confirmar», con su remedio (confirmarla), y no «cambiada». Ese aviso no lleva la ruta del
   * `known_hosts`; si lo escribió un ssh del equipo remoto, el remedio que se propone no borra nada.
   */
  sinConfirmar?: boolean
}

/**
 * El motivo de la salida de una sesión SSH, o `undefined` si no salió por un fallo de ssh
 * (`esSalidaDeFalloSsh`: entonces el código es el del comando remoto, o el del cierre) o si ssh no
 * dejó escrito por qué. Con `carpetaHuellas`, una huella que no nombra esa carpeta es la de un ssh
 * lanzado en el equipo remoto: el 255 es suyo y no hay motivo.
 */
export function clasificarSalidaSsh(
  codigoSalida: number | null,
  cola: string,
  plataforma: Plataforma = plataformaActual(),
  carpetaHuellas?: string,
  opciones: OpcionesClasificacion = {}
): MotivoSalidaTerminal | undefined {
  if (!esSalidaDeFalloSsh(codigoSalida, plataforma)) return undefined
  const lineas = lineasFinales(cola)
  // La última línea de la sesión sin contar la despedida: la única donde un corte cuenta en mitad.
  const final = lineas.length - (lineas.length > 1 && DESPEDIDA.test(lineas[lineas.length - 1]) ? 2 : 1)
  const huellaPropia = carpetaHuellas === undefined || nombraCarpeta(lineas, carpetaHuellas, plataforma)
  const motivo = motivoMasReciente(lineas, final)
  if (opciones.sinConfirmar === true && esSinConfirmar(motivo, lineas)) return 'ssh-huella-sin-confirmar'
  if (motivo === 'ssh-huella-cambiada') return huellaPropia ? motivo : undefined
  return motivo === 'ssh-inalcanzable' ? causaDelCierre(cola, lineas, huellaPropia) : motivo
}

/**
 * Con un bastión, a su aviso de huella o a su rechazo de las credenciales le sigue el cierre del ssh exterior
 * («Connection closed by UNKNOWN port 65535»): ese cierre lo causó el bastión, y es eso lo que hay que decir.
 */
function causaDelCierre(cola: string, lineas: readonly string[], huellaPropia: boolean): MotivoSalidaTerminal {
  if (huellaPropia && lineas.some((l) => HUELLA_RECHAZADA.test(l))) return 'ssh-huella-cambiada'
  return ultimoRechazo(cola)?.deBastion === true ? 'ssh-autenticacion' : 'ssh-inalcanzable'
}

function lineasFinales(cola: string): string[] {
  return cola
    .split(/[\r\n]+/)
    .filter((linea) => linea.trim() !== '')
    .slice(-LINEAS_FINALES)
}

/** A quién rechazó ssh las credenciales. */
export interface RechazoSsh {
  /** El mensaje de ssh, sin lo que le sigue. */
  mensaje: string
  /** El `usuario@host` rechazado, como lo escribe ssh. */
  destino: string
  /** Es un bastión: detrás solo va la caída del ssh que saltaba por él. */
  deBastion: boolean
}

/** El último rechazo de credenciales de la salida; `null` si ssh no dejó escrito a quién. */
export function ultimoRechazo(cola: string): RechazoSsh | null {
  const lineas = lineasFinales(cola)
  for (let i = lineas.length - 1; i >= 0; i--) {
    const desde = lineas.slice(i).join('')
    const m = EMPIEZA_RECHAZO.exec(desde)
    if (m !== null) return { mensaje: m[0], destino: m[1], deBastion: RECHAZO_DE_BASTION.test(desde) }
  }
  return null
}

/** El final del aviso de huella de ssh: el mismo con la huella cambiada que con una desconocida en estricto. */
const HUELLA_RECHAZADA = /^Host key verification failed/

/** ¿Se negó ssh por una huella que no conoce (y no por una cambiada)? También la de un bastión, tras el cierre del exterior. */
function esSinConfirmar(motivo: MotivoSalidaTerminal | undefined, lineas: readonly string[]): boolean {
  const rechazada = motivo === 'ssh-huella-cambiada' || (motivo === 'ssh-inalcanzable' && lineas.some((l) => HUELLA_RECHAZADA.test(l)))
  return rechazada && lineas.some((l) => HUELLA_SIN_CONFIRMAR.test(l))
}

/** De abajo arriba: gana el mensaje más reciente, porque la cola trae texto de antes. */
function motivoMasReciente(lineas: readonly string[], final: number): MotivoSalidaTerminal | undefined {
  for (let i = lineas.length - 1; i >= 0; i--) {
    const desde = lineas.slice(i).join('')
    for (const { motivo, alPrincipio, enMitad } of PATRONES) {
      if (alPrincipio.test(desde) || (i === final && enMitad?.test(lineas[i]))) return motivo
    }
  }
  return undefined
}
