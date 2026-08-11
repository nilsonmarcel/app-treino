/**
 * Campo de texto reutilizável do design system do app.
 * Sempre com label visível (acessibilidade) e área de toque grande
 * (importante para uso no ginásio, muitas vezes com pressa).
 */
export function Input({ label, id, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-texto-secundario">
        {label}
      </label>
      <input
        id={id}
        className="w-full rounded-lg bg-superficie border border-borda px-4 py-3.5
                   text-texto placeholder:text-texto-secundario/60
                   focus:outline-none focus:border-acento focus:ring-1 focus:ring-acento
                   text-base"
        {...props}
      />
    </div>
  )
}
