# SSH: los agentes usan las conexiones del perfil con `tssh`, que pregunta a Tessera y nunca ve un secreto

- **Estado:** vigente
- **Ámbito:** `src/tssh/`, `src/main/ssh/` (`controlador/puenteTssh.ts`, `catalogoAgentes.ts`, `briefingSsh.ts`,
  `lineaSsh.ts` en modo agente, `adaptadores/registroTssh.ts`, `controlador/buzonTssh.ts`,
  `transferenciaBuzon.ts`) y `src/main/agentes/briefingCompuesto.ts`

## Contexto

Los agentes nativos (los de los proyectos y el de la terminal) tienen que revisar equipos o copiar archivos sin que nadie les
dicte credenciales. Medido en Windows: PowerShell 5.1 se come un `--` sin comillas al llamar a un guion, quita las comillas dobles
de un argumento (impares, lo parte), no analiza un apóstrofo tipográfico y lee un `.ps1` sin BOM en ANSI; MSYS convierte todo `/…`.

## Decisión

- `tssh` (`ls`, `run`, `cp`, `doctor`, `help`), hermano de `tdb` (y de `tctx`, con los mismos atajos de `util/atajosPrograma.ts`): atajos sh, ps1 y cmd en la misma `bin/s<N>`, ya en el PATH de
  las terminales y los agentes nativos. Vocabulario cerrado: ninguna opción llega a ssh. Tras el alias de `run`, la orden empieza
  en la primera palabra que no es una opción de `tssh`, haya `--` o no.
- El puente de `tdb`, con el token de SESIÓN y el PERFIL entero como ámbito: `ssh.listar` (las «Disponible para los agentes» y
  cuántas más, sin nombrarlas), `ssh.preparar`, `ssh.terminar` (revoca la ficha y clasifica un 255) y `ssh.diagnostico`. Una
  excluida contesta lo mismo que una que no existe.
- La línea la decide `lineaSsh` en modo agente: huella estricta (solo equipos que ya aceptó una persona), `BatchMode` si no hay
  secreto legible, sin redirecciones, `LocalCommand` ni terminal; scp con `-S` del ssh de su carpeta. Una contraseña
  ausente o ilegible impide conectar. Una clave con frase ausente o ilegible usa `BatchMode`: SSH puede autenticarse
  con la clave cargada en el agente SSH del equipo y, si no puede, falla sin preguntar. Una clave PEM cifrada no entra
  por el agente: no lleva la pública en claro y, con `IdentitiesOnly`, ssh no puede emparejarla, así que necesita su
  frase guardada. Si hay algún secreto guardado
  y legible, la ficha del programa de contraseñas (120 s y 3 usos por conexión) solo viaja en el entorno del ssh lanzado.
- Cada petición mira solo el perfil de su sesión (`ConexionesSsh.listar(perfil)`).
- Una conexión con bastión salta por él aunque el bastión no esté disponible para los agentes, con su huella confirmada y su
  credencial; nunca abre sus túneles (`tuneles-y-bastiones.md`). Cada salto aplica la misma regla: una clave sin frase
  legible puede usar el agente SSH aunque otro miembro de la cadena necesite el programa de contraseñas.
- Códigos propios, antes de conectar: 2 uso, 3 puente, 4 alias, 5 huella, 6 no se puede usar, 124 tope. Si la orden corre, el suyo.
- Aviso de arranque, en nativo y en Docker: el de bases tal cual (prefijo exacto) y detrás el de SSH; lo que sigue
  (reglas, documentos, búsqueda, delegación) y su orden, en `agentes/contexto-de-los-agentes.md`. Va con los textos
  del usuario sin comillas tipográficas ni dobles (`tssh` busca el alias con cualquier comilla). Codex lo recibe por `-c developer_instructions` (ver `agentes/sesion-linea-de-arranque.md`).
- `logs/ssh.log`: perfil, subcomando, alias, código y duración; nunca la orden remota ni las rutas. Es un registro para
  auditar a mano, sin vista en la interfaz: quien usa las conexiones reintenta lo que falla y una lista de lo hecho solo
  ocupaba sitio. El inicio lo escribe el main y el fin lo informa `tssh`, que corre como el usuario.
- Atajos: el sh pide a MSYS que no convierta nada y `tssh` traduce las rutas locales (`/c/…`, y `/tmp/…` con `cygpath`); el ps1
  lleva BOM y no tiene `param` (así recibe `$input`); el cmd escribe la carpeta del usuario con su variable (`%LOCALAPPDATA%`).
- El aviso de arranque y el `CLAUDE.md` del agente de la terminal salen del mismo catálogo y de las mismas frases (`catalogoAgentes`).
- El ssh lanzado no hereda el programa de contraseñas, la ficha, el puente (`TESSERA_DB_PIPE`) ni el token de la sesión
  (`QUITAR_ENV_TSSH`); `tssh` vuelve a quitar el puente aunque una respuesta no traiga la lista.

- Agentes en Docker: `tssh` del contenedor es un cliente del buzón del puente de `tdb` (`src/tssh/tssh-container.cjs`,
  registrado con `registrarPrograma` desde `controlador/buzonTssh.ts`) y el `tssh` real corre en el host con el token de la
  sesión del contenedor: el contenedor no tiene la VPN ni las claves, y las reglas son las mismas que en nativo. La salida va en
  base64 (un binario llega intacto) y al acabar, no en vivo, así que `run` lleva un tope de 10 min si no se pide otro. En `cp`
  los archivos viajan dentro de la petición y de la respuesta (32 MiB y 10 000 archivos por vez) y pasan por una carpeta
  temporal del host que el contenedor no ve: ninguna ruta del contenedor se usa en el host, al leer lo bajado no se sigue
  ningún enlace y un nombre que el host no admite (o `..`) se rechaza. Si no, un enlace dentro del proyecto haría que el agente
  de un contenedor subiera o pisara archivos del usuario.
- Ese `tssh` del host lleva `TESSERA_TSSH_BUZON=1` (lo pone `ejecutorTssh` encima del entorno, sin `TESSERA_SHIM`).
  Con ella `doctor` no imprime ninguna ruta (una marca en lugar del ejecutable y del cliente SSH), sus avisos y
  veredictos van sin la carpeta personal (ni, en Windows, la temporal) y la salida de errores de ssh va sin las
  carpetas de lo que Tessera le da que cuelgan de esas: el programa, las huellas y la clave de la conexión y de cada
  bastión (leídas de la configuración de los saltos que nombra el `ProxyCommand`), esa configuración, el programa de
  contraseñas y lo demás de su entorno, y la ruta local de `cp`. Si el `tssh` del host no arranca, al contenedor
  llega el código del sistema (`ENOENT`…) y no el mensaje, que lleva la ruta del ejecutable. No se quitan las
  carpetas personales enteras de esa salida porque trae también la de la orden remota, y una ruta que ssh o el
  sistema escriban de otra forma puede pasar.
- Codex: `-c developer_instructions` sustituye la clave, así que unas instrucciones propias en su `config.toml` no se aplican
  mientras Tessera mande un aviso.

## Modelo de amenaza

El agente nativo corre como el usuario: puede leer su `userData`, hablar con el puente y lanzar ssh como lo hace Tessera. El
token del puente y la copia protegida de la clave son higiene, no una frontera: el secreto no está en el contexto del agente,
ni en su entorno, ni en los registros. «Disponible para los agentes» es un contrato que cumple `tssh`, no un cerrojo.

## Descartes

- Pasar opciones a ssh: con `-o HostName=` la contraseña guardada iría a otro destino. Un segundo pipe para SSH: el registro de
  operaciones del puente ya da la sesión y su perfil. Que Tessera lance ssh desde el puente: sus operaciones son síncronas.
