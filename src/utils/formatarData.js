/**
 * Formata uma data ISO (vinda do banco) para exibição amigável em português.
 * Ex: "2026-08-11T10:00:00Z" -> "11 de agosto"
 * Se for hoje ou ontem, mostra "Hoje" ou "Ontem" (mais natural para o usuário).
 */
export function formatarData(dataISO) {
  const data = new Date(dataISO)
  const hoje = new Date()
  const ontem = new Date(hoje)
  ontem.setDate(hoje.getDate() - 1)

  if (mesmoDia(data, hoje)) return 'Hoje'
  if (mesmoDia(data, ontem)) return 'Ontem'

  return data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
}

/**
 * Formata data + hora, usado na tela de detalhe do treino.
 */
export function formatarDataHora(dataISO) {
  const data = new Date(dataISO)
  const dataFormatada = formatarData(dataISO)
  const horaFormatada = data.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${dataFormatada} às ${horaFormatada}`
}

function mesmoDia(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}
