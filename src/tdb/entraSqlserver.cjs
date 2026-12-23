// =============================================================================
// Microsoft Entra con una entidad de servicio (id de aplicación y secreto) para SQL Server: la
// credencial que tedious recibe como `token-credential`, el enganche que le entrega la respuesta
// FEDAUTHINFO de SU conexión y la validación de esa respuesta antes de usar el secreto. El
// inquilino sale de lo que dice el servidor; el host de Entra y el recurso, de listas cerradas.
// Decisiones: docs/decisiones/bd/registro-motores-sqlserver.md
// =============================================================================

'use strict'

const { textosTdb } = require('./textosTdb.cjs')

/** Los textos de Entra en el idioma de la invocación, leídos al usarse. */
const tx = () => textosTdb().entra

/** Los hosts de inicio de sesión de Entra a los que se puede pedir un token (nubes pública, de gobierno y de China). */
const HOSTS_ENTRA = Object.freeze([
  'login.microsoftonline.com',
  'login.windows.net',
  'login.microsoftonline.us',
  'login.chinacloudapi.cn',
  'login.partner.microsoftonline.cn'
])

/** Los recursos para los que se pide el token: solo el de SQL de cada nube, nunca otro servicio. */
const RECURSOS_ENTRA = Object.freeze(['https://database.windows.net/', 'https://database.usgovcloudapi.net/', 'https://database.chinacloudapi.cn/'])

const FORMA_GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Tope de la causa que se cita de un error de Entra. */
const TOPE_CAUSA = 300

/** Un error con código de Tessera, con la forma de `errorSqlServer`. */
function errorEntra(codigo, mensaje) {
  const e = new Error(mensaje)
  e.codigo = `TESSERA-MSSQL-${codigo}`
  return e
}

/** El servidor respondió algo que no se acepta: no se pide ningún token. */
function rechazoDelServidor(motivo) {
  return errorEntra('ENTRA-SERVIDOR', tx().destinoNoAdmitido(motivo))
}

/** La ruta de la dirección de inicio de sesión como su único segmento con forma de GUID, o null. */
function inquilinoDeRuta(ruta) {
  const segmentos = ruta.split('/').slice(1)
  if (segmentos.length === 2 && segmentos[1] === '') segmentos.pop()
  return segmentos.length === 1 && FORMA_GUID.test(segmentos[0]) ? segmentos[0].toLowerCase() : null
}

/** El host de Entra de `stsurl` si cumple todo lo que se exige, o lanza ENTRA-SERVIDOR. */
function hostDeStsurl(stsurl, url) {
  const t = tx()
  if (url.protocol !== 'https:') throw rechazoDelServidor(t.motivoSinHttps)
  // `URL` borra el puerto 443 escrito a mano: el texto crudo lo delata.
  if (url.username !== '' || url.password !== '' || url.port !== '' || /^https:\/\/[^/]*:/i.test(stsurl)) throw rechazoDelServidor(t.motivoUsuarioOPuerto)
  if (url.search !== '' || url.hash !== '' || /[?#]/.test(stsurl)) throw rechazoDelServidor(t.motivoConsultaOFragmento)
  if (HOSTS_ENTRA.indexOf(url.hostname) < 0) throw rechazoDelServidor(t.motivoHostAjeno(url.hostname))
  return url.hostname
}

/** El recurso de la lista que nombra `spn` (con o sin la barra final), o null. */
function recursoDe(spn) {
  for (const r of RECURSOS_ENTRA) if (spn === r || spn + '/' === r) return r
  return null
}

/**
 * A dónde y para qué se pide el token, desde el FEDAUTHINFO del servidor (`{ stsurl, spn }`):
 * `{ autoridad, inquilino, recurso, alcance }`, construidos aquí con valores de las listas y el
 * GUID validado, nunca con la cadena cruda. Lanza ENTRA-SERVIDOR si algo no cumple.
 */
function destinoEntra(info) {
  const stsurl = info && typeof info.stsurl === 'string' ? info.stsurl : ''
  const spn = info && typeof info.spn === 'string' ? info.spn : ''
  const t = tx()
  if (stsurl === '' || spn === '') throw rechazoDelServidor(t.motivoSinInquilino)
  let url
  try {
    url = new URL(stsurl)
  } catch {
    throw rechazoDelServidor(t.motivoNoEsUrl)
  }
  const host = hostDeStsurl(stsurl, url)
  const inquilino = inquilinoDeRuta(url.pathname)
  if (inquilino === null) throw rechazoDelServidor(t.motivoRutaNoInquilino)
  const recurso = recursoDe(spn)
  if (recurso === null) throw rechazoDelServidor(t.motivoRecursoAjeno(spn))
  return { autoridad: `https://${host}`, inquilino, recurso, alcance: `${recurso}.default` }
}

/** Quita del texto el secreto y cualquier cosa con forma de token. */
function sinSecretos(texto, secreto) {
  const sinClave = secreto ? texto.split(secreto).join('***') : texto
  return sinClave.replace(/eyJ[\w-]+\.[\w-]+\.[\w-]*/g, '***')
}

/**
 * El fallo de Entra como TESSERA-MSSQL-ENTRA: el código AADSTS y su línea, o la primera línea del
 * error si no lo trae. Nunca el secreto ni el token. Un TESSERA-… pasa tal cual.
 */
function errorDeEntra(e, secreto) {
  if (e && typeof e.codigo === 'string' && e.codigo.startsWith('TESSERA-')) return e
  const texto = sinSecretos(String((e && e.message) || e || ''), secreto)
  const aadsts = /AADSTS\d+[^\r\n]*/.exec(texto)
  const causa = (aadsts ? aadsts[0] : texto.split(/\r?\n/).find((l) => l.trim() !== '') || tx().sinDetalle).trim()
  const recortada = causa.length > TOPE_CAUSA ? `${causa.slice(0, TOPE_CAUSA)}…` : causa
  return errorEntra('ENTRA', tx().rechazoToken(recortada))
}

/** La credencial de `@azure/identity` que pide el token, cargada al usarla. */
function credencialSecretoCliente(inquilino, idAplicacion, secreto, opciones) {
  const { ClientSecretCredential } = require('@azure/identity')
  return new ClientSecretCredential(inquilino, idAplicacion, secreto, opciones)
}

/**
 * La credencial de UNA conexión (`authentication.options.credential` de tedious). Recibe el
 * FEDAUTHINFO de su conexión por el enganche y, cuando tedious pide el token, valida el destino
 * y solo entonces crea la credencial de Entra con el secreto. Campos privados: ni un
 * `JSON.stringify` de la configuración ni un volcado de depuración dejan ver el secreto.
 * `fabrica(inquilino, idAplicacion, secreto, { authorityHost })` entra por parámetro para las pruebas.
 */
class CredencialEntra {
  #idAplicacion
  #secreto
  #fabrica
  #fedAuthInfo = null

  constructor({ idAplicacion, secreto, fabrica }) {
    this.#idAplicacion = idAplicacion
    this.#secreto = secreto
    this.#fabrica = typeof fabrica === 'function' ? fabrica : credencialSecretoCliente
  }

  /** Lo que el servidor respondió en el inicio de sesión de esta conexión. */
  recibirFedAuthInfo(info) {
    this.#fedAuthInfo = info
  }

  /** La interfaz de credencial de tedious: el token para `alcance`, que tiene que ser el del destino validado. */
  async getToken(alcance) {
    const destino = destinoEntra(this.#fedAuthInfo)
    const pedidos = Array.isArray(alcance) ? alcance : [alcance]
    if (pedidos.length !== 1 || pedidos[0] !== destino.alcance) throw rechazoDelServidor(tx().motivoAlcanceAjeno)
    try {
      const credencial = this.#fabrica(destino.inquilino, this.#idAplicacion, this.#secreto, { authorityHost: destino.autoridad })
      const token = await credencial.getToken(destino.alcance)
      if (!token || typeof token.token !== 'string' || token.token === '') throw new Error(tx().respuestaSinToken)
      return token
    } catch (e) {
      throw errorDeEntra(e, this.#secreto)
    }
  }
}

/** ¿Es una credencial de este módulo? */
function esCredencialEntra(x) {
  return x instanceof CredencialEntra
}

/** La credencial de Entra de una conexión de tedious, o null si usa otra autenticación. */
function credencialDeConexion(conexion) {
  const a = conexion && conexion.config && conexion.config.authentication
  const credencial = a && a.options && a.options.credential
  return esCredencialEntra(credencial) ? credencial : null
}

/** La versión instalada de tedious. */
function versionTediousInstalada() {
  return require('tedious/package.json').version
}

/** Los prototipos ya envueltos: instalar dos veces no envuelve dos veces. */
const envueltos = new WeakSet()

/**
 * Envuelve `Login7TokenHandler.prototype.onFedAuthInfo` de tedious para que cada conexión entregue
 * el FEDAUTHINFO a SU credencial (la de `connection.config`): sin estado compartido entre
 * conexiones. Una vez por proceso, idempotente. Es un interno de tedious: con otra versión que la
 * fijada, o sin el método, lanza TESSERA-MSSQL-ENTRA-DRIVER en vez de seguir a ciegas.
 * `o`: { versionEsperada, version (la instalada si falta), modulo (el de tedious si falta) }.
 */
function instalarEngancheFedAuth(o) {
  const version = o.version !== undefined ? o.version : versionTediousInstalada()
  if (version !== o.versionEsperada) {
    throw errorEntra('ENTRA-DRIVER', tx().otraVersionTedious(o.versionEsperada, version))
  }
  const modulo = o.modulo || require('tedious/lib/token/handler.js')
  const prototipo = modulo && modulo.Login7TokenHandler && modulo.Login7TokenHandler.prototype
  if (!prototipo || typeof prototipo.onFedAuthInfo !== 'function') {
    throw errorEntra('ENTRA-DRIVER', tx().sinFedAuthInfo(version))
  }
  if (envueltos.has(prototipo)) return
  const original = prototipo.onFedAuthInfo
  prototipo.onFedAuthInfo = function conCredencial(token) {
    const r = original.call(this, token)
    const credencial = credencialDeConexion(this.connection)
    if (credencial) credencial.recibirFedAuthInfo(token)
    return r
  }
  envueltos.add(prototipo)
}

module.exports = {
  HOSTS_ENTRA,
  RECURSOS_ENTRA,
  destinoEntra,
  errorDeEntra,
  CredencialEntra,
  esCredencialEntra,
  instalarEngancheFedAuth
}
