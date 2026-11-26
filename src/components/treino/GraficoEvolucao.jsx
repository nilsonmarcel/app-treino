import { useState } from 'react'
import { escalarPontos } from '../../utils/evolucao'
import { formatarData } from '../../utils/formatarData'

const LARGURA = 320
const ALTURA = 160
const MARGEM = 30

/**
 * Gráfico de linha (SVG puro, sem biblioteca) da carga máxima usada em cada
 * sessão do exercício. Tocar num ponto mostra a data e a carga daquele dia.
 */
export function GraficoEvolucao({ sessoes }) {
  const { pontos, min, max } = escalarPontos(sessoes, LARGURA, ALTURA, MARGEM)
  const [selecionado, setSelecionado] = useState(pontos.length - 1)

  const ponto = pontos[selecionado] ?? pontos[pontos.length - 1]
  const linhasGrade = [max, (min + max) / 2, min]
  const yDoPeso = (peso) => MARGEM + (ALTURA - MARGEM * 2) * (1 - (peso - min) / (max - min))
  const caminho = pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')

  return (
    <div className="bg-superficie border border-borda rounded-xl p-4">
      <p className="text-sm mb-2">
        <span className="text-texto-secundario">{formatarData(ponto.sessao.data)} · </span>
        <span className="font-display font-semibold">{ponto.sessao.pesoMaximo}kg</span>
        <span className="text-texto-secundario"> carga máx</span>
      </p>

      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} width="100%" role="img"
           aria-label="Evolução da carga máxima por treino">
        {linhasGrade.map((peso) => (
          <g key={peso}>
            <line x1={MARGEM} x2={LARGURA - MARGEM} y1={yDoPeso(peso)} y2={yDoPeso(peso)}
                  stroke="var(--color-borda)" strokeDasharray="3 4" />
            <text x={MARGEM - 4} y={yDoPeso(peso) + 3} fontSize="9" textAnchor="end"
                  fill="var(--color-texto-secundario)">
              {Number(peso.toFixed(1))}
            </text>
          </g>
        ))}

        {pontos.length > 1 && (
          <path d={caminho} fill="none" stroke="var(--color-acento)" strokeWidth="2"
                strokeLinejoin="round" strokeLinecap="round" />
        )}

        {pontos.map((p, i) => (
          <g key={p.sessao.treinoId ?? i} onClick={() => setSelecionado(i)} className="cursor-pointer">
            {/* Área de toque maior que o ponto visível, para o dedo acertar. */}
            <circle cx={p.x} cy={p.y} r="12" fill="transparent" />
            <circle cx={p.x} cy={p.y} r={i === selecionado ? 5 : 3.5}
                    fill={i === selecionado ? 'var(--color-texto)' : 'var(--color-acento)'} />
          </g>
        ))}

        <text x={pontos[0].x} y={ALTURA - 4} fontSize="9" textAnchor={pontos.length > 1 ? 'start' : 'middle'}
              fill="var(--color-texto-secundario)">
          {formatarData(pontos[0].sessao.data)}
        </text>
        {pontos.length > 1 && (
          <text x={pontos[pontos.length - 1].x} y={ALTURA - 4} fontSize="9" textAnchor="end"
                fill="var(--color-texto-secundario)">
            {formatarData(pontos[pontos.length - 1].sessao.data)}
          </text>
        )}
      </svg>

      {pontos.length === 1 && (
        <p className="text-texto-secundario text-xs text-center mt-2">
          Faça mais treinos para ver a evolução
        </p>
      )}
    </div>
  )
}
