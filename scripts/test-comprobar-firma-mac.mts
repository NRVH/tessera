// =============================================================================
// Comprueba el requisito de distribución y las decisiones del gancho de firma.
// Usa la misma combinación de configuraciones que electron-builder para comparar
// el paquete local con el publicado sin invocar herramientas de firma.
// =============================================================================
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  abiertoATodos, decidirFirma, EQUIPO_FIRMA_MAC, esIdentidadDeDistribucion, leerFirma
} from './comprobarFirmaMac.mjs'
import { EQUIPO_RELEVO_MAC, REQUISITO_FIRMA_MAC } from '../src/shared/firmaMac.mts'

const ADHOC = 'CodeDirectory v=20400 size=512 flags=0x2(adhoc) hashes=11+2 location=embedded\n' +
  'Signature=adhoc\nTeamIdentifier=not set'
const DISTRIBUCION = `Developer ID Application: Ejemplo (${EQUIPO_FIRMA_MAC})`
const PUBLICADA = 'CodeDirectory v=20500 size=512 flags=0x10000(runtime) hashes=11+2 location=embedded\n' +
  `Signature size=9000\nAuthority=${DISTRIBUCION}\nAuthority=Developer ID Certification Authority\n` +
  `TeamIdentifier=${EQUIPO_FIRMA_MAC}\nRuntime Version=26.0.0`

test('la firma ad-hoc se acepta para iterar sin credenciales', () => {
  assert.equal(decidirFirma(leerFirma(ADHOC), {}, false), 'adhoc')
})

test('la firma obligatoria rechaza un paquete ad-hoc', () => {
  const firma = leerFirma(ADHOC)
  assert.throws(() => decidirFirma(firma, { TESSERA_FIRMA_MAC_OBLIGATORIA: '1' }, false), /ad-hoc/)
  assert.throws(() => decidirFirma(firma, {}, true), /ad-hoc/)
})

test('se acepta Developer ID del equipo con runtime endurecido', () => {
  assert.ok(esIdentidadDeDistribucion(DISTRIBUCION))
  assert.equal(decidirFirma(leerFirma(PUBLICADA.replaceAll('\n', '\r\n')), {}, true), 'publicada')
})

test('se rechazan otro equipo y una firma sin equipo', () => {
  for (const equipo of ['OTROEQUIPO', 'not set']) {
    const firma = leerFirma(PUBLICADA.replace(`TeamIdentifier=${EQUIPO_FIRMA_MAC}`, `TeamIdentifier=${equipo}`))
    assert.throws(() => decidirFirma(firma, {}, true), /Team ID/)
  }
})

test('se comprueba el indicador del runtime en CodeDirectory', () => {
  const firma = leerFirma(PUBLICADA.replace('0x10000(runtime)', '0x0(none)'))
  assert.throws(() => decidirFirma(firma, {}, true), /runtime endurecido/)
})

test('Apple Development del mismo equipo se rechaza antes y después de firmar', () => {
  const desarrollo = `Apple Development: Ejemplo (${EQUIPO_FIRMA_MAC})`
  assert.equal(esIdentidadDeDistribucion(desarrollo), false)
  const firma = leerFirma(PUBLICADA.replace(`Authority=${DISTRIBUCION}`, `Authority=${desarrollo}\nAuthority=${DISTRIBUCION}`))
  assert.throws(() => decidirFirma(firma, {}, true), /Developer ID Application/)
})

test('el requisito fija el identificador, la cadena de Developer ID y el equipo', () => {
  assert.equal(REQUISITO_FIRMA_MAC,
    '=identifier "com.noe.tessera" and anchor apple generic' +
    ' and certificate 1[field.1.2.840.113635.100.6.2.6] exists' +
    ' and certificate leaf[field.1.2.840.113635.100.6.1.13] exists' +
    ` and certificate leaf[subject.OU] = "${EQUIPO_RELEVO_MAC}"`)
})

test('un paquete cerrado a las demás cuentas no se acepta', () => {
  assert.equal(abiertoATodos(0o40755, true), true)
  assert.equal(abiertoATodos(0o40700, true), false)
  assert.equal(abiertoATodos(0o40754, true), false)
  assert.equal(abiertoATodos(0o100644, false), true)
  assert.equal(abiertoATodos(0o100600, false), false)
})

test('los derechos van en ASCII y los de la app cubren lo que hacen sus terminales', () => {
  const carpeta = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'build')
  const principal = readFileSync(resolve(carpeta, 'derechos-mac.plist'), 'latin1')
  const heredados = readFileSync(resolve(carpeta, 'derechos-mac-heredados.plist'), 'latin1')
  for (const texto of [principal, heredados]) {
    assert.match(texto, /^[\t\r\n -~]+$/)
    assert.ok(texto.includes('<key>com.apple.security.cs.allow-jit</key>'))
  }
  for (const derecho of [
    'cs.disable-library-validation',
    'automation.apple-events',
    'device.audio-input',
    'device.camera'
  ]) {
    assert.ok(principal.includes(`<key>com.apple.security.${derecho}</key>`), derecho)
  }
})

test('extends conserva los archivos y metadatos y el equipo coincide en los tres sitios', async () => {
  const requerir = createRequire(import.meta.url)
  const { getConfig, validateConfiguration } = requerir('app-builder-lib/out/util/config/config.js')
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const local = await getConfig(raiz, 'electron-builder.yml')
  const publicada = await getConfig(raiz, 'electron-builder.mac-publicada.yml')
  await validateConfiguration(publicada, { isEnabled: false })
  assert.deepEqual(publicada.files, local.files)
  assert.deepEqual(publicada.mac.target, local.mac.target)
  assert.deepEqual(publicada.mac.extendInfo, local.mac.extendInfo)
  assert.ok(publicada.mac.extendInfo.NSAppleEventsUsageDescription)
  assert.equal(local.mac.identity, '-')
  assert.equal(local.mac.hardenedRuntime, false)
  assert.equal(local.mac.notarize, false)
  assert.equal(publicada.forceCodeSigning, true)
  assert.equal(publicada.mac.hardenedRuntime, true)
  assert.equal(publicada.mac.notarize, true)
  assert.equal(publicada.mac.identity, `(${EQUIPO_FIRMA_MAC})`)
  assert.equal(publicada.beforePack, 'scripts/comprobarFirmaMac.mjs')
  assert.equal(publicada.afterSign, 'scripts/comprobarFirmaMac.mjs')
  assert.equal(EQUIPO_RELEVO_MAC, EQUIPO_FIRMA_MAC)
})
