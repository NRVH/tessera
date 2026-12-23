# La aplicación publicada de macOS se firma con Developer ID y lleva el tique de notarización

- **Estado:** vigente
- **Ámbito:** `electron-builder.mac-publicada.yml`, `electron-builder.yml`, `build/derechos-mac*.plist`, `scripts/comprobarFirmaMac.mjs`, `src/shared/firmaMac.mts`, `.github/workflows/release.yml`
- **Sustituye a:** [firma con certificado propio](firma-mac-certificado-propio.md)

## Contexto

Gatekeeper bloquea la primera apertura del paquete descargado con el certificado propio. El
Llavero distingue las versiones sin Team ID por su cdhash y vuelve a pedir autorización.

## Decisión

- `release:mac` hereda el empaquetado de `build:mac` y exige Developer ID Application del equipo
  `95V26YJ4L9`, runtime endurecido y notarización con el tique grapado al `.app`. La firma ad-hoc
  permite compilar y probar en local sin credenciales.
- El gancho previo valida el tipo de identidad porque electron-builder puede ofrecer un certificado
  de desarrollo como reserva. Después de notarizar, el gancho comprueba el requisito de Tessera, el
  equipo y runtime de cada Mach-O, el tique y la evaluación de Gatekeeper. Los ajustes de credenciales
  y renovación están en [TESSERA_DESPLIEGUE.md](../../TESSERA_DESPLIEGUE.md#21-firma-y-notarización-de-macos).
- El ejecutable principal necesita JIT, carga bibliotecas externas del Instant Client y es responsable
  de los Apple Events, el micrófono y la cámara que usan los programas de sus terminales: con el runtime
  endurecido y sin esos derechos, macOS los niega sin preguntar. Los auxiliares necesitan JIT. Los dos
  archivos de derechos van en ASCII, como exige Apple. El proceso de sesión, `tdb`,
  `tssh`, `tctx` y el programa de contraseñas macOS usan el ejecutable principal como Node, con los
  derechos de ese binario. V8 usa `MAP_JIT` y el Instant Client usa rutas relativas a la biblioteca.
- El [relevo](../actualizacion/relevo-de-macos.md) comprueba el mismo requisito que el empaquetado
  cuando la instalada lleva el Team ID de Tessera o no se puede leer su firma.

## Consecuencias

La transición a Developer ID pide una vez más los permisos de macOS y la autorización del Llavero.
La identidad de distribución se mantiene al renovar el certificado dentro del mismo equipo. La
aplicación puede instalarse desde el DMG y abrirse con Gatekeeper habilitado.
