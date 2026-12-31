const PASOS = [1, 2, 5]
const DIVISIONES = 4

/** Marcas del eje en números redondos: de 0 a un valor igual o mayor que el máximo. */
export function marcasDelEje(maximo: number): number[] {
  let paso = 1
  for (let potencia = 1; paso * DIVISIONES < maximo; potencia *= 10)
    paso =
      PASOS.map((base) => base * potencia).find(
        (posible) => posible * DIVISIONES >= maximo,
      ) ?? potencia * 10
  const divisiones = Math.max(1, Math.ceil(maximo / paso))
  return Array.from({ length: divisiones + 1 }, (_, indice) => indice * paso)
}
