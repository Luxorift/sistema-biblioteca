import type { ReactNode } from 'react'

export function ListaDatos({ datos }: { datos: [nombre: string, valor: ReactNode][] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {datos.map(([nombre, valor]) => (
        <div key={nombre}>
          <dt className="text-tinta-suave text-base">{nombre}</dt>
          <dd className="font-bold">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
