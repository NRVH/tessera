// =============================================================================
// Comprueba la identidad de distribución antes de empaquetar y la firma al terminar.
// El gancho afterSign valida también el tique grapado antes de generar el DMG y el ZIP.
// Decisiones: docs/decisiones/despliegue/firma-mac-developer-id.md
// =============================================================================
import { execFileSync, spawnSync } from 'node:child_process'
import { closeSync, lstatSync, openSync, readSync, readdirSync } from 'node:fs'
import { extname, join } from 'node:path'
import { REQUISITO_FIRMA_MAC } from '../src/shared/firmaMac.mts'

export const EQUIPO_FIRMA_MAC = '95V26YJ4L9'
const TIPO_CERTIFICADO = 'Developer ID Application'
const CODESIGN = '/usr/bin/codesign'

export function esIdentidadDeDistribucion(nombre) {
  return typeof nombre === 'string' &&
    nombre.startsWith(`${TIPO_CERTIFICADO}: `) && nombre.endsWith(` (${EQUIPO_FIRMA_MAC})`)
}

export function leerFirma(salida) {
  const valorDe = (campo) => salida.match(new RegExp(`^${campo}=(.*)$`, 'm'))?.[1].trim()
  const opciones = salida.match(/^CodeDirectory [^\r\n]*\bflags=0x[\da-f]+\(([^)]*)\)/im)?.[1].split(',')
  return {
    adhoc: valorDe('Signature') === 'adhoc',
    equipo: valorDe('TeamIdentifier'),
    autoridad: valorDe('Authority'),
    runtime: opciones?.includes('runtime') === true
  }
}

export function decidirFirma(firma, entorno, publicada) {
  if (firma.adhoc && !publicada && entorno.TESSERA_FIRMA_MAC_OBLIGATORIA !== '1') return 'adhoc'
  if (firma.adhoc) throw new Error('la firma ad-hoc no cumple la firma obligatoria de macOS')
  if (firma.equipo !== EQUIPO_FIRMA_MAC) throw new Error(`la firma debe llevar el Team ID ${EQUIPO_FIRMA_MAC}`)
  if (!esIdentidadDeDistribucion(firma.autoridad)) throw new Error(`la firma debe ser de ${TIPO_CERTIFICADO}`)
  if (!firma.runtime) throw new Error('la firma debe activar el runtime endurecido')
  return 'publicada'
}

/** Si las demás cuentas del equipo pueden leer el archivo o entrar en la carpeta. */
export function abiertoATodos(modo, esCarpeta) {
  const necesarios = esCarpeta ? 0o005 : 0o004
  return (modo & necesarios) === necesarios
}

export async function beforePack({ electronPlatformName, packager }) {
  if (electronPlatformName !== 'darwin') return
  const mascara = process.umask()
  if (!abiertoATodos(0o777 & ~mascara, true)) {
    throw new Error(`el umask ${mascara.toString(8)} cerraría la aplicación a las demás cuentas: use umask 022`)
  }
  const { findIdentity, isSignAllowed } = await import('app-builder-lib/out/codeSign/macCodeSign.js')
  if (!isSignAllowed(false)) throw new Error('el entorno impide firmar la aplicación publicada de macOS')
  // La búsqueda de Developer ID también ofrece certificados que no reconoce como de Apple.
  const { keychainFile } = await packager.codeSigningInfo.value
  const { identity } = packager.platformSpecificBuildOptions
  const elegida = await findIdentity(TIPO_CERTIFICADO, identity, keychainFile)
  if (!esIdentidadDeDistribucion(elegida?.name)) {
    throw new Error(`falta una identidad ${TIPO_CERTIFICADO} válida para el Team ID ${EQUIPO_FIRMA_MAC}`)
  }
}

function ejecutar(orden, argumentos) {
  try {
    return execFileSync(orden, argumentos, {
      encoding: 'utf8', timeout: 120_000, stdio: ['ignore', 'pipe', 'pipe']
    })
  } catch (error) {
    throw new Error(`${orden} ${argumentos.join(' ')}: ${error.stderr?.trim() || error.message}`, { cause: error })
  }
}

function firmaDe(ruta, opciones = []) {
  const resultado = spawnSync(CODESIGN, ['-dv', '--verbose=2', ...opciones, ruta], {
    encoding: 'utf8', timeout: 30_000
  })
  const salida = `${resultado.stdout ?? ''}\n${resultado.stderr ?? ''}`
  if (resultado.status !== 0) throw new Error(`${ruta}: ${resultado.error?.message ?? salida.trim()}`)
  return leerFirma(salida)
}

function comprobarFirma(ruta, firma, entorno, publicada) {
  try {
    return decidirFirma(firma, entorno, publicada)
  } catch (error) {
    throw new Error(`${ruta}: ${error.message}`, { cause: error })
  }
}

function tipoMachO(ruta) {
  const archivo = openSync(ruta, 'r')
  const cabecera = Buffer.alloc(4)
  try {
    if (readSync(archivo, cabecera, 0, cabecera.length, 0) !== cabecera.length) return null
  } finally {
    closeSync(archivo)
  }
  const marca = cabecera.toString('hex')
  if (['feedface', 'cefaedfe', 'feedfacf', 'cffaedfe'].includes(marca)) return 'simple'
  if (['cafebabe', 'bebafeca', 'cafebabf', 'bfbafeca'].includes(marca)) {
    // Las clases de Java también empiezan por cafebabe.
    if (ejecutar('/usr/bin/file', ['-b', ruta]).startsWith('Mach-O')) return 'universal'
  }
  return null
}

function comprobarContenido(directorio) {
  for (const entrada of readdirSync(directorio, { withFileTypes: true })) {
    const ruta = join(directorio, entrada.name)
    if (!entrada.isSymbolicLink() && !abiertoATodos(lstatSync(ruta).mode, entrada.isDirectory())) {
      throw new Error(`${ruta}: las demás cuentas del equipo no podrían abrirlo`)
    }
    if (entrada.isDirectory()) {
      if (['.app', '.appex', '.xpc'].includes(extname(ruta))) comprobarFirma(ruta, firmaDe(ruta), {}, true)
      comprobarContenido(ruta)
    } else if (entrada.isFile()) {
      const tipo = tipoMachO(ruta)
      if (tipo === null) continue
      ejecutar(CODESIGN, ['--verify', '--strict', ruta])
      if (tipo === 'simple') {
        comprobarFirma(ruta, firmaDe(ruta), {}, true)
      } else {
        // -dv muestra una sola arquitectura aunque --verify las compruebe todas.
        for (const arquitectura of ejecutar('/usr/bin/lipo', ['-archs', ruta]).trim().split(/\s+/)) {
          comprobarFirma(ruta, firmaDe(ruta, ['--architecture', arquitectura]), {}, true)
        }
      }
    }
  }
}

export default function comprobarFirmaMac(contexto) {
  if (contexto.electronPlatformName !== 'darwin') return
  const app = join(contexto.appOutDir, `${contexto.packager.appInfo.productFilename}.app`)
  if (comprobarFirma(app, firmaDe(app), process.env, contexto.packager.forceCodeSigning) === 'adhoc') {
    console.log('  • firma de macOS: ad-hoc')
    return
  }
  ejecutar(CODESIGN, ['--verify', '--deep', '--strict', app])
  // El identificador del requisito corresponde al bundle principal.
  ejecutar(CODESIGN, ['--verify', '--strict', '-R', REQUISITO_FIRMA_MAC, app])
  comprobarContenido(app)
  ejecutar('/usr/bin/xcrun', ['stapler', 'validate', app])
  ejecutar('/usr/sbin/spctl', ['--assess', '--type', 'execute', app])
  console.log(`  • firma de macOS: Developer ID (${EQUIPO_FIRMA_MAC}), runtime endurecido y tique grapado`)
}
