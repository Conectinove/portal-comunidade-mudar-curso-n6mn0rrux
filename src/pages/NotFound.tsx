import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-background p-6 text-center">
      <div>
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-violet-100 text-violet-600 dark:bg-violet-900/40">
          <Compass className="h-8 w-8" />
        </span>
        <p className="overline mt-6">CAMINHO NÃO ENCONTRADO</p>
        <h1 className="mt-2 text-7xl font-black text-violet-600">404</h1>
        <h2 className="mt-2 text-2xl font-black">Esta página mudou de curso.</h2>
        <p className="mt-2 text-muted-foreground">
          Volte para a comunidade e continue sua jornada.
        </p>
        <Link
          to="/comunidade"
          className="gradient-button mt-6 inline-flex items-center gap-2 px-5 py-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Ir para o Dashboard
        </Link>
      </div>
    </main>
  )
}
