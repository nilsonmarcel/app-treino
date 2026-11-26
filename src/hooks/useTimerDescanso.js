import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ajustarFim,
  calcularRestante,
  lerTimerAtivo,
  salvarTimerAtivo,
} from '../utils/descanso'

/**
 * Timer de descanso do treino em andamento. Começa via `iniciar(segundos)`
 * (chamado ao salvar uma série) e avisa com vibração + bipe ao terminar,
 * enquanto o app estiver aberto na tela.
 */
export function useTimerDescanso(treinoId) {
  const [timer, setTimer] = useState(() => {
    const salvo = lerTimerAtivo()
    return salvo?.treinoId === treinoId && calcularRestante(salvo.fimEm) > 0 ? salvo : null
  })
  const [agora, setAgora] = useState(() => Date.now())
  const audioRef = useRef(null)

  const atualizar = useCallback((novo) => {
    setTimer(novo)
    salvarTimerAtivo(novo)
  }, [])

  // Relógio: só roda enquanto há descanso. Também recalcula ao voltar para
  // o app (o navegador pausa intervalos com a tela bloqueada).
  useEffect(() => {
    if (!timer) return
    const tick = () => setAgora(Date.now())
    tick()
    const intervalo = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [timer])

  const restante = timer ? calcularRestante(timer.fimEm, agora) : 0

  useEffect(() => {
    if (timer && restante === 0) {
      avisarFimDoDescanso(audioRef.current)
      atualizar(null)
    }
  }, [timer, restante, atualizar])

  const iniciar = useCallback(
    (segundos) => {
      // O navegador só libera áudio a partir de um toque do usuário: o
      // contexto é criado aqui (salvar série) para poder bipar depois.
      audioRef.current ??= criarAudio()
      audioRef.current?.resume?.()
      const inicio = Date.now()
      setAgora(inicio)
      atualizar({ treinoId, fimEm: inicio + segundos * 1000, total: segundos })
    },
    [treinoId, atualizar]
  )

  const ajustar = useCallback(
    (deltaSegundos) => {
      if (!timer) return
      const fimEm = ajustarFim(timer.fimEm, deltaSegundos)
      atualizar({ ...timer, fimEm, total: Math.max(timer.total + deltaSegundos, calcularRestante(fimEm), 1) })
    },
    [timer, atualizar]
  )

  const pular = useCallback(() => atualizar(null), [atualizar])

  return { ativo: !!timer && restante > 0, restante, total: timer?.total ?? 0, iniciar, ajustar, pular }
}

function criarAudio() {
  const Contexto = window.AudioContext || window.webkitAudioContext
  return Contexto ? new Contexto() : null
}

function avisarFimDoDescanso(audio) {
  navigator.vibrate?.([300, 150, 300])

  if (!audio) return
  // Três bipes curtos.
  for (let i = 0; i < 3; i++) {
    const inicio = audio.currentTime + i * 0.25
    const oscilador = audio.createOscillator()
    const volume = audio.createGain()
    oscilador.frequency.value = 880
    volume.gain.setValueAtTime(0.25, inicio)
    volume.gain.exponentialRampToValueAtTime(0.001, inicio + 0.18)
    oscilador.connect(volume).connect(audio.destination)
    oscilador.start(inicio)
    oscilador.stop(inicio + 0.2)
  }
}
