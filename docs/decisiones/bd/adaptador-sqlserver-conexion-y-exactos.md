# SQL Server usa tedious fijado y parcheado para devolver los valores exactos

- **Estado:** vigente
- **Ámbito:** `src/tdb/sqlserverComun.cjs`, `exactosSqlserver.cjs`, `celdasSqlserver.cjs`, `sqlserver.cjs`,
  `sesionSqlserver.cjs` y `catalogoSqlserver.cjs`

## Contexto

tedious 20 pierde precisión: `decimal(38,12)` sale como
`1.2345678901234568e+25`, el `money` máximo como `922337203685477.6`, `datetime2(7)` como un `Date`,
`datetimeoffset` en UTC sin desplazamiento. Su `requestTimeout` de fábrica (15 s) mata una consulta
larga, y con XACT_ABORT un Stop revierte la transacción entera.

## Decisión

- El driver es `tedious` (JavaScript puro, el mismo en Windows y macOS, sin binarios), FIJADO a una
  versión exacta en `package.json` porque aquí se parchea un interno. `instalarValoresExactos` envuelve
  `readValue` de `tedious/lib/value-parser` una vez por proceso para que decimal, numeric, money, date,
  time, datetime2 y datetimeoffset lleguen como texto exacto; si no engancha, no se instala, lo dice
  (`{activo:false, motivo}`) y las celdas caen a lo que da tedious. `instalarComandoDone` deja el `curCmd`
  de cada DONE en la petición: la asignación de una variable llega como un SELECT de 1 fila y no debe
  contarse como «1 fila afectada».
- Autenticación `sql`, `ntlm` o `entraPrincipal` (JavaScript puro, funciona igual desde un Mac); sin
  Kerberos ni los demás modos de Entra (ver [registro-motores-sqlserver.md](registro-motores-sqlserver.md)). Una
  instancia con nombre va sin puerto (SQL Browser, UDP 1434). Por defecto se cifra y se VERIFICA, con las
  CA del sistema además de las del paquete; con un certificado autofirmado el error dice qué interruptor activar.
- Idioma «Español» (el número del error viaja aparte) y `dateFormat: 'ymd'`. `requestTimeout: 0` salvo que se
  pida uno; `abortTransactionOnError: null`; `useColumnNames: false`.
- **XACT_ABORT lo apaga Tessera, no tedious.** Con XACT_ABORT encendido, un Stop (attention) revierte la
  transacción entera; por eso toda sesión (cada propósito del explorador, "Probar" y `tdb`) lo apaga aunque el
  servidor lo traiga encendido por configuración. tedious lo mandaría dentro de su SQL inicial, en un solo lote con
  el idioma, el formato de fecha y el TEXTSIZE, y hay servidores de la familia que rechazan `SET XACT_ABORT`: el
  lote entero quedaría sin aplicar y tedious no falla la conexión por eso. Así que tedious no lo manda y cada sesión
  lee `SERVERPROPERTY('EngineEdition')` en el viaje en que ya lee lo demás y, salvo en la edición analítica (11),
  manda `SET XACT_ABORT OFF` en un lote aparte antes de cualquier sentencia del usuario (`sqlTrasAbrir`). Una
  edición desconocida cuenta como SQL Server. La edición es el único dato por el que se bifurca, nunca el nombre del
  host. Ningún camino usa `connection.reset()`, que reenviaría el SQL inicial.
- La edición analítica habla TDS pero no es un SQL Server completo: además de `SET XACT_ABORT` rechaza
  `FOR XML PATH` (las listas del catálogo de `tdb` se juntan en JavaScript) y puede negar por política las vistas
  de transacciones (la sesión no las sondea allí).
- Las sesiones de árbol y de datos llevan `SET LOCK_TIMEOUT` (error 1222) y la de árbol además READ
  UNCOMMITTED: un CREATE TABLE sin confirmar en una consola colgaba la consulta de `sys.objects`. Las
  consolas no llevan tope (las detiene Stop) y `tdb` sí.

## Consecuencias

- Subir tedious exige volver a pasar `test-sqlserver-comun` contra el servidor de pruebas.

## Descartes

- `mssql` (añade un pool que estorba y esconde el `Connection`), `msnodesqlv8` (binarios por plataforma,
  pasa los decimales por double y su cancelación no funciona sin sondeo), `readOnlyIntent` como candado (en
  un servidor suelto el INSERT se acepta) y sustituir `@azure/identity` por un módulo vacío (frágil).
