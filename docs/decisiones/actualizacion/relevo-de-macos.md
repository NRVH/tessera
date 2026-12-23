# El relevo de macOS verifica el ZIP y exige la identidad de distribución de Tessera

- **Estado:** vigente
- **Ámbito:** `src/main/actualizacion/relevoMac.ts`, `relevoMacPuro.ts`, `descargaMac.ts`, `descargaManual.ts`, `preparacionMac.ts`

## Contexto

El requisito designado de una firma ad-hoc es el cdhash del propio binario (`codesign -d -r-`); Squirrel valida el
paquete nuevo contra el del que corre, y el nuevo tiene otro cdhash, así que `quitAndInstall` devuelve `false` sin
explicarse. `MacUpdater.doDownloadUpdate` ni siquiera baja un archivo: levanta un proxy HTTP para Squirrel.

## Decisión

- `autoDownload` apagado en Mac; `update-downloaded` no se emite nunca allí. La descarga es propia, con `net` (proxy,
  certificados y redirecciones del sistema), a `<userData>/tessera-updater/pending/<nombre>.parcial`, renombrado
  SOLO cuando el sha512 del feed cuadra. Sin sha512 no hay zip utilizable: se ofrece el `.dmg` (`available`).
  Revalidar es recalcular el hash del archivo en disco: el equivalente del re-hash de electron-updater.
- La promesa de la descarga resuelve siempre: vigía de inactividad de 60 s rearmado por trozo (no un tope total),
  `aborted` de la respuesta (el corte que no emite `error`) y `error` del flujo de escritura. NO se escucha `close`
  de la petición: llega un milisegundo después de `end()` y declaraba cortada toda descarga.
- El guion vive en `<userData>/tessera-updater/`, fuera del bundle que sustituye. Orden: esperar al pid,
  desempaquetar, buscar el `*.app`, verificar la firma, apartar la app instalada, poner la nueva y borrar la copia
  apartada. Todo fallo antes de apartar deja el destino intacto. Si falla la sustitución, devuelve la versión anterior.
- Si la firma instalada indica el Team ID de Tessera, la nueva debe cumplir el
  [requisito de Developer ID](../despliegue/firma-mac-developer-id.md). Se lee la firma instalada sin verificar su
  sello para que un recurso alterado no rebaje la exigencia. Si la lectura falla por completo, se exige la identidad:
  una descarga publicada puede reparar la instalación incluso con un fallo transitorio de lectura. Una firma legible
  ad-hoc o del certificado propio conserva la ruta de migración.
- El guion escribe `ok` o `fallo: <motivo>` en una marca de UN solo uso que el arranque consume para
  `avisoFallo.mensaje`: es lo único que puede decir POR QUÉ no se aplicó.
- Con la app ya cerrada, el guion lo cuenta con notificaciones del sistema (`osascript`): al empezar (ya sin la
  app), al acabar bien y al fallar, y en este caso distingue si la anterior volvió a su sitio o dónde quedó. Los
  textos llegan ya traducidos y van como argumentos del AppleScript, no dentro de su código; sin permiso de
  notificaciones, el guion sigue igual. Sin esto, desempaquetar y verificar pasaba sin que nada se viera.
- Solo es aplicable si el CONTENEDOR del `.app` es escribible (`/Applications` de otra cuenta, un `.dmg` montado).
  Se comprueba antes de descargar y otra vez al aplicar; se repite porque el `.app` se puede haber movido.
- No se portan los pre-vuelos de Windows: no hay archivos en uso que borrar (se renombra un directorio), no existe
  MAX_PATH y el supervisor es `/bin/sh`.
- Las descargas pendientes se podan al arrancar, tras sembrar (conservando la del marcador), no al cerrar.

## Consecuencias

`test:relevo-mac` prueba las ramas de identidad con un doble de `codesign`. En macOS también verifica firmas reales
y fuerza un fallo al instalar en otro volumen sin espacio para comprobar la devolución.

## Descartes

- Un módulo común con `stagingRelevo.ts`: una copia de la app que supervisa NSIS y un guion de cuarenta líneas no
  comparten nada más que el momento en que corren.
- Volver a Squirrel.Mac con Developer ID: el relevo propio conserva la migración desde firmas ad-hoc y del certificado
  propio, descarga y comprueba el ZIP en disco, devuelve la copia anterior y registra el motivo de fallo.
