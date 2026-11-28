import { Link } from 'react-router-dom'

export function EnlaceVolver({ a, texto }: { a: string; texto: string }) {
  return (
    <Link to={a} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-linea bg-superficie px-4 font-semibold text-marca-oscuro hover:bg-marca-suave">
      <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M16 10H4m5-5-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {texto}
    </Link>
  )
}
