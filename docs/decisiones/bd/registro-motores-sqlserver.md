# El descriptor de SQL Server: árbol híbrido, solo lectura impuesta por Tessera y sin cursores vivos

- **Estado:** vigente
- **Ámbito:** `src/shared/motores/sqlserver.ts`, `src/shared/motores/autenticacion.ts`, `src/tdb/sqlserverComun.cjs`,
  `src/tdb/entraSqlserver.cjs`

## Contexto

Driver `tedious` (JS puro) contra SQL Server 2012 o superior (`versionMinima: 11`: `OFFSET`/`FETCH`,
`THROW`, TDS 7.4). Usuario del servidor, cuenta de dominio (NTLM) o entidad de servicio de Microsoft
Entra, con `credenciales: 'usuarioClave'`. Hay servidores que hablan TDS pero solo aceptan Entra, y a
quien se conecta le dan un id de aplicación y un secreto, sin el identificador del inquilino.

## Decisión

- **Árbol híbrido** (`nivelBases: 'sinBaseFija'`): la base es opcional; con base fija el árbol es el de
  PostgreSQL y sin ella hay un nivel «Bases».
- **Solo lectura impuesto por Tessera** (`candadoSoloLectura: 'clasificadorYEnvoltorio'`): el servidor
  no tiene candado y ningún `EXEC` pasa en solo lectura, porque un procedimiento puede hacer `COMMIT`
  de la transacción de fuera (`rutinasConfirmanPorDentro: true`). El DDL es transaccional.
- Cifrado verificado por defecto (`TLS_POR_DEFECTO`), con el interruptor «Confiar en el certificado del servidor».
- **Entra como entidad de servicio** (`autenticacion: 'entraPrincipal'`): el id de la aplicación va en
  `user` y el secreto, en el almacén de secretos como una contraseña; no hay campo de inquilino ni dato
  nuevo en disco. tedious exige el inquilino para su modo de secreto de cliente, así que se usa su
  `token-credential` con una credencial propia (`CredencialEntra`). El inquilino lo dice el servidor en
  el FEDAUTHINFO del inicio de sesión (`stsurl` y `spn`); un envoltorio de
  `Login7TokenHandler.prototype.onFedAuthInfo`, instalado una vez, se lo entrega a la credencial de
  SU conexión (`connection.config.authentication.options.credential`), sin estado compartido entre
  conexiones. Es un interno de tedious, como el parche de valores exactos: con otra versión que la
  fijada, o sin el método, la conexión falla con `TESSERA-MSSQL-ENTRA-DRIVER`.
- **El servidor no decide a dónde va el secreto.** Antes de crear la credencial de Entra se valida
  lo que respondió: `stsurl` en `https`, sin usuario, puerto, consulta ni fragmento, con el host en una
  lista cerrada de los de inicio de sesión de Entra y una ruta de un solo segmento con forma de GUID;
  `spn` en la lista cerrada de los recursos de SQL de cada nube, y el alcance que pide tedious, el de
  ese recurso. La autoridad se construye con el host de la lista y el GUID, nunca con la cadena del
  servidor. Si algo no cumple, `TESSERA-MSSQL-ENTRA-SERVIDOR` y no se crea ninguna credencial: un
  servidor no puede conseguir que Tessera le entregue un token válido para otro servicio.
- **Con Entra siempre se cifra y se verifica el certificado** (`exigeCifradoVerificado`): el token
  viaja al servidor. Una conexión guardada con otro cifrado no conecta (`TESSERA-MSSQL-CONFIG`); el
  formulario fija el cifrado al elegirla y apaga sus interruptores, y un certificado que no se puede
  verificar no propone confiar en él. Por túnel SSH se verifica contra `hostTls`.
- El rechazo de Entra llega de tedious como `EFEDAUTH` con el error de `@azure/identity` dentro; se
  dice como `TESSERA-MSSQL-ENTRA` con el código `AADSTS…` y su línea, sin el secreto ni el token.
- El token lo pide el proceso que conecta: el trabajador del explorador y `tdb`, que corren en el
  anfitrión (también cuando la orden llega del buzón de un contenedor), con su red. El secreto nunca
  entra al contenedor.
- `obligatorios` lleva host y puerto aunque haya instancia: la forma en disco de una conexión de red es
  host + puerto y el puerto se guarda (1433) aunque no se use, porque lo resuelve SQL Browser.
  `descartarAlGuardar: ['sid']` quita el SID que dejó Oracle.
- Paginado `offsetFetch`. Sin cursores vivos (`lectorPorId` y `mantenerCursor` a `false`): una petición
  pausada de tedious deja 3 bloqueos puestos y un `ALTER` de otra sesión espera. «Más» en una
  consola re-ejecuta y salta filas.
- Cancelar corta la petición con el attention de TDS y la conexión sigue usable: `procesoPorSesion: false`.
- Carpetas: Tablas, Vistas, Rutinas, Sinónimos, Secuencias y Tipos. `esquemaImplicito: 'dbo'`;
  `esquemaDelSistema` por nombre exacto: `sys`, `INFORMATION_SCHEMA`, `guest` y los roles fijos.
- `esquemaTransaccional: false`: lo que cambia es la base (`USE`), que un `ROLLBACK` no deshace;
  `fijarEsquemaValida: true` (un `USE` inválido falla en el acto). `explainPideValores: false`:
  `SHOWPLAN_XML` compila sin ejecutar. `identidadSinPk: 'unicaNoNula'`; formateador `transactsql`.

## Descartes

- Puerto e instancia como grupo excluyente: `GrupoExcluyenteDestino` es de campos de texto y cambiar la
  forma en disco dejaría ajenas las conexiones de red de hoy en `tdb` viejos.
- Kerberos/SSPI y los demás modos de Entra (inicio de sesión interactivo, identidad administrada, la
  cadena de credenciales del entorno): `DbAutenticacion` los prevé como valores futuros.
- Un campo de inquilino escrito a mano: el servidor ya lo dice, y validado contra las listas no deja
  llevar el secreto a otro sitio.
- Sondear el servidor antes de conectar para saber el inquilino: una conexión de más, y el inquilino
  puede llegar en la misma conexión que inicia sesión.

Ver también [motores-sesion-sqlserver.md](motores-sesion-sqlserver.md).
