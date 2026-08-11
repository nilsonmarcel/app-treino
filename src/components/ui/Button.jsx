/**
 * Botão reutilizável do design system do app.
 * variant "primaria" = ação principal (vermelho, destaque)
 * variant "secundaria" = ação secundária (contorno)
 */
export function Button({ children, variant = 'primaria', className = '', ...props }) {
  const base =
    'w-full rounded-lg py-3.5 px-4 font-semibold text-base transition-colors ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-acento focus-visible:ring-offset-2 focus-visible:ring-offset-fundo ' +
    'disabled:opacity-50 disabled:cursor-not-allowed'

  const variants = {
    primaria: 'bg-acento text-white hover:bg-acento-hover active:scale-[0.99]',
    secundaria:
      'bg-transparent border border-borda text-texto hover:border-texto-secundario',
  }

  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}
