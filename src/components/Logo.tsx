/** Logo de Brújula: una rosa de los vientos. Alude al taller «Mi brújula vocacional» de 8.º EGB. */
export function LogoMarca({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="var(--color-marca)" />
      <circle cx="20" cy="20" r="12.5" fill="none" stroke="white" strokeOpacity=".35" strokeWidth="1.5" />
      <path d="M20 6.5 23.2 20 20 33.5 16.8 20Z" fill="white" />
      <path d="M20 6.5 23.2 20H16.8Z" fill="#ffd36b" />
      <path d="M6.5 20 20 16.8 33.5 20 20 23.2Z" fill="white" fillOpacity=".55" />
      <circle cx="20" cy="20" r="2.2" fill="var(--color-marca)" />
    </svg>
  )
}

export function Logo({ claro = false, className = '' }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMarca />
      <span className="leading-none">
        <span className={`block text-lg font-extrabold tracking-tight ${claro ? 'text-white' : 'text-tinta'}`}>Brújula</span>
        <span className={`block text-[0.68rem] font-semibold uppercase tracking-[0.14em] ${claro ? 'text-white/70' : 'text-tinta-3'}`}>Orientación vocacional</span>
      </span>
    </span>
  )
}
