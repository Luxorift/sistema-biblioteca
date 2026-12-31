export interface Inventario {
  id: number
  iniciadoEn: string
  /** Null mientras se sigue escaneando. */
  cerradoEn: string | null
  lecturas: LecturaInventario[]
}

/** Dónde se vio una copia la última vez que se escaneó en este inventario. */
export interface LecturaInventario {
  ejemplarId: number
  ubicacionId: number
}
