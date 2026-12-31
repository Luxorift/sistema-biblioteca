/** La biblioteca de Excel pesa bastante: se descarga solo cuando hace falta. */
export async function cargarExcel() {
  try {
    return (await import('exceljs')).default
  } catch {
    throw new Error(
      'No se pudo abrir la herramienta de Excel. Vuelve a cargar la página e intenta de nuevo.',
    )
  }
}
