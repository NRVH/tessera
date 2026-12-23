// =============================================================================
// Las secciones fijas del diálogo de conexión, las que no dependen del descriptor del
// motor: cabecera, nombre y motor, «Pegar URI…», usuario y contraseña, la casilla de los
// agentes, el entorno, las notas, el resultado de «Probar» y los botones del pie.
// Cada una devuelve el mismo elemento (o fragmento) que pintaba el diálogo.
// Decisiones: docs/decisiones/bd/ui-conexion-dialogo.md
// =============================================================================

import { Cruce } from '../../comun/Presente'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ALIAS_MAX, type DbMotor, type ResultadoProbarConexion } from '../../../../shared/db-ipc'
import { cambiarMotor, type BorradorConexion } from './borradorConexion'
import {
  ayudaEntorno,
  ayudaSoloLectura,
  descriptorDe,
  entornoDeRadio,
  etiquetaSoloLectura,
  etiquetasCredenciales,
  MOTORES_CONEXION,
  opcionesEntorno,
  proponeConfiarCertificado,
  valorRadioEntorno,
  type EsquemaUri
} from './camposConexion'
import { pegarRecortado } from '../../util/pasteTrim'
import { IconoMotor } from './iconosBd'
import { IconoOjo } from '../../comun/iconosFormulario'
import { FilaInterruptor } from '../../comun/piezasAjustes'
import { uriCerrada, type EstadoUri } from './useConexionDialogoEstado'
import { txConexionDialogo } from './textosConexionDialogo.ts'

type Editar = (parcial: Partial<BorradorConexion>) => void
type SetBorrador = React.Dispatch<React.SetStateAction<BorradorConexion>>

/** Nombre y motor, en una fila. */
/**
 * Una opción de «Motor» con la marca de su motor delante. React 18 solo admite texto como hijo de
 * un `<option>`, así que el icono entra por un portal en el propio elemento (la lista es la
 * «select personalizable» de Chromium, que sí pinta lo que lleve dentro).
 */
function OpcionMotor({ motor }: { motor: DbMotor }): React.JSX.Element {
  const [el, setEl] = useState<HTMLOptionElement | null>(null)
  return (
    <option ref={setEl} value={motor}>
      {descriptorDe(motor).etiqueta}
      {el &&
        createPortal(
          <span className="dbc-motor-opcion-logo" aria-hidden="true">
            <IconoMotor motor={motor} />
          </span>,
          el
        )}
    </option>
  )
}

export function FilaNombreMotor({
  borrador,
  aliasInvalido,
  enfocarContrasena,
  editar,
  setBorrador
}: {
  borrador: BorradorConexion
  aliasInvalido: true | undefined
  enfocarContrasena: boolean
  editar: Editar
  setBorrador: SetBorrador
}): React.JSX.Element {
  const t = txConexionDialogo()
  return (
    <div className="dbc-fila">
      <label className="dbc-campo dbc-crece">
        <span className="dbc-etiqueta">
          {t.nombre} <span className="dbc-ayuda-inline">{t.nombreAyuda}</span>
        </span>
        <input
          data-campo="alias"
          aria-invalid={aliasInvalido}
          value={borrador.alias}
          autoFocus={!enfocarContrasena}
          maxLength={ALIAS_MAX}
          placeholder={t.phAlias}
          spellCheck={false}
          onChange={(e) => editar({ alias: e.target.value })}
          onPaste={pegarRecortado((v) => editar({ alias: v }))}
        />
      </label>
      <label className="dbc-campo dbc-motor">
        <span className="dbc-etiqueta">{t.motor}</span>
        {/* La marca del motor elegido va DENTRO de la caja del selector, y la de cada motor en
            su opción de la lista (`OpcionMotor`); un conmutador de botones con logo no escala con
            los motores. */}
        <span className="dbc-motor-control">
          <span className="dbc-motor-logo" aria-hidden="true">
            <IconoMotor motor={borrador.motor} />
          </span>
          <select value={borrador.motor} onChange={(e) => setBorrador((b) => cambiarMotor(b, e.target.value as DbMotor))}>
            {MOTORES_CONEXION.map((m) => (
              <OpcionMotor key={m} motor={m} />
            ))}
          </select>
        </span>
      </label>
    </div>
  )
}

interface PropsUri {
  esquema: EsquemaUri
  uri: EstadoUri
  setUri: React.Dispatch<React.SetStateAction<EstadoUri>>
  botonRef: React.RefObject<HTMLButtonElement>
  aplicarUri: (texto: string) => void
}

/** El campo abierto: al pegar se rellena solo, «Rellenar» (o Intro) sirve para lo tecleado y Esc cierra el campo, no el diálogo. */
function uriAbierta({ esquema, uri, setUri, aplicarUri }: PropsUri): React.JSX.Element {
  const t = txConexionDialogo()
  return (
    <>
      <div className="dbc-fila">
        <label className="dbc-campo dbc-crece">
          <span className="dbc-etiqueta">{t.uriEtiqueta}</span>
          <span className="dbc-archivo dbc-uri">
            <input
              autoFocus
              aria-invalid={uri.error !== null || undefined}
              value={uri.texto}
              placeholder={esquema.ejemplo}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => setUri((u) => ({ ...u, texto: e.target.value, error: null }))}
              onPaste={(e) => {
                const pegado = e.clipboardData.getData('text').trim()
                if (pegado === '') return
                e.preventDefault()
                aplicarUri(pegado)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  aplicarUri(uri.texto)
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  e.stopPropagation()
                  setUri(uriCerrada())
                }
              }}
            />
            <button type="button" className="btn" disabled={uri.texto.trim() === ''} onClick={() => aplicarUri(uri.texto)}>
              {t.rellenar}
            </button>
            <button type="button" className="btn" onClick={() => setUri(uriCerrada())}>
              {t.cancelar}
            </button>
          </span>
        </label>
      </div>
      {uri.error !== null ? (
        <p className="dbc-error" role="alert">
          {uri.error}
        </p>
      ) : (
        <p className="dbc-ayuda">{esquema.ayuda}</p>
      )}
    </>
  )
}

function botonUri({ uri, setUri, botonRef }: PropsUri): React.JSX.Element {
  return (
    <>
      <div className="dbc-fila">
        <button
          ref={botonRef}
          type="button"
          className="btn"
          onClick={() => setUri({ abierta: true, texto: '', error: null, aviso: null })}
        >
          {txConexionDialogo().pegarUri}
        </button>
      </div>
      {uri.aviso !== null && <div className="dbc-aviso">{uri.aviso}</div>}
    </>
  )
}

/** «Pegar URI…», con un motor que lo declara (`uri`): un botón que abre el campo donde se pega. */
export function CampoUri(p: PropsUri): React.JSX.Element {
  return p.uri.abierta ? uriAbierta(p) : botonUri(p)
}

/**
 * Usuario y contraseña (de solo escritura, con su ojo), con las etiquetas de la autenticación elegida.
 * "(sin cambios)" solo si el secreto guardado sigue valiendo (`secretoGuardado`).
 */
export function CredencialesConexion({
  borrador,
  usuarioInvalido,
  pista,
  secretoGuardado,
  enfocarContrasena,
  verContrasena,
  setVerContrasena,
  editar
}: {
  borrador: BorradorConexion
  usuarioInvalido: true | undefined
  pista: string | undefined
  secretoGuardado: boolean
  enfocarContrasena: boolean
  verContrasena: boolean
  setVerContrasena: React.Dispatch<React.SetStateAction<boolean>>
  editar: Editar
}): React.JSX.Element {
  const t = txConexionDialogo()
  const etiquetas = etiquetasCredenciales(borrador.motor, borrador.autenticacion)
  return (
    <div className="dbc-fila">
      <label className="dbc-campo dbc-crece">
        <span className="dbc-etiqueta">{etiquetas.usuario}</span>
        <input
          data-campo="user"
          aria-invalid={usuarioInvalido}
          value={borrador.user}
          placeholder={pista}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => editar({ user: e.target.value })}
          onPaste={pegarRecortado((v) => editar({ user: v }))}
        />
      </label>
      <label className="dbc-campo dbc-crece">
        <span className="dbc-etiqueta">{etiquetas.contrasena}</span>
        <span className="dbc-pass">
          <input
            type={verContrasena ? 'text' : 'password'}
            autoFocus={enfocarContrasena}
            value={borrador.password ?? ''}
            placeholder={secretoGuardado ? t.sinCambios : (pista ?? '')}
            autoComplete="new-password"
            onChange={(e) => editar({ password: e.target.value })}
            onPaste={pegarRecortado((v) => editar({ password: v }))}
          />
          <button
            type="button"
            className="dbc-pass-ojo"
            title={verContrasena ? t.ocultarContrasena : t.mostrarContrasena}
            aria-label={verContrasena ? t.ocultarContrasena : t.mostrarContrasena}
            aria-pressed={verContrasena}
            // tabIndex -1: al tabular por el formulario se salta el ojo y se
            // pasa al siguiente CAMPO, que es lo que se espera al rellenar.
            tabIndex={-1}
            onClick={() => setVerContrasena((v) => !v)}
          >
            <IconoOjo tachado={verContrasena} />
          </button>
        </span>
      </label>
    </div>
  )
}

/** «Solo lectura para los agentes» con su ayuda por motor. */
export function CasillaSoloLectura({ borrador, editar }: { borrador: BorradorConexion; editar: Editar }): React.JSX.Element {
  return (
    <>
      <FilaInterruptor
        etiqueta={etiquetaSoloLectura()}
        activo={borrador.readonly}
        onCambio={() => editar({ readonly: !borrador.readonly })}
      />
      <p className="dbc-ayuda">{ayudaSoloLectura(borrador.motor)}</p>
    </>
  )
}

/** El entorno: radios nativos con aspecto de conmutador, y la ayuda de lo que cambia con lo elegido. */
export function SelectorEntorno({
  borrador,
  editar,
  nombreRadio,
  idAyuda
}: {
  borrador: BorradorConexion
  editar: Editar
  nombreRadio: string
  idAyuda: string
}): React.JSX.Element {
  return (
    <>
      <fieldset className="dbc-entorno" aria-describedby={idAyuda}>
        <legend className="dbc-etiqueta">{txConexionDialogo().entorno}</legend>
        <div className="dbc-entorno-opciones">
          {opcionesEntorno().map((o) => {
            const valor = valorRadioEntorno(o.valor)
            return (
              <label key={valor || 'ninguno'} className={`dbc-entorno-opcion dbc-entorno-${o.valor ?? 'ninguno'}`}>
                <input
                  type="radio"
                  name={nombreRadio}
                  value={valor}
                  checked={borrador.entorno === o.valor}
                  onChange={(e) => editar({ entorno: entornoDeRadio(e.target.value) })}
                />
                <span className="dbc-entorno-punto" aria-hidden="true" />
                {o.etiqueta}
              </label>
            )
          })}
        </div>
      </fieldset>
      <p id={idAyuda} className="dbc-ayuda dbc-entorno-ayuda">
        {ayudaEntorno(borrador.entorno)}
      </p>
    </>
  )
}

/** Las notas de la conexión. */
export function CampoNotas({ borrador, editar }: { borrador: BorradorConexion; editar: Editar }): React.JSX.Element {
  return (
    <label className="dbc-campo">
      <span className="dbc-etiqueta">{txConexionDialogo().notas}</span>
      <textarea
        value={borrador.notas}
        rows={3}
        placeholder={txConexionDialogo().phNotas}
        onChange={(e) => editar({ notas: e.target.value })}
      />
    </label>
  )
}

/** El resultado de «Probar»: el mensaje CRUDO del servidor, el banner, los ms y, si aplica, «Confiar en el certificado y probar». */
export function ResultadoPrueba({
  probando,
  resultado,
  borrador,
  guardando,
  onConfiar
}: {
  probando: boolean
  resultado: ResultadoProbarConexion | null
  borrador: BorradorConexion
  guardando: boolean
  onConfiar: () => void
}): React.JSX.Element {
  const t = txConexionDialogo()
  return (
    <div className={`dbc-prueba${probando ? '' : resultado?.ok ? ' ok' : ' falla'}`} role="status" aria-live="polite">
      <Cruce clave={probando || !resultado ? 'probando' : resultado.ok ? 'ok' : 'falla'}>
      {probando || !resultado ? (
        t.probando
      ) : (
        <>
          <div className="dbc-prueba-linea">
            <span aria-hidden="true">{resultado.ok ? '✓' : '✗'}</span>
            <span className="dbc-prueba-mensaje">{resultado.mensaje}</span>
            {resultado.ms !== undefined && <span className="dbc-prueba-ms">{resultado.ms} ms</span>}
          </div>
          {resultado.servidor && <div className="dbc-prueba-servidor">{resultado.servidor}</div>}
          {/* Un certificado que no se pudo verificar: la salida es un clic, no buscar la casilla. */}
          {proponeConfiarCertificado(borrador.motor, resultado, borrador.tls) && (
            <div className="dbc-driver-botones">
              <button type="button" className="btn" disabled={probando || guardando} onClick={onConfiar}>
                {t.confiarYProbar}
              </button>
            </div>
          )}
        </>
      )}
      </Cruce>
    </div>
  )
}
