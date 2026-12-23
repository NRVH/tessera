# Decisiones de diseño (ADR)

Aquí viven las decisiones de peso de Tessera. El código las cita desde su cabecera
(`Decisiones: docs/decisiones/<dominio>/<tema>.md`) y la guardia `test:cabeceras` comprueba que
la ruta existe. Las reglas generales del código están en
[`../ESTANDAR_CODIGO.md`](../ESTANDAR_CODIGO.md).

## Cuándo una decisión es «de peso»

Cuando revertirla rompería algo que no se ve leyendo el código —un fallo medido, una
plataforma, un dato, la seguridad— o cuando un colaborador sensato la «arreglaría» por error.
Lo demás no se escribe: el porqué de un detalle cabe en una línea junto al código, y la
historia de cómo se llegó a él está en git.

## Dónde

`docs/decisiones/<dominio>/<tema>.md`, sin números (dos personas pueden escribir a la vez sin
chocar). El dominio es el del código (`bd`, `git`, `agentes`, `sandbox`, `editor`,
`calidad`…) y el tema, unas palabras en minúscula separadas por guiones.

## Índice

Una línea por ADR: enlace y la decisión en una frase. Agrupadas por dominio, en orden
alfabético.

### actualizacion

- [actualizacion/cadencia-y-reintentos.md](actualizacion/cadencia-y-reintentos.md) — el feed se
  comprueba con una cadencia por foco y un solo `setTimeout` rearmable, y un fallo de red pasajero
  se reintenta en silencio.
- [actualizacion/ciclo-y-estados.md](actualizacion/ciclo-y-estados.md) — la actualización se
  descarga sin preguntar, se prepara en disco y se aplica al cerrar; todo fallo se ve y nada se
  promete sin motor armado.
- [actualizacion/marcador-y-prevuelos.md](actualizacion/marcador-y-prevuelos.md) — el marcador en
  `userData` es la memoria del ciclo: se sella síncrono tras los pre-vuelos, justo antes de ceder el
  control, y agota dos intentos.
- [actualizacion/relevo-de-macos.md](actualizacion/relevo-de-macos.md) — el guion de macOS verifica el
  ZIP y exige Developer ID del mismo equipo cuando corresponde, antes de sustituir la app.
- [actualizacion/relevo-de-windows.md](actualizacion/relevo-de-windows.md) — en Windows la aplica
  un relevo: una copia de la app fuera de la carpeta de instalación que supervisa al instalador y
  cuenta cómo acabó.

### agentes

- [agentes/actualizacion-nativa.md](agentes/actualizacion-nativa.md) — la actualización de los
  agentes nativos la orquesta el renderer en tres fases con la API de cada pane, localizado por su
  sesión del momento y no por la clave del target.
- [agentes/agente-de-la-terminal.md](agentes/agente-de-la-terminal.md) — un agente propio del
  perfil, con carpeta e historial definitivos, a la derecha de la terminal a pantalla completa por
  CSS: salir lo oculta, «Cerrar» lo termina, y hibernar el perfil también duerme a los que no son pestaña.
- [agentes/agente-diferido.md](agentes/agente-diferido.md) — un proyecto que nace para ver un
  archivo desde el sistema nace con el agente sin arrancar y su columna plegada, hasta que se pide.
- [agentes/agentes-manuales.md](agentes/agentes-manuales.md) — agentes definidos a mano en pestañas
  con un «+»: las carpetas las decide Tessera, sin lo que no sabe leer, y en Docker una capa de imagen por perfil.
- [agentes/boton-agentes-nativos.md](agentes/boton-agentes-nativos.md) — el botón de los agentes
  nativos nunca se deshabilita (se deshabilita la acción de dentro, con su motivo) y su resultado
  es pegajoso.
- [agentes/columna-del-agente.md](agentes/columna-del-agente.md) — la columna monta un pane vivo
  por target abierto de todos los perfiles y el mosaico no cambia la forma del árbol.
- [agentes/contexto-ancla-de-conversacion.md](agentes/contexto-ancla-de-conversacion.md) — el
  chat vivo se ancla al que Tessera abrió y a los envíos del usuario, en vez de adivinarse por el
  último evento.
- [agentes/contexto-de-la-conversacion.md](agentes/contexto-de-la-conversacion.md) — el anillo
  mide el chat vivo elegido por el ancla, por la cola del transcript, sin retroceder y con la
  ventana estimada.
- [agentes/conversaciones-cabeza-por-lineas.md](agentes/conversaciones-cabeza-por-lineas.md) — la
  cabeza del transcript se lee por líneas: una línea gigante (una imagen pegada) se compacta o se
  salta, y no descarta la conversación.
- [agentes/conversaciones-criba-por-carpeta.md](agentes/conversaciones-criba-por-carpeta.md) — el
  historial se criba por el nombre de la carpeta de Claude Code y el filtro exacto sigue
  decidiendo por ruta.
- [agentes/conversaciones-nombres-propios.md](agentes/conversaciones-nombres-propios.md) — los
  nombres propios de las conversaciones viven en un JSON de Tessera, una sola instancia, y nunca
  se escriben en el transcript.
- [agentes/contratos-con-los-cli.md](agentes/contratos-con-los-cli.md) — lo que se lee de los CLIs
  se reconoce por su forma, un vigía anota lo que deja de entenderse y una sonda lo comprueba contra
  los CLIs instalados.
- [agentes/cuentas-por-perfil-y-agente.md](agentes/cuentas-por-perfil-y-agente.md) — las cuentas
  de agente son por (perfil, agente), las que quiera el usuario, privadas del perfil y con solo
  metadatos en el registro.
- [agentes/hibernacion-por-inactividad.md](agentes/hibernacion-por-inactividad.md) — el agente
  nativo de un proyecto fuera de pantalla se cierra solo tras N minutos sin E/S, matando su árbol sin
  teclear nada, con vetos (trabajando, segundo plano, tareas delegadas, sin revisar…) y un estado propio en el
  renderer.
- [agentes/nativos-actualizacion-del-host.md](agentes/nativos-actualizacion-del-host.md) — la
  versión instalada la dice el binario, la última su canal y su método, y un candado retiene las
  aperturas.
- [agentes/nativos-bloqueadores-windows.md](agentes/nativos-bloqueadores-windows.md) — antes de
  reinstalar un CLI en Windows se avisa de quién tiene abierta su carpeta, por raíces y sin
  contar a Tessera.
- [agentes/nativos-ejecucion-en-shell.md](agentes/nativos-ejecucion-en-shell.md) — las sondas y
  órdenes de los agentes nativos van por la shell de las sesiones, con tope propio y muerte del
  árbol.
- [agentes/nativos-orden-por-metodo.md](agentes/nativos-orden-por-metodo.md) — la orden de
  actualización sale de la tabla método × plataforma, y en Windows Codex nunca se actualiza a sí
  mismo.
- [agentes/pane-del-agente-sin-re-render.md](agentes/pane-del-agente-sin-re-render.md) — el pane
  del agente va memoizado y la columna le pasa props de identidad estable, para que la ventana no
  repinte los panes de todos los perfiles.
- [agentes/sesion-del-agente-en-el-main.md](agentes/sesion-del-agente-en-el-main.md) — la sesión
  del agente toma el refcount de su credencial antes de tocar Docker y nunca para el contenedor.
- [agentes/buscar-en-el-historial.md](agentes/buscar-en-el-historial.md) — `tctx buscar`: el agente busca en
  las conversaciones de su proyecto cuando lo necesita; en Docker, solo en las de su cuenta.
- [agentes/delegar-en-cuentas-de-docker.md](agentes/delegar-en-cuentas-de-docker.md) — `tctx delegar`: un
  agente nativo manda tareas a las cuentas de Docker de su perfil y lee el resultado, sin abrir su ventana.
- [agentes/traspaso-entre-agentes.md](agentes/traspaso-entre-agentes.md) — «Continuar esta conversación»: el mismo
  agente sigue la misma conversación (se copia a la cuenta de destino); otro recibe un traspaso derivado.
- [agentes/configuracion-editable.md](agentes/configuracion-editable.md) — la configuración de un agente se edita en
  sus archivos reales, sin opciones propias de Tessera, sin pisar lo que escribe el CLI ni seguir enlaces.
- [agentes/contexto-de-los-agentes.md](agentes/contexto-de-los-agentes.md) — el contexto de los agentes se organiza
  por lo que es (reglas, documentos, configuración de Docker) en dos niveles, global y perfil, y un solo diálogo.
- [agentes/documentos-del-perfil.md](agentes/documentos-del-perfil.md) — los agentes leen los documentos de
  referencia del global y del perfil con `tctx docs`, por su nombre, igual en nativo y en Docker.
- [agentes/reglas-del-perfil.md](agentes/reglas-del-perfil.md) — las reglas del perfil las escribe o
  aprueba el usuario (un agente solo las propone con `tctx`) y llegan en el arranque a todo agente del perfil.
- [agentes/modo-por-agente.md](agentes/modo-por-agente.md) — los proyectos no tienen modo: cada
  agente elige en su botón de cuenta la del sistema o una de Docker, y la terminal es siempre nativa.
- [agentes/sesion-linea-de-arranque.md](agentes/sesion-linea-de-arranque.md) — la línea de
  arranque del agente es una función pura que entrecomilla el briefing según la shell que la
  recibe.
- [agentes/terminal-del-agente.md](agentes/terminal-del-agente.md) — la terminal del agente abre
  su sesión la primera vez que se mira, vive hasta desmontarse y nada envuelve su nodo.
- [agentes/textos-espacio-de-datos.md](agentes/textos-espacio-de-datos.md) — el agente del
  espacio de datos se nombra «el agente de datos» desde una sola función; en un proyecto los
  textos no cambian.
- [agentes/turnos-actividad-del-agente.md](agentes/turnos-actividad-del-agente.md) — el turno lo
  abre el Enter, lo cierra el transcript y el pty solo dice «trabajando».
- [agentes/turnos-estado-informado.md](agentes/turnos-estado-informado.md) — si el agente informa su
  estado (OSC 7501), manda él desde el primer aviso de la sesión; la deducción queda para el que no
  informa, y el main contesta la sonda en el mismo trozo.
- [agentes/turnos-marcas-del-transcript.md](agentes/turnos-marcas-del-transcript.md) — el fin de
  turno se lee del transcript por orden, sin marca no se inventa y los subagentes no cuentan.
- [agentes/uso-de-cuenta.md](agentes/uso-de-cuenta.md) — el uso de cuenta se cachea con suelo de
  red y backoff, y una ventana vencida se pone a 0 % marcada.
- [agentes/uso-ventanas-de-la-cuenta.md](agentes/uso-ventanas-de-la-cuenta.md) — el pie del agente
  enseña las ventanas de uso que trae la cuenta (dos semanales si las tiene), sin dar ninguna por
  supuesta, y una escalera de anchos decide cuáles ceden.
- [agentes/uso-token-de-claude-en-mac.md](agentes/uso-token-de-claude-en-mac.md) — el token de
  Claude Code sale del llavero solo en macOS y en modo host, y el fallo no es lo mismo que la
  ausencia.
- [agentes/ventana-de-agente.md](agentes/ventana-de-agente.md) — la ventana de agente es otra
  BrowserWindow con el agente nativo en la carpeta del usuario, un perfil sintético y su salida
  enrutada por dueño; su X cierra solo ella y la de la principal, solo lo suyo.

### app

- [app/arranque-relevo-e-instancia-unica.md](app/arranque-relevo-e-instancia-unica.md) — el
  proceso decide al cargar si es el relevo o Tessera, y solo Tessera toma el cerrojo de instancia
  única.
- [app/atajos-y-menu.md](app/atajos-y-menu.md) — sin menú en Windows, el mínimo en macOS, y los
  atajos de ventana por `before-input-event`.
- [app/cierre-ordenado.md](app/cierre-ordenado.md) — todo cierre pasa por un único cierre
  ordenado que pregunta antes, apaga en orden, decide la actualización al final y no deja el
  proceso vivo.
- [app/idioma.md](app/idioma.md) — la interfaz habla español o inglés, con textos tipados junto a su
  código, y el idioma se fija al arrancar.
- [app/redaccion.md](app/redaccion.md) — los textos en español son formales, tratan de usted y no dejan lugar a
  dudas.
- [app/registro-de-salud.md](app/registro-de-salud.md) — las versiones alpha graban un registro
  local de memoria y procesos; la pública no graba nada.
- [app/ventana-arranque-y-recuperacion.md](app/ventana-arranque-y-recuperacion.md) — la ventana
  nace maximizada en el monitor principal, se muestra aunque no llegue `ready-to-show` y se
  recupera sola.
- [app/ventana-barra-de-titulo.md](app/ventana-barra-de-titulo.md) — la barra de título la pinta
  el renderer y los botones los pone el sistema, alineados con el zoom.
- [app/volcados-de-caida.md](app/volcados-de-caida.md) — en las alpha, con «Experimental» encendido,
  las caídas nativas dejan un volcado local que el siguiente arranque anota en `crash.log`; nada
  se sube y, apagado, se borran.

### bd

- [bd/adaptador-oracle-escalada-y-stop.md](bd/adaptador-oracle-escalada-y-stop.md) — Oracle escala
  de thin a thick por el error del servidor y el Stop en thick va con DISABLE_OOB.
- [bd/adaptador-mysql-conexion-y-celdas.md](bd/adaptador-mysql-conexion-y-celdas.md) — MySQL
  verifica el certificado contra el servidor real también por el túnel y deja cada valor como su
  texto exacto.
- [bd/adaptador-mysql-solo-lectura.md](bd/adaptador-mysql-solo-lectura.md) — en MySQL el agente
  solo lee: el servidor en READ ONLY, una sentencia por orden y lo que el prefijo no ve, rechazado.
- [bd/adaptador-redis-cliente-y-marcas.md](bd/adaptador-redis-cliente-y-marcas.md) — el cliente de
  Redis se configura contra los defectos de ioredis y lo que es lectura lo dicen las marcas.
- [bd/adaptador-redis-solo-lectura-y-texto.md](bd/adaptador-redis-solo-lectura-y-texto.md) — en
  Redis el agente solo lee, con una guardia en dos tiempos, y el texto son comandos de redis-cli.
- [bd/adaptador-sqlite-apertura-y-autorizador.md](bd/adaptador-sqlite-apertura-y-autorizador.md) —
  SQLite se abre solo con su guardia puesta, decidida antes de abrir y con mensajes sin rutas.
- [bd/adaptador-sqlite-guardia-y-sentencias.md](bd/adaptador-sqlite-guardia-y-sentencias.md) — en
  SQLite la guardia es el autorizador y las sentencias de un texto se ejecutan una a una.
- [bd/adaptador-sqlserver-conexion-y-exactos.md](bd/adaptador-sqlserver-conexion-y-exactos.md) — SQL
  Server usa tedious fijado y parcheado para devolver los valores exactos.
- [bd/adaptador-sqlserver-solo-lectura.md](bd/adaptador-sqlserver-solo-lectura.md) — en SQL Server
  el solo lectura lo impone Tessera con tres capas, y el tope de filas cancela la petición.
- [bd/catalogo-ddl.md](bd/catalogo-ddl.md) — «Ver DDL» sale de DBMS_METADATA en Oracle, con
  repliegue a ALL_* y el cuerpo de PL/SQL intacto, y se genera desde el catálogo en el resto.
- [bd/catalogo-motores-mysql.md](bd/catalogo-motores-mysql.md) — el catálogo de MySQL sale de
  `information_schema` con las listas en JSON, y el «Ver DDL», de `SHOW CREATE`.
- [bd/catalogo-motores-oracle.md](bd/catalogo-motores-oracle.md) — el catálogo de Oracle sirve a
  la 11.2: binds con nombre, sin FETCH/OFFSET, y las FK en tres consultas con el hint medido.
- [bd/catalogo-motores-postgres.md](bd/catalogo-motores-postgres.md) — el catálogo de PostgreSQL
  oculta las particiones (y sus FK copiadas) y distingue las rutinas por su firma.
- [bd/catalogo-motores-sqlite.md](bd/catalogo-motores-sqlite.md) — el catálogo de SQLite sale de
  las funciones PRAGMA como tablas, que son lecturas para el autorizador, y solo enseña `main`.
- [bd/catalogo-motores-sqlserver.md](bd/catalogo-motores-sqlserver.md) — SQL Server se lee con
  nombres de tres partes entre corchetes y JOIN a `sys.*`, sin USE, sin STRING_AGG y sin las
  funciones de metadatos.
- [bd/celdas-tipos-de-columna-oracle.md](bd/celdas-tipos-de-columna-oracle.md) — el tipo de una
  columna de Oracle no lleva un tamaño de texto que el driver no sabe dar.
- [bd/celdas-valores-exactos-y-topes.md](bd/celdas-valores-exactos-y-topes.md) — las celdas viajan
  como texto exacto, con topes y las fechas de Oracle desde sus bytes.
- [bd/claves-controlador.md](bd/claves-controlador.md) — Redis explora con SCAN, mueve bytes (la
  clave viaja en base64), confirma siempre lo peligroso y guarda la lista de comandos una vez,
  compartida con `tdb`.
- [bd/conexiones-archivos-de-base-de-datos.md](bd/conexiones-archivos-de-base-de-datos.md) — la
  ruta de una base de archivo no sale del main y solo se acepta de la carpeta anclada, resuelta
  también con `realpath`.
- [bd/conexiones-campos-opcionales.md](bd/conexiones-campos-opcionales.md) — un motor guarda solo
  los opcionales que declara, y el registro de Oracle y PostgreSQL no cambia ni un byte.
- [bd/conexiones-cifrado.md](bd/conexiones-cifrado.md) — el cifrado es el mismo par de interruptores en
  todos los motores de red (confiar o verificar, con las CA del sistema), y Oracle solo verifica.
- [bd/conexiones-edicion-y-ganchos.md](bd/conexiones-edicion-y-ganchos.md) — editar una conexión
  se bloquea antes de tocar el registro si hay una transacción pendiente, y los ganchos no
  deshacen nada.
- [bd/conexiones-que-sobrevive-al-editar.md](bd/conexiones-que-sobrevive-al-editar.md) — cada
  dato aprendido tiene su regla al editar, y cambiar la dirección no conserva nada no gobernado.
- [bd/conexiones-registro-crash-safe.md](bd/conexiones-registro-crash-safe.md) — el registro no
  toca lo que no entiende, `version` nunca baja y cada escritura es todo o nada.
- [bd/conexiones-tdb-como-subproceso.md](bd/conexiones-tdb-como-subproceso.md) — el main nunca
  carga los drivers: «Probar», el agente y las terminales pasan por `tdb` como subproceso.
- [bd/conexiones-tunel-ssh.md](bd/conexiones-tunel-ssh.md) — el túnel SSH de una base lo abre el main
  con una conexión SSH del mismo perfil, uno por base, y lo comparten `tdb` y el explorador.
- [bd/contratos-ajustes-de-bd.md](bd/contratos-ajustes-de-bd.md) — los ajustes de Bases de datos son
  cuatro, con lista cerrada y saneados en un solo módulo.
- [bd/contratos-conexiones.md](bd/contratos-conexiones.md) — el contrato de conexiones no lleva
  secretos hacia el renderer y es una hoja sin imports de valor.
- [bd/contratos-esquemas-visibles.md](bd/contratos-esquemas-visibles.md) — los esquemas visibles se
  cuentan en un módulo compartido, con el esquema por defecto como parámetro.
- [bd/contratos-explorador-sql.md](bd/contratos-explorador-sql.md) — el contrato del explorador SQL:
  respuestas sin excepciones, una sentencia por invoke y filas opacas.
- [bd/contratos-filtro-guiado.md](bd/contratos-filtro-guiado.md) — el filtro guiado es un contrato
  de estructura: el renderer lo arma y el main lo valida otra vez y lo compila.
- [bd/contratos-formatos-de-filas.md](bd/contratos-formatos-de-filas.md) — «Copiar como» y exportar
  comparten un solo serializador de filas.
- [bd/documentos-controlador.md](bd/documentos-controlador.md) — MongoDB tiene contrato propio con
  los valores como texto del shell, el main valida la forma y decide la política, y el renderer
  solo ve ids de lector del main.
- [bd/drivers-catalogo-y-matriz-oracle.md](bd/drivers-catalogo-y-matriz-oracle.md) — un pack del
  Instant Client puede cubrir más de lo que Oracle soporta y lo dice; el centinela va por
  plataforma.
- [bd/drivers-descarga-y-plataformas.md](bd/drivers-descarga-y-plataformas.md) — los clientes se
  descargan a `userData`, por plataforma, con plazo de inactividad y no plazo total.
- [bd/drivers-instalar-desde-dmg.md](bd/drivers-instalar-desde-dmg.md) — el cliente de Apple
  Silicon se instala desde el .dmg con huella, montaje propio, `cp -P` y firma verificada.
- [bd/escritura-sql-contrato-por-motor.md](bd/escritura-sql-contrato-por-motor.md) — cada motor
  escribe su SQL de exportar con su propio módulo, tras un contrato y un registro exhaustivo.
- [bd/escritura-sql-oracle-binario-grande.md](bd/escritura-sql-oracle-binario-grande.md) — un
  binario de más de 2000 bytes se escribe como un bloque PL/SQL, no como un literal.
- [bd/escritura-sql-oracle-sqlplus.md](bd/escritura-sql-oracle-sqlplus.md) — el guion de Oracle
  tiene que pasar por SQL*Plus: líneas cortas, sin controles crudos y sin `&`.
- [bd/escritura-sql-sqlite-y-sqlserver.md](bd/escritura-sql-sqlite-y-sqlserver.md) — SQLite y SQL
  Server escriben una sentencia por línea, con las trampas de su cliente resueltas.
- [bd/explorador-cache-catalogo.md](bd/explorador-cache-catalogo.md) — la caché del catálogo no
  caduca por tiempo y sus cargas en vuelo están atadas a su generación.
- [bd/explorador-consolas-persistencia.md](bd/explorador-consolas-persistencia.md) — las consolas
  son archivos del espacio de datos, versionadas por el hash de su contenido.
- [bd/explorador-controlador.md](bd/explorador-controlador.md) — el controlador es una fachada
  sobre módulos, `ipc.ts` es el único con `ipcMain` y un handler nunca lanza.
- [bd/explorador-familias.md](bd/explorador-familias.md) — MongoDB y Redis heredan un núcleo de
  gestor configurado por el constructor, y los caminos SQL rechazan las conexiones ajenas.
- [bd/explorador-historial.md](bd/explorador-historial.md) — el historial de consultas es privado
  de Tessera, en JSON Lines por perfil, y tapa los secretos al anotar.
- [bd/explorador-salida-de-la-app.md](bd/explorador-salida-de-la-app.md) — al cerrar la app el
  diálogo es nativo, pregunta antes por los cambios sin enviar y nunca espera sin plazo.
- [bd/explorador-stop-en-preparacion.md](bd/explorador-stop-en-preparacion.md) — abrir una tabla
  y «Enviar» se apuntan mientras el main los prepara, para que un Stop no se pierda.
- [bd/filtro-guiado-compilacion.md](bd/filtro-guiado-compilacion.md) — el filtro guiado se compila
  en el main: a SQL con parámetros y una forma distinta por motor, o a texto del shell con los
  valores escapados.
- [bd/mongodb-conexion-y-tipos.md](bd/mongodb-conexion-y-tipos.md) — MongoDB: contraseña fuera de la
  URI, tipos numéricos explícitos y cancelar solo donde el driver puede.
- [bd/mongodb-explain-y-exportar.md](bd/mongodb-explain-y-exportar.md) — el explain de MongoDB va al
  visor de planes y la exportación vuelve a leer por páginas, sin guardar el resultado en memoria.
- [bd/mongodb-interprete-del-shell.md](bd/mongodb-interprete-del-shell.md) — la consola de MongoDB
  interpreta el shell con una lista blanca y nunca ejecuta JavaScript.
- [bd/mongodb-sesion-lectores-y-enviar.md](bd/mongodb-sesion-lectores-y-enviar.md) — la sesión de
  MongoDB aplica la política, guarda lectores por id y envía todo o nada según haya transacciones.
- [bd/mongodb-tdb-salida-y-guardia.md](bd/mongodb-tdb-salida-y-guardia.md) — `tdb` con MongoDB: una
  sentencia por comando, guardia antes de conectar y un documento por bloque.
- [bd/motores-codigo-por-motor.md](bd/motores-codigo-por-motor.md) — el código por motor vive en
  un registro exhaustivo, lo que falta lanza y los archivos por motor no importan `index.ts`.
- [bd/motores-explicar.md](bd/motores-explicar.md) — el Explain nunca ejecuta la sentencia y no
  estropea la transacción del usuario.
- [bd/motores-sesion-sqlite.md](bd/motores-sesion-sqlite.md) — SQLite edita por el alias del
  rowid, conserva la clase de almacenamiento y espera por archivo.
- [bd/motores-sesion-sqlserver.md](bd/motores-sesion-sqlserver.md) — en SQL Server el «esquema»
  de la consola es la base y «Enviar» espera 10 s a un bloqueo.
- [bd/motores-sintaxis-local.md](bd/motores-sintaxis-local.md) — la gramática local de PG carga
  una vez, sin reintento, y solo un abort del runtime la rompe.
- [bd/puente-atajos-de-tdb.md](bd/puente-atajos-de-tdb.md) — tres atajos `tdb` (sh, PowerShell,
  cmd), versionados por carpeta, en LF y con permisos explícitos.
- [bd/puente-buzon-de-docker.md](bd/puente-buzon-de-docker.md) — en Docker el contenedor deja
  peticiones en un buzón de archivos por perfil y el `tdb` real corre en el host.
- [bd/puente-entorno-de-las-terminales.md](bd/puente-entorno-de-las-terminales.md) — `tdb` va
  siempre en el PATH de las terminales nativas y el único ámbito es lo montado.
- [bd/puente-huella-del-destino.md](bd/puente-huella-del-destino.md) — cada contraseña viaja con
  la huella de su destino, calculada igual en el main y en `tdb`.
- [bd/puente-punto-de-escucha-y-concesiones.md](bd/puente-punto-de-escucha-y-concesiones.md) —
  `tdb` pregunta al puente en cada invocación, por named pipe o por un socket en carpeta 0700.
- [bd/puente-textos-del-agente.md](bd/puente-textos-del-agente.md) — los textos que lee el agente
  distinguen catálogo de montado, dan la regla de producción y dicen quién impone el solo lectura.
- [bd/redis-sentinel-y-cluster.md](bd/redis-sentinel-y-cluster.md) — Redis a Sentinel y a Cluster con
  un campo de topología: sin túnel, el SCAN de Cluster con un cursor compuesto y lo que no tiene sentido, dicho.
- [bd/registro-motores-descriptor.md](bd/registro-motores-descriptor.md) — lo que cambia de un motor
  a otro es un descriptor de datos, en una unión por familia, y lo que cambia del lenguaje SQL es
  una tabla de banderas con el dialecto igual al motor.
- [bd/registro-motores-guardia-de-motores-sueltos.md](bd/registro-motores-guardia-de-motores-sueltos.md) —
  una guardia impide que el código común vuelva a dar por hecho un motor concreto.
- [bd/registro-motores-mongodb-y-redis.md](bd/registro-motores-mongodb-y-redis.md) — los
  descriptores de MongoDB y Redis: sin usuario obligatorio, sin TLS por defecto y solo lectura por
  lista blanca.
- [bd/registro-motores-mysql.md](bd/registro-motores-mysql.md) — MySQL y MariaDB son un motor: la
  base es el esquema, mysql2 en JavaScript y el léxico con el modo SQL que fija Tessera.
- [bd/registro-motores-sqlite.md](bd/registro-motores-sqlite.md) — el descriptor de SQLite: un
  archivo, un proceso por consola y nunca un cursor vivo.
- [bd/registro-motores-sqlserver.md](bd/registro-motores-sqlserver.md) — el descriptor de SQL
  Server: árbol híbrido, solo lectura impuesta por Tessera y sin cursores vivos.
- [bd/rejilla-edicion-identidad.md](bd/rejilla-edicion-identidad.md) — la rejilla solo edita lo
  que identifica con certeza y compara lo que leyó antes de escribir.
- [bd/rejilla-envio-bloqueos.md](bd/rejilla-envio-bloqueos.md) — «Enviar» espera los bloqueos con
  tope, por lotes y antes de escribir nada, y busca la fila culpable por bisección.
- [bd/rejilla-paginado.md](bd/rejilla-paginado.md) — la rejilla pagina con la forma que admite
  cada motor, sin FETCH en Oracle y con el ROWID sin alias de tabla.
- [bd/rejilla-sql-fragmentos.md](bd/rejilla-sql-fragmentos.md) — el WHERE y el ORDER BY del
  usuario se validan con el léxico y van en líneas propias.
- [bd/secretos-sin-llavero-en-linux.md](bd/secretos-sin-llavero-en-linux.md) — en Linux, sin llavero
  del escritorio, Tessera no guarda contraseñas, y el mensaje dice cómo instalar uno.
- [bd/sesiones-esquema-de-consola.md](bd/sesiones-esquema-de-consola.md) — el esquema de una
  consola se reaplica al abrir, solo se olvida si no existe y un lector queda atado al suyo.
- [bd/sesiones-exportar-con-cursor-vivo.md](bd/sesiones-exportar-con-cursor-vivo.md) — exportar
  lee con un cursor vivo en una sesión efímera propia y escribe a un temporal que se renombra.
- [bd/sesiones-por-motor.md](bd/sesiones-por-motor.md) — lo que cambia por motor en las sesiones
  es una capacidad del descriptor o un método del motor, nunca un `d === 'oracle'`.
- [bd/sesiones-procesos-y-autoridad.md](bd/sesiones-procesos-y-autoridad.md) — un proceso por
  conexión (SQLite, uno por consola), una cola de una plaza por sesión y la autoridad en el main.
- [bd/sesiones-protocolo-del-trabajador.md](bd/sesiones-protocolo-del-trabajador.md) — el proceso
  de sesión es Electron haciendo de Node, habla por el canal de `fork` y no decide nada.
- [bd/sesiones-solo-lectura-impuesta.md](bd/sesiones-solo-lectura-impuesta.md) — el explorador
  obedece la solo lectura que se le impone, no el interruptor de la conexión, que es de los agentes.
- [bd/sql-avisos-lexicos.md](bd/sql-avisos-lexicos.md) — los avisos de la consola son léxicos y no
  bloquean: orientan, y decide el servidor.
- [bd/sql-dml-rejilla-un-constructor.md](bd/sql-dml-rejilla-un-constructor.md) — «Enviar» construye
  su DML con un solo constructor para los dos lados, con binds y nombres citados.
- [bd/sql-lexico-y-divisor-compartidos.md](bd/sql-lexico-y-divisor-compartidos.md) — el léxico y el
  divisor SQL son uno solo para el main y el renderer, y el main vuelve a partir cada sentencia.
- [bd/sql-posicion-error.md](bd/sql-posicion-error.md) — la posición de un error del servidor se
  convierte en un solo sitio, el main, entre tres unidades distintas.
- [bd/sql-solo-lectura-lista-blanca.md](bd/sql-solo-lectura-lista-blanca.md) — la solo lectura del
  clasificador es una lista blanca estricta y un clasificador que duda rechaza.
- [bd/sql-tsql-unidad-entera.md](bd/sql-tsql-unidad-entera.md) — en T-SQL el clasificador mira la
  unidad entera, por tramos, y hereda el más peligroso.
- [bd/tdb-motores-por-datos.md](bd/tdb-motores-por-datos.md) — los motores de `tdb` son datos en
  `motores.cjs`, con paridad contra shared.
- [bd/tdb-registro-como-el-main.md](bd/tdb-registro-como-el-main.md) — `tdb` lee el registro como el
  main y no usa lo que el main no usa.
- [bd/trabajador-ciclo-de-vida.md](bd/trabajador-ciclo-de-vida.md) — el proceso de sesión no toca
  stdout, no muere por una promesa huérfana y sale a mano.
- [bd/trabajador-mysql-sesion.md](bd/trabajador-mysql-sesion.md) — la sesión MySQL sigue la
  transacción por el estado del servidor, Detener es un KILL QUERY desde otra conexión, el
  «esquema» de la consola es la base y la rejilla no edita lo que su texto no escribe.
- [bd/trabajador-oracle-sesion.md](bd/trabajador-oracle-sesion.md) — la sesión Oracle fija formato
  por execute, lee con cursor vivo y pone el candado sentencia a sentencia.
- [bd/trabajador-postgres-sesion.md](bd/trabajador-postgres-sesion.md) — la sesión PostgreSQL abre
  el cliente con las opciones de sesión en el constructor y el oyente de error antes de conectar,
  lee con `pg-cursor` y lo cierra en el acto, refija formatos y cancela por CancelRequest.
- [bd/trabajador-redis-cancelar.md](bd/trabajador-redis-cancelar.md) — en Redis cancelar es soltar
  el comando bloqueado o abandonar la conexión.
- [bd/trabajador-sqlite-sesion.md](bd/trabajador-sqlite-sesion.md) — la sesión SQLite es un proceso
  por consola, sin cursor vivo, con el autorizador como guardia.
- [bd/trabajador-sqlserver-sesion.md](bd/trabajador-sqlserver-sesion.md) — la sesión SQL Server lee
  todos los conjuntos en flujo, revierte cada sentencia de solo lectura y corta con attention.
- [bd/transacciones-enviar-todo-o-nada.md](bd/transacciones-enviar-todo-o-nada.md) — «Enviar»
  aplica todo o nada en una sesión efímera propia, con Stop hasta antes del COMMIT.
- [bd/transacciones-maquina-de-estados.md](bd/transacciones-maquina-de-estados.md) — la política
  de transacciones vive en una máquina de estados pura que aplica lo de detrás con el resultado
  real.
- [bd/transacciones-perdidas-y-commit-en-camino.md](bd/transacciones-perdidas-y-commit-en-camino.md)
  — una sesión perdida nunca se re-ejecuta, y con un COMMIT en camino se dice «no se sabe».
- [bd/transacciones-produccion-y-manual.md](bd/transacciones-produccion-y-manual.md) — producción
  informa y pide confirmar cada escritura, y sus consolas nacen en Manual.
- [bd/ui-arbol-cache-meta.md](bd/ui-arbol-cache-meta.md) — la caché de catálogo del renderer es un
  módulo que solo invalida el evento del main, y marca obsoleto en vez de borrar.
- [bd/ui-arbol-componente.md](bd/ui-arbol-componente.md) — el lateral de BD solo selecciona al
  clic, busca en lo cargado y llama a sus hooks en un orden fijo de efectos.
- [bd/ui-arbol-filas-y-carga.md](bd/ui-arbol-filas-y-carga.md) — cada fila sabe su carga y su
  única acción, y las conexiones ajenas se explican con un solo criterio.
- [bd/ui-arbol-modelo.md](bd/ui-arbol-modelo.md) — el árbol se aplana en puro, pide lo que falta
  desde un solo sitio, usa claves de tupla unidas por NUL y el nivel «Bases» comparte el popover
  del «N de M».
- [bd/ui-area-conexiones-y-sesiones.md](bd/ui-area-conexiones-y-sesiones.md) — conocidas y ajenas
  llegan en una petición y un estado por perfil, y las sesiones como foto más cambios.
- [bd/ui-area-estado-de-la-vista.md](bd/ui-area-estado-de-la-vista.md) — la vista de BD no se
  persiste y solo se poda con listas que se entienden (nunca con un formato ajeno).
- [bd/ui-area-iconos.md](bd/ui-area-iconos.md) — los glifos de BD viven en un solo módulo, con
  glifo propio por motor salvo el logo oficial de PostgreSQL sin tocar, y el color de cada motor
  lleva el del tema oscuro en el SVG y el del claro en `arbol.css`.
- [bd/ui-area-marca-de-entorno.md](bd/ui-area-marca-de-entorno.md) — el entorno se marca con un
  solo componente, chip o franja, con colores de contraste medido en los dos temas.
- [bd/ui-area-modelo-de-pestanas.md](bd/ui-area-modelo-de-pestanas.md) — las pestañas de BD son un
  reducer puro propio, sin efímeras, con ids JSON de tuplas.
- [bd/ui-area-pestanas-y-panes.md](bd/ui-area-pestanas-y-panes.md) — el área monta los panes de
  todos los perfiles en keep-alive y cerrar pregunta al pane.
- [bd/ui-area-tira-de-pestanas.md](bd/ui-area-tira-de-pestanas.md) — la tira de BD reutiliza la
  del editor, con un indicador por pestaña y un arrastre que solo acepta lo suyo.
- [bd/ui-autocompletado-catalogo.md](bd/ui-autocompletado-catalogo.md) — el catálogo del
  autocompletado es un adaptador sobre la caché del árbol, sin almacén propio.
- [bd/ui-autocompletado-contexto.md](bd/ui-autocompletado-contexto.md) — el contexto sale de una
  pila de niveles sobre el léxico compartido, no de un parser.
- [bd/ui-autocompletado-espera-y-division.md](bd/ui-autocompletado-espera-y-division.md) — un solo
  tope de espera por pregunta, y cada versión del modelo se parte una vez.
- [bd/ui-autocompletado-filtro-y-orden.md](bd/ui-autocompletado-filtro-y-orden.md) — el
  autocompletado filtra por subcadena y ordena por niveles propios; Monaco solo pinta.
- [bd/ui-autocompletado-fks-y-estrella.md](bd/ui-autocompletado-fks-y-estrella.md) — las FKs se
  sugieren tras JOIN y ON, y el `*` solo se expande con todas sus columnas al día.
- [bd/ui-autocompletado-registro.md](bd/ui-autocompletado-registro.md) — un proveedor por lenguaje
  para toda la app, enrutado por la URI del modelo y con el esquema leído al preguntar.
- [bd/ui-claves-arbol.md](bd/ui-claves-arbol.md) — el árbol de claves acumula el SCAN por base, no
  da por vacía una vuelta sin claves y agrupa por `:` sin cambiar el nombre.
- [bd/ui-claves-borrar-por-patron.md](bd/ui-claves-borrar-por-patron.md) — borrar por patrón en Redis
  enseña lo que borra y borra exactamente eso, con `UNLINK` por la consola y la política del main.
- [bd/ui-claves-consola.md](bd/ui-claves-consola.md) — la consola de Redis ejecuta un comando por
  línea, confirma lo peligroso y la producción de uno en uno, lleva registro propio y completa el
  nombre del comando.
- [bd/ui-claves-edicion-elementos.md](bd/ui-claves-edicion-elementos.md) — el visor de Redis edita
  list, set, zset y stream y crea claves, con un comando por acción y sin pisar nada.
- [bd/ui-claves-exportar-json.md](bd/ui-claves-exportar-json.md) — exportar una clave a JSON lee la
  clave entera en el renderer y el main solo guarda el texto.
- [bd/ui-claves-visor.md](bd/ui-claves-visor.md) — el visor de una clave edita por la consola del
  main enseñando el comando, lee con una petición cancelable, sangra el JSON sobre el texto y acota
  lo que pinta.
- [bd/ui-conexion-borrador.md](bd/ui-conexion-borrador.md) — la contraseña es de solo escritura y
  solo viaja lo que el motor declara.
- [bd/ui-conexion-campos.md](bd/ui-conexion-campos.md) — las reglas de los campos son del
  descriptor compartido y el renderer solo añade la presentación.
- [bd/ui-conexion-clientes.md](bd/ui-conexion-clientes.md) — los clientes de base de datos solo se
  enseñan con un motor que los usa, y siempre con salida a mano.
- [bd/ui-conexion-dialogo.md](bd/ui-conexion-dialogo.md) — el diálogo pinta lo que dice el
  descriptor, prueba siempre lo guardado y el main sigue siendo la autoridad.
- [bd/ui-consola-barra-y-pane.md](bd/ui-consola-barra-y-pane.md) — la barra describe a la izquierda
  y actúa con iconos a la derecha, y popovers y diálogos van por portal.
- [bd/ui-consola-estado.md](bd/ui-consola-estado.md) — la consola SQL es un reducer puro aplicado
  de forma síncrona por un hook dueño del modelo que orquesta sentencia a sentencia, y la sesión
  la pinta el main.
- [bd/ui-consola-formato-y-salida.md](bd/ui-consola-formato-y-salida.md) — el formateo solo cambia
  blancos y caja, con guarda por tokens, y los textos de la Salida son contrato.
- [bd/ui-consola-historial.md](bd/ui-consola-historial.md) — el historial filtra en el main e
  inserta en el cursor, nunca desde una lista vieja.
- [bd/ui-consola-lote-stop-y-cierre.md](bd/ui-consola-lote-stop-y-cierre.md) — el lote se confirma
  una vez antes de enviar nada, y Stop y el cierre alcanzan todo lo que está en vuelo.
- [bd/ui-consola-monaco.md](bd/ui-consola-monaco.md) — las marcas viven en el modelo, con tres
  dueños de marcadores y lenguajes propios registrados síncronos.
- [bd/ui-consola-popovers.md](bd/ui-consola-popovers.md) — los popovers de esquemas se manejan
  desde el filtro, y el de la consola elige uno y cancela con el clic fuera.
- [bd/ui-datos-pestana.md](bd/ui-datos-pestana.md) — la pestaña de datos es la dueña de la lectura
  y de lo pendiente, y sus acciones asíncronas solo leen un núcleo estable.
- [bd/ui-documentos-coleccion.md](bd/ui-documentos-coleccion.md) — la colección tiene tabla propia,
  panel JSON de texto y un «Enviar» que deja la política al main.
- [bd/ui-documentos-consola.md](bd/ui-documentos-consola.md) — la consola de documentos pregunta
  por cada sentencia rechazada y reenvía la confirmación tal cual.
- [bd/ui-documentos-lenguaje-de-consola.md](bd/ui-documentos-lenguaje-de-consola.md) — la consola
  de documentos usa un lenguaje propio de solo coloreado, sin el servicio de TypeScript.
- [bd/ui-documentos-texto-y-cambios.md](bd/ui-documentos-texto-y-cambios.md) — el documento se lee
  de forma léxica, los cambios van por `_id` y cada modo de consulta recuerda lo suyo.
- [bd/ui-rejilla-editor-y-envio.md](bd/ui-rejilla-editor-y-envio.md) — el editor de celda confirma
  sin robar el foco y el diálogo de «Enviar» no deja reenviar por reflejo.
- [bd/ui-rejilla-filtro-guiado.md](bd/ui-rejilla-filtro-guiado.md) — el filtro guiado es una lista
  de condiciones con desplegables nativos y el texto libre detrás de un botón.
- [bd/ui-rejilla-modelo-cambios.md](bd/ui-rejilla-modelo-cambios.md) — los cambios se nombran por
  su posición en lo cargado y viajan en un orden fijo que el cliente no altera.
- [bd/ui-rejilla-modelo-exportar.md](bd/ui-rejilla-modelo-exportar.md) — exportar lo escribe el
  main, y el renderer sigue su progreso con un solo oyente para todas.
- [bd/ui-rejilla-modelo-memoria.md](bd/ui-rejilla-modelo-memoria.md) — las filas en memoria de
  todas las rejillas comparten un tope global de celdas.
- [bd/ui-rejilla-modelo-panes.md](bd/ui-rejilla-modelo-panes.md) — las pestañas de datos deciden
  con el descriptor del motor y cada error dice su siguiente paso.
- [bd/ui-rejilla-modelo-pintado.md](bd/ui-rejilla-modelo-pintado.md) — la rejilla es propia,
  virtual en los dos ejes, y pinta el valor sin reinterpretarlo.
- [bd/ui-rejilla-modelo-resultados.md](bd/ui-rejilla-modelo-resultados.md) — cada resultado de la
  consola es una pestaña dueña de su rejilla o su plan que sigue montada al ocultarse; los
  resultados se sustituyen por lote y releen en la sesión de su consola.
- [bd/ui-rejilla-modelo-teclado.md](bd/ui-rejilla-modelo-teclado.md) — el teclado de la rejilla
  sigue a las hojas de cálculo y fija sus mitades negativas por plataforma.
- [bd/ui-rejilla-visor-fuente.md](bd/ui-rejilla-visor-fuente.md) — fuente y DDL se leen en un pane
  con un Monaco de modelo propio, y Refrescar salta la caché de ese objeto.
- [bd/ui-rejilla-visor-valor.md](bd/ui-rejilla-visor-valor.md) — el visor de valor es un Monaco de
  solo lectura en un modal por portal que nace cuando su host ya mide, y el visor y la copia
  enseñan el valor tal como se guardó.
- [bd/ui-rejilla-vista.md](bd/ui-rejilla-vista.md) — la rejilla solo pinta, selecciona y copia; los
  datos, el servidor y lo pendiente son de su dueño.
- [bd/ui-resultados-pildora-de-filas.md](bd/ui-resultados-pildora-de-filas.md) — el recuento de
  filas es una píldora que cuenta bajo demanda y reúne «Traer todas» y la exportación.
- [bd/uri-mongodb-al-pegar.md](bd/uri-mongodb-al-pegar.md) — «Pegar URI» de MongoDB rechaza lo que
  el driver rechaza y guarda campos, no la URI.
- [bd/uri-postgres-al-pegar.md](bd/uri-postgres-al-pegar.md) — «Pegar URI» de PostgreSQL traduce
  `sslmode` a los dos interruptores de cifrado y descarta el resto de opciones diciéndolo.
- [bd/uri-redis-al-pegar.md](bd/uri-redis-al-pegar.md) — «Pegar URI» de Redis lee las credenciales
  como ioredis y descarta las opciones.

### busqueda

- [busqueda/barrido-en-el-main.md](busqueda/barrido-en-el-main.md) — el barrido corre en un worker
  del main, primero nombres y texto y después comprimidos por su pool de constantes, sin
  descompilar, y cancelar es terminar el worker.
- [busqueda/busqueda-en-archivos.md](busqueda/busqueda-en-archivos.md) — la búsqueda es siempre
  del proyecto activo (elegir otra carpeta lo activa) y cada barrido se cancela en cuanto deja de
  hacer falta.
- [busqueda/vista-previa-monaco.md](busqueda/vista-previa-monaco.md) — la vista previa tiene su
  propio Monaco con modelo propio, siempre montado y tapado por una capa, sin pasar por el
  registro de buffers.

### calidad

- [calidad/claves-persistidas.md](calidad/claves-persistidas.md) — las claves que se guardan en disco
  se calculan desde sus tipos y una guardia para el commit si una cambia, desaparece o llega por spread
  con otro nombre.
- [calidad/idioma-del-codigo.md](calidad/idioma-del-codigo.md) — el código se escribe en español, lo que
  se queda en inglés está en una lista cerrada y una guardia para el commit que añade inglés propio.
- [calidad/presupuesto-del-cambio-de-perfil.md](calidad/presupuesto-del-cambio-de-perfil.md) —
  cambiar de perfil tiene un presupuesto de repintados medido que no depende de los proyectos
  abiertos, y un diagnóstico apagado que se enciende con F12.
- [calidad/react-hooks-dos-reglas.md](calidad/react-hooks-dos-reglas.md) — de
  `eslint-plugin-react-hooks` se activan `rules-of-hooks` y `exhaustive-deps`, no su preset.

### comprimidos

- [comprimidos/contenedores-como-carpetas.md](comprimidos/contenedores-como-carpetas.md) — un .jar
  se navega como una carpeta: se lee por rangos con zlib nativo, sus carpetas se sintetizan y su
  índice se cachea por mtime y tamaño.
- [comprimidos/diff-de-contenedores.md](comprimidos/diff-de-contenedores.md) — el diff de un
  contenedor se resta en el main por CRC32, y al renderer solo cruzan el índice restado y el texto
  de una entrada.

### configuracion

- [configuracion/archivos-tessera-del-sistema.md](configuracion/archivos-tessera-del-sistema.md) — los
  `.tessera` se asocian a Tessera al instalar, sin casilla, y su doble clic abre el importar con el
  archivo elegido, con la app cerrada o abierta.
- [configuracion/exportar-importar.md](configuracion/exportar-importar.md) — la configuración viaja
  en un archivo cifrado con una frase (o, si se pide y con su aviso, sin ella) y al importarla se
  fusiona por id; los secretos no cruzan al renderer.
- [configuracion/historial-en-la-copia.md](configuracion/historial-en-la-copia.md) — el historial de
  conversaciones viaja en la copia, opcional, cifrado por trozos, sin credenciales y sin pisar lo que hay.
- [configuracion/modal-con-riel-y-buscador.md](configuracion/modal-con-riel-y-buscador.md) —
  Configuración es un modal con un riel de categorías sin ninguna vacía, y su buscador atraviesa
  todas.
- [configuracion/tessera-academy.md](configuracion/tessera-academy.md) — la ayuda son artículos por
  concepto en la categoría «Tessera Academy» de Configuración, y los diálogos complejos llevan un ⓘ
  que abre la sección que los explica.

### despliegue

- [despliegue/firma-mac-developer-id.md](despliegue/firma-mac-developer-id.md) — la aplicación publicada
  de macOS lleva Developer ID, runtime endurecido y tique de notarización grapado. Sustituye a la
  [firma con certificado propio](despliegue/firma-mac-certificado-propio.md).
- [despliegue/releases-de-github.md](despliegue/releases-de-github.md) — el feed es `generic`
  contra las Releases de GitHub, Actions publica al empujar la etiqueta y la release es borrador
  hasta tener las tres plataformas, y el mínimo de macOS viaja en Darwin.
- [despliegue/sandbox-de-chromium-en-linux.md](despliegue/sandbox-de-chromium-en-linux.md) — en
  Linux un lanzador quita el sandbox de Chromium solo donde no puede arrancar.

### editor

- [editor/archivo-borrado-se-tacha.md](editor/archivo-borrado-se-tacha.md) — un archivo borrado no
  es un error: la pestaña se queda, se tacha y guardar lo recrea.
- [editor/columna-del-agente-oculta.md](editor/columna-del-agente-oculta.md) — se guarda el
  motivo de ocultar la columna del agente (`'manual'` o `'diff'`), no un booleano, y restaurar se
  deduce del `kind` de la pestaña.
- [editor/diagramas-mermaid.md](editor/diagramas-mermaid.md) — los diagramas mermaid se dibujan con sus
  etiquetas HTML y el SVG se sanea antes de insertarlo.
- [editor/diff-editable.md](editor/diff-editable.md) — el lado derecho del diff edita el buffer
  compartido del registro y Monaco no se recrea por cada cambio.
- [editor/diff-por-tipo-y-por-ancho.md](editor/diff-por-tipo-y-por-ancho.md) — un diff se enruta por
  tipo de archivo y su modo (lado a lado o unificado) lo decide el ancho.
- [editor/panes-en-keep-alive.md](editor/panes-en-keep-alive.md) — cada pestaña es un pane en
  keep-alive que pide prestado su buffer al registro y nunca crea ni dispone un modelo compartido.
- [editor/recarga-en-vivo.md](editor/recarga-en-vivo.md) — la recarga en vivo solo relee el
  target activo y nunca un buffer sucio, pero sí le comprueba el borrado.
- [editor/registro-de-modelos.md](editor/registro-de-modelos.md) — un registro con refcount es el
  único dueño de cada buffer y solo muta su contenido, nunca reemplaza el modelo.
- [editor/scroll-sincronizado-vista-dividida.md](editor/scroll-sincronizado-vista-dividida.md) — en
  la vista dividida de un Markdown, mover un lado lleva al otro a la misma fracción de su
  recorrido, sin rebote.
- [editor/visores-de-archivos.md](editor/visores-de-archivos.md) — los visores piden solo si son
  del proyecto activo y leen los bytes solo por IPC.
- [editor/vista-previa-html-aislada.md](editor/vista-previa-html-aislada.md) — la vista previa de
  un `.html` va en un iframe con `sandbox` vacío, nunca en el DOM del renderer.

### explorador

- [explorador/arbol-de-archivos.md](explorador/arbol-de-archivos.md) — el árbol es un solo
  componente con el estado en hooks compuestos en el orden de sus efectos y las operaciones en
  funciones planas.
- [explorador/mover-en-lote-y-arrastre-nativo.md](explorador/mover-en-lote-y-arrastre-nativo.md) —
  mover en lote es todo o nada, y arrastrar varios archivos fuera de la app usa el arrastre nativo.
- [explorador/portapapeles-de-archivos.md](explorador/portapapeles-de-archivos.md) — el
  portapapeles del explorador arbitra entre la copia interna y la del sistema con una marca de
  texto, sin sondear.
- [explorador/portapapeles-del-sistema.md](explorador/portapapeles-del-sistema.md) — los ficheros
  del portapapeles del sistema se leen en el main por los formatos registrados del Shell, con
  PowerShell de reserva.
- [explorador/seleccion-multiple-del-arbol.md](explorador/seleccion-multiple-del-arbol.md) — la
  selección guarda claves de fila y las rutas movibles se derivan de la lista aplanada al usarlas.

### git

- [git/cambios-arbol-de-archivos.md](git/cambios-arbol-de-archivos.md) — solo los archivos de un
  commit usan árbol, compactado después de construirlo; el de ramas no se compacta ni comparte
  constructor.
- [git/cambios-blobs-y-diff.md](git/cambios-blobs-y-diff.md) — la caché de blobs solo retiene lo
  inmutable (con el ámbito en las claves mutables) y el diff solo es editable si su lado es el disco.
- [git/cambios-caches-de-estado.md](git/cambios-caches-de-estado.md) — el estado de los repos se
  acumula por generación y se pide en perezoso; las cachés del historial, sin filtrar y con dos topes.
- [git/cambios-fila-de-archivo.md](git/cambios-fila-de-archivo.md) — una sola fila de archivo con
  dos modos, sin letra de estado y con la casilla como `span` con `aria-checked`.
- [git/cambios-historial-de-archivo.md](git/cambios-historial-de-archivo.md) — el historial de un
  archivo pide sin repo para que el main deduzca el dueño y distingue «preparando» de «no aparece».
- [git/cambios-lista-y-marcas.md](git/cambios-lista-y-marcas.md) — Cambios es una lista plana de
  cuatro secciones con marcas por sección, podadas al refrescar, y un menú con objetivo fijo.
- [git/estilos-inyectados.md](git/estilos-inyectados.md) — el CSS de git es una sola hoja
  acotada por clase raíz, inyectada una vez y armada con trozos por sección en un orden fijo que
  es la cascada.
- [git/log-apertura-y-teclado.md](git/log-apertura-y-teclado.md) — seleccionar es ver: el diff se
  abre por un gesto con antirrebote de 180 ms, y Ctrl+C copia el hash solo con el modificador
  principal.
- [git/log-columnas-y-filas.md](git/log-columnas-y-filas.md) — el Log va en tres columnas, la fila
  tiene alto fijo y la columna de autor se mide con canvas.
- [git/log-filtros-y-grafo.md](git/log-filtros-y-grafo.md) — la rama se filtra en el backend y el
  resto en el cliente, reescribiendo los padres para que el grafo cierre.
- [git/log-identidad-y-anclaje.md](git/log-identidad-y-anclaje.md) — toda petición del Log lleva
  repo, y solo se pinta lo del repo que se muestra.
- [git/main-abanico-fondo-y-generacion.md](git/main-abanico-fondo-y-generacion.md) — el relleno
  de fondo del abanico de estado tiene su propio tope (4, medido) y lo encolado de una generación
  superada no llega a lanzarse.
- [git/main-cola-y-techos.md](git/main-cola-y-techos.md) — una sola cola de 16 procesos git, con
  techo de tiempo y `--no-optional-locks` solo en las lecturas.
- [git/main-escrituras-y-descartes.md](git/main-escrituras-y-descartes.md) — pathspecs nunca
  vacíos, `-z`, un candado por repo y descartar con UNA confirmación fuera del candado y
  reclasificando.
- [git/main-lecturas-y-cache.md](git/main-lecturas-y-cache.md) — los blobs salen de un
  `cat-file --batch` por repo con dos topes, y la rama actual se cachea por el sha de HEAD.

### java

- [java/descompilacion-con-motores-externos.md](java/descompilacion-con-motores-externos.md) — una
  clase se descompila extrayéndola con sus internas a un temporal y lanzando el motor como
  subproceso corto, sin que el jar del usuario entre en el classpath de la JVM.
- [java/deteccion-de-jvm-y-eleccion-de-motor.md](java/deteccion-de-jvm-y-eleccion-de-motor.md) — se
  enumeran todas las JVM del equipo, de forma perezosa, y el motor lo decide la versión de bytecode
  de cada clase.

### layout

- [layout/barra-superior-en-tres-franjas.md](layout/barra-superior-en-tres-franjas.md) — la parte
  superior son tres franjas (título, perfiles, proyectos) y los botones de ventana solo tienen su
  hueco reservado.
- [layout/estructura-de-la-ventana.md](layout/estructura-de-la-ventana.md) — marco fijo con la
  franja inferior dentro de la columna principal; lo que tiene sesión se oculta, no se desmonta.
- [layout/franja-desacoplada.md](layout/franja-desacoplada.md) — una ventana por perfil y anfitriones
  móviles que conservan las sesiones al desacoplar y acoplar.
- [layout/franja-inferior-excluyente.md](layout/franja-inferior-excluyente.md) — la franja inferior
  es una sola: terminal o Git·Log, nunca los dos, con el alto compartido y recordada por perfil.
- [layout/marco-y-lienzo.md](layout/marco-y-lienzo.md) — el contorno es un gris único y el
  área de trabajo un lienzo hundido; ningún ancestro de una capa fija crea contexto de
  apilamiento ni contención.
- [layout/oculto-manda-sobre-maximizado.md](layout/oculto-manda-sobre-maximizado.md) — maximizado
  y oculto de la columna del agente son de cada perfil; con los dos a la vez manda el oculto.
- [layout/pantalla-completa-de-la-franja.md](layout/pantalla-completa-de-la-franja.md) — la franja
  inferior se maximiza con un solo estado coherente, solo con CSS y sin desmontar; la banda de
  proyectos se aparta, el riel lleva las acciones del modo (ocultar, restaurar y pasar al otro panel),
  abrir una pestaña sale del modo, y el
  atajo solo vale con el foco en la franja.

### mosaico

- [mosaico/disposicion-de-la-rejilla.md](mosaico/disposicion-de-la-rejilla.md) — la rejilla se
  elige puntuando en celdas de terminal (manda la peor tesela), con suelo, banda del 5 % e
  histéresis.
- [mosaico/teselas-y-orden.md](mosaico/teselas-y-orden.md) — las teselas son claves en orden
  canónico, una por proyecto y estables mientras está abierto.

### pruebas

- [pruebas/arnes-e2e-sobre-la-app-empaquetada.md](pruebas/arnes-e2e-sobre-la-app-empaquetada.md)
  — las pruebas de interfaz arrancan el paquete que se publica, con `userData`, cuentas de
  agente y registros aislados en un temporal, una sola app a la vez y sin reintentos.
- [pruebas/que-va-en-e2e-y-que-en-test-mts.md](pruebas/que-va-en-e2e-y-que-en-test-mts.md) — a
  `e2e/` va lo que solo falla en la frontera con el sistema o dentro del renderer de verdad; el
  menú se prueba con teclas nativas, Monaco por su fiber y las bases con servidores reales.

### renderer

- [renderer/abrir-con-tessera.md](renderer/abrir-con-tessera.md) — «Abrir con Tessera» se recoge
  de la cola del main solo con los ajustes cargados y un perfil, y avisa si el perfil no llega.
- [renderer/actualizaciones-de-la-app.md](renderer/actualizaciones-de-la-app.md) — la
  actualización de la app se cuenta igual en las dos plataformas, sin leer la plataforma, y un
  aviso solo se retira donde se lee.
- [renderer/atajos-por-plataforma.md](renderer/atajos-por-plataforma.md) — un modificador
  principal por plataforma, y los gestos cuya tecla también cambia son predicados con la
  plataforma como parámetro.
- [renderer/banda-de-perfiles.md](renderer/banda-de-perfiles.md) — la banda de perfiles es una
  fila hermana de la barra de título, fuera de la región de arrastre, y pinta el color cenizo.
- [renderer/barras-de-desplazamiento.md](renderer/barras-de-desplazamiento.md) — una sola pastilla
  de barra en toda la app (nativas y Monaco), oculta fuera de su zona; sin propiedades estándar
  que en Chromium anulen el `::-webkit-scrollbar`.
- [renderer/barras-de-herramientas.md](renderer/barras-de-herramientas.md) — las barras llevan la
  identidad a la izquierda y acciones de icono a la derecha, y lo destructivo se distingue por su
  nombre, no por el color.
- [renderer/barriles-sin-ciclos.md](renderer/barriles-sin-ciclos.md) — lo que solo compone
  App.tsx sale del `index.ts` a un `app.ts` por feature, y lo que dos features se necesitan va por
  prop: entre barriles no queda ningún ciclo y `test:ciclos` no deja que vuelva.
- [renderer/boton-dividido-y-capa-flotante.md](renderer/boton-dividido-y-capa-flotante.md) — el
  botón dividido tiene dos paradas de Tab, y los menús y popovers que no cuelgan de quien los abre
  van a una capa flotante dentro de `.shell`.
- [renderer/carga-diferida.md](renderer/carga-diferida.md) — el aviso de carga es de cada panel:
  sale a los 250 ms, avisa de que tarda a los 5 s y, visible, se queda al menos 300 ms.
- [renderer/color-de-perfil-cenizo.md](renderer/color-de-perfil-cenizo.md) — el color de un
  perfil se guarda tal cual y se rebaja a una banda cenizo solo al pintar.
- [renderer/color-del-perfil-como-acento.md](renderer/color-del-perfil-como-acento.md) — el
  color del perfil es el acento de la aplicación y lo que codifica un estado se ancla al azul
  congelado.
- [renderer/densidad-de-interfaz.md](renderer/densidad-de-interfaz.md) — las alturas de la
  densidad se calculan en un solo módulo, con una base y superficies que la heredan.
- [renderer/dialogos-foco-y-teclado.md](renderer/dialogos-foco-y-teclado.md) — los diálogos
  comparten un hook de foco y teclado, que llama la carcasa `Modal`, antes que ningún efecto, y el foco
  vuelve por la cadena de ancestros.
- [renderer/modales.md](renderer/modales.md) — todo diálogo usa la carcasa `Modal`: la ✕ siempre arriba a la derecha,
  pie solo si hay algo que confirmar, avisos en el cuerpo y su propia capa encima de todo.
- [renderer/escalera-de-tamanos.md](renderer/escalera-de-tamanos.md) — los tamaños de letra del
  chrome son cuatro peldaños relativos a `--ui-font`, nunca píxeles fijos.
- [renderer/estado-de-app.md](renderer/estado-de-app.md) — el estado de la ventana vive en
  stores por dominio (el que cruzan los efectos, en la misma vía, para no partir commits) y todos
  los efectos de App se siguen ejecutando desde App, en orden fijo.
- [renderer/estados-vacios.md](renderer/estados-vacios.md) — los estados vacíos son un componente,
  distinguen «aún no sé» de «no hay» y nunca escriben en los archivos del usuario.
- [renderer/hueco-de-botones-de-ventana.md](renderer/hueco-de-botones-de-ventana.md) — el hueco
  de los botones de la ventana lo mide Chromium con `env()`; el renderer solo marca el lado y si
  hay semáforo.
- [renderer/integracion-con-el-sistema.md](renderer/integracion-con-el-sistema.md) — la
  integración con el sistema viene apagada y cada cambio va por su propio canal, esperando la
  respuesta.
- [renderer/lista-virtual.md](renderer/lista-virtual.md) — la lista virtual mide su viewport en un
  efecto de layout y avisa del rango visible desde un efecto, comparando la identidad de `items`.
- [renderer/menu-contextual.md](renderer/menu-contextual.md) — el menú contextual agrupa con
  separadores, lleva a un submenú lo que lo saturaría y reserva dos columnas independientes, check e icono.
- [renderer/monaco.md](renderer/monaco.md) — Monaco se configura en un solo sitio, con
  validadores apagados, tema solo hex, sin estados de Monarch que queden abiertos y `layout` con
  medidas explícitas en el diff.
- [renderer/temas-de-codigo.md](renderer/temas-de-codigo.md) — el código se pinta con un tema
  elegible (una paleta por papel), independiente del marco de la aplicación, que se aplica a la vez
  a todos los editores.
- [renderer/objetivo-de-git-derivado.md](renderer/objetivo-de-git-derivado.md) — todo pinta el
  perfil y el proyecto que se ven (`objetivoVisto`), y solo lo que pide contra la raíz anclada sin
  decir su proyecto espera al backend confirmado.
- [renderer/persistencia-de-pestanas.md](renderer/persistencia-de-pestanas.md) — el guardado del
  workspace vive en un temporizador con dueño propio que solo se cancela al desmontar.
- [renderer/red-del-contenedor.md](renderer/red-del-contenedor.md) — la red del contenedor se
  decide en un diálogo con diagnóstico redactado por el main y se confirma antes de persistir.
- [renderer/reflow-monaco-oculto.md](renderer/reflow-monaco-oculto.md) — al volver de oculto,
  Monaco se recoloca reintentando unos frames hasta tener caja y con medidas explícitas.
- [renderer/reordenar-proyectos-arrastrando.md](renderer/reordenar-proyectos-arrastrando.md) —
  los proyectos de un perfil se reordenan arrastrando su pestaña con la regla de los perfiles;
  arrastrar no activa, y el reductor solo acepta exactamente las rutas abiertas.
- [renderer/movimiento.md](renderer/movimiento.md) — lo que se mueve usa unas pocas duraciones y curvas
  comunes y seis patrones (aparecer, desplegar, cruce, confirmación en el control, siempre montado,
  estado suave); las salidas esperan a terminar y «reducir movimiento» se respeta en un solo sitio.
- [renderer/riel-en-dos-grupos.md](renderer/riel-en-dos-grupos.md) — los iconos del riel se reparten
  en dos grupos que decide el usuario, moverlos no cambia qué abren y ninguno puede quedarse vacío.
- [renderer/select-con-lista-propia.md](renderer/select-con-lista-propia.md) — la lista de todo
  select es la «select personalizable» del motor con la piel de los menús de Tessera y su barra de
  desplazamiento, y su Esc cierra solo la lista.
- [renderer/tooltip-propio.md](renderer/tooltip-propio.md) — el `title` lo enseña una caja de la app,
  igual en todas las plataformas, y el del sistema se retira mientras el ratón está encima.
- [renderer/vivos-y-ocultos.md](renderer/vivos-y-ocultos.md) — lo que se deja en un perfil o un
  proyecto (su árbol, su lista SSH) sigue montado y oculto conservando su caja, para volver tal cual.

### sandbox

- [sandbox/contenedor-del-agente.md](sandbox/contenedor-del-agente.md) — el agente corre bajo
  `env -i`, con git preparado por un preludio y un bloque de memoria que no miente.
- [sandbox/contenedor-por-cuenta.md](sandbox/contenedor-por-cuenta.md) — cada cuenta de agente corre
  en su propio contenedor; el del perfil queda para la terminal.
- [sandbox/contenedores-propios.md](sandbox/contenedores-propios.md) — Tessera solo para o borra
  un contenedor con su prefijo y nacido de su imagen.
- [sandbox/el-agente-pide-tessera-ejecuta.md](sandbox/el-agente-pide-tessera-ejecuta.md) — los secretos y el acceso
  al host no entran al contenedor: el agente los pide por las órdenes de Tessera, que comprueban qué puede pedir.
- [sandbox/gestor-concurrencia.md](sandbox/gestor-concurrencia.md) — el gestor del sandbox
  serializa por perfil, coalesce creaciones y builds, y no confunde «no sé» con «no existe».
- [sandbox/hibernacion-manual.md](sandbox/hibernacion-manual.md) — la hibernación del contenedor es
  manual y por perfil; el recuento de sesiones nunca para un contenedor.
- [sandbox/imagen-y-extras.md](sandbox/imagen-y-extras.md) — la imagen se pone al día sola por
  sello y se degrada sin extras antes que dejar el perfil sin agente.
- [sandbox/iniciar-docker-al-necesitarlo.md](sandbox/iniciar-docker-al-necesitarlo.md) — Tessera inicia Docker cuando
  una orden lo necesita y dice si no lo logra.
- [sandbox/limite-de-contenedores.md](sandbox/limite-de-contenedores.md) — el usuario fija cuántos
  contenedores a la vez con un semáforo, y al llegar al límite Tessera para otro según su política.
- [sandbox/limpieza-de-montajes.md](sandbox/limpieza-de-montajes.md) — la raíz gestionada solo se
  borra cuando awk afirma que no queda nada montado debajo.
- [sandbox/montajes-en-caliente.md](sandbox/montajes-en-caliente.md) — proyectos y credenciales
  se montan en caliente con un helper privilegiado efímero.
- [sandbox/proyecto-montado-no-confiable.md](sandbox/proyecto-montado-no-confiable.md) — lo que el contenedor
  puede escribir (enlaces, junctions, configuración de git) no decide qué lee, escribe o ejecuta el main en el host.
- [sandbox/raices-por-plataforma.md](sandbox/raices-por-plataforma.md) — las raíces gestionadas
  viven en la VM en Windows y bajo `userData` en macOS.
- [sandbox/red-del-anfitrion.md](sandbox/red-del-anfitrion.md) — la red del anfitrión se mide con
  una sonda real; el prevuelo informa y no bloquea.
- [sandbox/saturacion-de-docker.md](sandbox/saturacion-de-docker.md) — si la memoria de Docker se
  satura, Tessera para un contenedor según la política del usuario, con aviso previo y constancia.
- [sandbox/ssh-global.md](sandbox/ssh-global.md) — el SSH del usuario se utiliza por permiso de
  perfil y sus claves privadas permanecen en el host.
- [sandbox/supervisor-de-contenedores.md](sandbox/supervisor-de-contenedores.md) — un supervisor
  escucha los eventos de Docker y las sesiones se recuperan solas, con esperas y al volver Docker.
- [sandbox/usuario-de-la-imagen-en-linux.md](sandbox/usuario-de-la-imagen-en-linux.md) — en Linux la
  imagen se hornea con el uid del usuario del equipo y un Docker sin root se rechaza con su
  explicación.

### shared

- [shared/citado-para-shell.md](shared/citado-para-shell.md) — para citar en una shell hay dos
  funciones con nombre, una por regla, las dos con comillas simples; cuál toca lo decide la shell
  que recibe la línea.
- [shared/plataforma-y-nombres-del-sistema.md](shared/plataforma-y-nombres-del-sistema.md) — la
  plataforma se consulta con `esWindows()`/`esMac()`, y en lo que comparte el renderer (como los
  nombres del sistema) entra por parámetro, sin valor por defecto.
- [shared/ruta-virtual-de-contenedor.md](shared/ruta-virtual-de-contenedor.md) — una ruta dentro de
  un contenedor es POSIX relativa con `!/`, y el corte solo vale tras una extensión de contenedor.
- [shared/rutas-del-host-por-forma.md](shared/rutas-del-host-por-forma.md) — las rutas del host se
  clasifican por la forma de su raíz y se comparan sin distinguir mayúsculas, nunca por
  `process.platform`.

### sistema

- [sistema/abrir-con-en-linux.md](sistema/abrir-con-en-linux.md) — en Linux «Abrir con Tessera»
  es un `tessera.desktop` propio en `$XDG_DATA_HOME/applications` con `inode/directory`, marcado
  con una clave propia y reconciliado al arrancar; no cambia la aplicación por defecto.
- [sistema/accion-rapida-del-finder.md](sistema/accion-rapida-del-finder.md) — en macOS «Abrir con
  Tessera» es un `.workflow` en `~/Library/Services` que se reconcilia al arrancar y cuya verdad es
  el disco, no el ajuste.
- [sistema/cola-de-aperturas.md](sistema/cola-de-aperturas.md) — las rutas de «Abrir con Tessera»
  se encolan crudas en el main y se resuelven contra el disco al recogerlas; el relevo en marcha se
  detecta con dos señales.
- [sistema/menu-contextual-de-windows.md](sistema/menu-contextual-de-windows.md) — el menú
  contextual de Windows se escribe en HKCU con `reg.exe`, valor a valor y en cola, desde un estado
  en memoria que se reconcilia al arrancar.

### ssh

- [ssh/askpass-y-secretos.md](ssh/askpass-y-secretos.md) — la contraseña o la frase de una conexión
  se guarda cifrada y la da un programa de contraseñas propio que pregunta al puente con fichas
  efímeras y solo contesta las preguntas exactas de esa conexión; «Probar» guarda la huella.
- [ssh/claves-importadas.md](ssh/claves-importadas.md) — el archivo de clave se importa como una
  copia protegida (por SID en Windows, 0600 en macOS), validada por su contenido y comprobada con
  `ssh-keygen -y`; el renderer solo ve una ficha y el nombre, y ssh la recibe por `-o IdentityFile`.
- [ssh/registro-y-claves.md](ssh/registro-y-claves.md) — las conexiones SSH y sus grupos de un
  nivel viven en un registro propio por perfil, calcado del de BD sin compartir código; el secreto
  es de solo escritura y al arrancar solo se podan entradas, nunca archivos.
- [ssh/motor-linea-y-huellas.md](ssh/motor-linea-y-huellas.md) — OpenSSH del sistema con ruta
  fija y `-F none`; una huella por conexión, estricta siempre: la de un servidor nuevo se trae sin
  credenciales y la confirma una persona antes de autenticarse; la sesión es el propio `ssh` en el
  pty y se cierra sin teclear.
- [ssh/agente-del-contenedor.md](ssh/agente-del-contenedor.md) — las claves privadas se quedan en el
  host y Tessera firma por el contenedor solo con las claves activadas del perfil.
- [ssh/tssh-y-agentes.md](ssh/tssh-y-agentes.md) — los agentes nativos usan las conexiones del
  perfil con `tssh`, de vocabulario cerrado, que pide la línea al puente (ámbito: el perfil) y nunca
  ve un secreto; el interruptor «Disponible para los agentes» es un contrato, no un cerrojo.
- [ssh/explorador-sftp.md](ssh/explorador-sftp.md) — el explorador SFTP habla el protocolo SFTP v3
  sobre `ssh -s sftp` del sistema (la línea, la huella y el secreto de la pestaña), en una pestaña del
  perfil; nunca deja un archivo a medias encima de uno bueno ni pisa sin confirmar.
- [ssh/tuneles-y-bastiones.md](ssh/tuneles-y-bastiones.md) — el bastión es otra conexión del mismo
  perfil, encadenable, y los túneles viven con la terminal de la conexión.

### terminales

- [terminales/ajuste-de-alto-y-anclaje-al-fondo.md](terminales/ajuste-de-alto-y-anclaje-al-fondo.md)
  — el alto del xterm se ajusta a su lienzo y el fit solo reancla al fondo a quien ya estaba ahí.
- [terminales/boton-de-reinicio-una-sola-verdad.md](terminales/boton-de-reinicio-una-sola-verdad.md)
  — lo que ofrece el botón de reinicio lo decide una función pura, con tres guardas.
- [terminales/ciclo-del-xterm-comun.md](terminales/ciclo-del-xterm-comun.md) — la terminal de shell
  y la del agente comparten un solo ciclo de vida del xterm, y desmontar despausa el pty antes de
  cerrar la sesión.
- [terminales/contrapresion-del-pty.md](terminales/contrapresion-del-pty.md) — la salida del pty
  se frena con marcas alta y baja, y una pausa nunca dura más de cinco segundos.
- [terminales/lanzador-de-conexiones.md](terminales/lanzador-de-conexiones.md) — la ▾ del botón
  de nueva terminal abre la lista de conexiones SSH con los grupos plegados (uno solo
  abierto a la vez, sin recordarlo), y el reinicio pasa al grupo de acciones de la derecha.
- [terminales/pestanas-ssh-del-perfil.md](terminales/pestanas-ssh-del-perfil.md) — las pestañas SSH
  son del perfil, se ven sin proyecto, se abren solas solo la primera vez y no se reabren al arrancar.
- [terminales/pty-entrada-de-un-pty-muerto.md](terminales/pty-entrada-de-un-pty-muerto.md) — la
  entrada de un pty de Windows lleva un oyente de error propio para que una escritura tardía no
  tumbe el proceso.
- [terminales/pty-shell-nativo-y-entorno.md](terminales/pty-shell-nativo-y-entorno.md) — el modo
  nativo lanza un shell de login e interactivo en macOS y fusiona el PATH según el sistema.
- [terminales/pty-y-detencion-de-sesion.md](terminales/pty-y-detencion-de-sesion.md) — todo pty se
  crea con la conpty.dll de node-pty, toda muerte de pty va por una sola cola y un reinicio descarta
  la cola del shell muerto.
- [terminales/raton-y-portapapeles-de-la-terminal.md](terminales/raton-y-portapapeles-de-la-terminal.md)
  — el clic derecho es de la aplicación cuando pide el ratón, y el portapapeles va por el IPC de
  Tessera.
- [terminales/resaltado-de-la-salida.md](terminales/resaltado-de-la-salida.md) — la terminal de
  shell resalta logs y salidas con colores ANSI en el flujo: error y aviso la línea entera, info y
  ok solo su etiqueta, y nunca lo que ya trae color ni la pantalla alternativa.
- [terminales/riel-de-conexiones.md](terminales/riel-de-conexiones.md) — la lista de conexiones SSH es un riel fijo
  solo a pantalla completa, que se ve siempre que cabe y se pliega solo si la terminal quedaría por debajo de 420 px.
- [terminales/terminales-keep-alive-y-reinicio-limpio.md](terminales/terminales-keep-alive-y-reinicio-limpio.md)
  — las terminales viven por ranura, siguen vivas al ocultarse y se reinician con la pantalla
  limpia.

### util

- [util/path-del-main-desde-el-shell-de-login.md](util/path-del-main-desde-el-shell-de-login.md) —
  en macOS el proceso main toma su PATH del shell de login e interactivo una vez al arrancar, con
  un respaldo fijo si el shell falla.

### workspace

- [workspace/borrar-perfil-con-orden.md](workspace/borrar-perfil-con-orden.md) — lo de un perfil
  solo se borra con su orden explícita, con sus carpetas a la papelera del sistema; guardar la lista
  nunca borra, y al arrancar solo se terminan los borrados que quedaron a medias.
- [workspace/estado-persistido-crash-safe.md](workspace/estado-persistido-crash-safe.md) — los JSON
  de estado se escriben crash-safe desde una copia en memoria con debounce, y una versión más nueva
  se archiva antes de degradarla.
- [workspace/sesion-de-cada-proyecto.md](workspace/sesion-de-cada-proyecto.md) — cada proyecto
  recuerda sus pestañas del editor (con modo y cursor), sus carpetas desplegadas y sus terminales;
  vuelven la primera vez que se ve, saneadas y en un slice propio del archivo.
- [workspace/peticiones-de-archivos-con-su-proyecto.md](workspace/peticiones-de-archivos-con-su-proyecto.md)
  — cada petición de archivos, de git o del diff de comprimidos lleva la contenedora de su proyecto
  y el main la atiende en el suyo, no en el anclado: un gesto del proyecto anterior nunca cae en la
  misma ruta del nuevo, y nada espera al ancla.

## Plantilla (40 líneas como mucho)

```markdown
# <La decisión, como frase afirmativa>

- **Estado:** vigente | sustituida por <ruta del ADR nuevo>
- **Ámbito:** <archivos o carpetas a los que aplica>

## Contexto

<Qué problema o qué fuerza obliga a decidir. Hechos, no historia.>

## Decisión

<Qué se hace, de forma concreta y verificable.>

## Consecuencias

<Qué se gana, qué se paga y qué NO se debe cambiar sin revisar esta decisión.>

## Descartes

<Solo los que evitan repetir un error: qué se valoró y por qué no sirve.>
```
