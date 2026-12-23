// =============================================================================
// Las preguntas sobre la AUTENTICACIÓN de una conexión (`sql`, `ntlm` o `entraPrincipal`), como
// `switch` que cierran con `nunca`: un valor nuevo de `DbAutenticacion` obliga a decidir cada pregunta.
// Hoja (solo `import type` y `nunca`); `src/tdb/sqlserverComun.cjs` lleva su copia CJS, cruzada por
// `test-sqlserver-comun`. Neutral y ES2020.
// Decisiones: docs/decisiones/bd/registro-motores-descriptor.md
// =============================================================================

import type { DbAutenticacion } from '../db-ipc.ts'
import { nunca } from '../nunca.ts'

/** Los valores de `DbAutenticacion`, en el orden en que se ofrecen. */
export const AUTENTICACIONES: readonly DbAutenticacion[] = ['sql', 'ntlm', 'entraPrincipal']

/** ¿Es un valor de `DbAutenticacion`? (lo que llega por IPC o del disco se valida con esto). */
export function esAutenticacion(x: unknown): x is DbAutenticacion {
  return typeof x === 'string' && (AUTENTICACIONES as readonly string[]).indexOf(x) >= 0
}

/** La autenticación efectiva de una conexión: la guardada o, sin ella, 'sql'. */
export function autenticacionDe(x: DbAutenticacion | null | undefined): DbAutenticacion {
  return x === null || x === undefined ? 'sql' : x
}

/** ¿Pide esta autenticación el DOMINIO de la cuenta? */
export function pideDominio(a: DbAutenticacion): boolean {
  switch (a) {
    case 'sql':
      return false
    case 'ntlm':
      return true
    case 'entraPrincipal':
      return false
    default:
      return nunca(a, 'pideDominio')
  }
}

/**
 * De qué clase es el secreto que guarda cada autenticación: la contraseña de una cuenta (del servidor
 * o de dominio) o el secreto de cliente de una aplicación de Entra. Un secreto guardado solo sirve
 * para su clase: mandarlo con la otra lo entrega a quien no debe.
 */
export type ClaseSecreto = 'contrasenaCuenta' | 'secretoCliente'

/** La clase del secreto de una autenticación (ver `ClaseSecreto`). */
export function claseDeSecreto(a: DbAutenticacion): ClaseSecreto {
  switch (a) {
    case 'sql':
    case 'ntlm':
      return 'contrasenaCuenta'
    case 'entraPrincipal':
      return 'secretoCliente'
    default:
      return nunca(a, 'claseDeSecreto')
  }
}

/**
 * ¿Sirve un secreto guardado con la autenticación `antes` para `despues`? Solo si es de la misma clase.
 * Ausente = 'sql'; un valor que no se reconoce (de otra versión) no se sabe para qué es: no sirve.
 */
export function mismaClaseDeSecreto(antes: unknown, despues: unknown): boolean {
  const clase = (x: unknown): ClaseSecreto | null =>
    x === undefined || x === null ? claseDeSecreto('sql') : esAutenticacion(x) ? claseDeSecreto(x) : null
  const a = clase(antes)
  return a !== null && a === clase(despues)
}

/**
 * ¿Exige esta autenticación cifrar y VERIFICAR el certificado del servidor? Sí cuando lo que viaja
 * al servidor es un token de acceso: solo a un servidor cuya identidad está comprobada.
 */
export function exigeCifradoVerificado(a: DbAutenticacion): boolean {
  switch (a) {
    case 'sql':
    case 'ntlm':
      return false
    case 'entraPrincipal':
      return true
    default:
      return nunca(a, 'exigeCifradoVerificado')
  }
}
