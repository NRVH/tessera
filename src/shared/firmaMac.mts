// =============================================================================
// Identidad de distribución que deben aceptar el empaquetado y el relevo de macOS.
// El requisito comprueba la cadena de Apple, el tipo de certificado y el equipo.
// Decisiones: docs/decisiones/despliegue/firma-mac-developer-id.md
// =============================================================================

export const EQUIPO_RELEVO_MAC = '95V26YJ4L9'

/** Requisito explícito de codesign para el bundle principal de Tessera. */
export const REQUISITO_FIRMA_MAC =
  '=identifier "com.noe.tessera" and anchor apple generic' +
  ' and certificate 1[field.1.2.840.113635.100.6.2.6] exists' +
  ' and certificate leaf[field.1.2.840.113635.100.6.1.13] exists' +
  ` and certificate leaf[subject.OU] = "${EQUIPO_RELEVO_MAC}"`
