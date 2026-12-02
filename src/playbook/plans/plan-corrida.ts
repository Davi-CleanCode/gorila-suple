/**
 * Playbook Musculação + Corrida. Correr melhor sem perder massa muscular:
 * 3 treinos de força, tiros, rodagem leve e longão por semana.
 */
import type { Plan } from '../types';
import { BASE_GLOSSARY, BASE_SAFETY, RUN_GLOSSARY, RUN_WARMUP, STRENGTH_WARMUP } from './shared';

export const PLAN_CORRIDA = {
  id: 'musculacao-corrida',
  eyebrow: 'Playbook Final Form · Endurance',
  title: 'Musculação + Corrida',
  tagline: 'Correr mais longe sem perder o shape.',
  intro:
    'Força para proteger as articulações e manter a massa muscular, mais tiros, rodagem e longão para evoluir o pace. Tudo encaixado na mesma semana.',
  howTo: [
    'Escolha a semana em que você está. Comece sempre pela Semana 1.',
    'Toque no dia de hoje: força ou corrida.',
    'Marque cada série e cada corrida feita. Seu progresso fica salvo neste aparelho.',
  ],
  weeks: [
    {
      number: 1,
      name: 'Base',
      sets: 3,
      reps: '10',
      rest: '90 s',
      effort: 'Força: sobrar 3 repetições. Corrida: confortável, sem chegar no limite.',
      note: 'Construa o hábito e encontre seus ritmos. A maior parte das corridas é leve.',
    },
    {
      number: 2,
      name: 'Construção',
      sets: 3,
      reps: '8',
      rest: '90 s',
      effort: 'Força: sobrar 2 repetições. Corrida: tiros firmes e constantes.',
      note: 'Mais tiros e um longão maior. A carga na musculação sobe um pouco.',
    },
    {
      number: 3,
      name: 'Pico',
      sets: 4,
      reps: '6',
      rest: '2 min',
      effort: 'Força: sobrar 1 repetição. Corrida: tiros fortes, mas sem quebrar.',
      note: 'Semana mais exigente do ciclo. Sono e alimentação fazem diferença aqui.',
    },
    {
      number: 4,
      name: 'Recuperação',
      sets: 2,
      reps: '8',
      rest: '90 s',
      effort: 'Tudo leve: termine cada série e cada corrida com folga.',
      note: 'Semana leve para o corpo assimilar. Depois, recomece da Semana 1 um pouco mais forte.',
    },
  ],
  days: [
    {
      id: 'seg',
      label: 'Segunda',
      kind: 'treino',
      focus: 'Força inferior',
      muscles: ['Quadríceps', 'Glúteos', 'Posterior de coxa', 'Panturrilha', 'Core'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Pernas',
          exercises: [
            { name: 'Afundo búlgaro com halteres', cue: 'Pé de trás no banco, desça reto. Fortalece cada perna separadamente, como na corrida.' },
            { name: 'Levantamento terra romeno', cue: 'Quadril para trás, coluna reta. Posterior forte protege o joelho.' },
            { name: 'Leg press 45°', cue: 'Pés no meio da plataforma, desça até onde a lombar fica encostada.' },
            { name: 'Panturrilha em pé unilateral', fixed: '3 × 15 cada perna', cue: 'Uma perna de cada vez, pausa em cima. Panturrilha forte é menos lesão.' },
          ],
        },
        {
          title: 'Core',
          exercises: [{ name: 'Prancha lateral', fixed: '3 × 30 s cada lado', cue: 'Quadril alto, corpo em linha reta da cabeça aos pés.' }],
        },
      ],
    },
    {
      id: 'ter',
      label: 'Terça',
      kind: 'treino',
      focus: 'Corrida: tiros',
      muscles: ['Condicionamento', 'Pernas'],
      warmup: RUN_WARMUP,
      blocks: [
        {
          title: 'Corrida',
          exercises: [
            {
              name: 'Tiros',
              byWeek: ['6 × 400 m', '8 × 400 m', '6 × 800 m', '4 × 400 m'],
              cue: 'Ritmo forte e constante, 90 s de trote entre os tiros. O último tem que sair igual ao primeiro.',
            },
            { name: 'Desaquecimento', fixed: '10 min', cue: 'Trote bem leve e caminhada até a respiração normalizar.' },
          ],
        },
      ],
    },
    {
      id: 'qua',
      label: 'Quarta',
      kind: 'treino',
      focus: 'Força superior + core',
      muscles: ['Costas', 'Peitoral', 'Ombros', 'Core'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Superiores',
          exercises: [
            { name: 'Puxada frontal', cue: 'Puxe até o peito sem jogar o corpo para trás.' },
            { name: 'Supino com halteres', cue: 'Escápulas encaixadas, desça até a linha do peito.' },
            { name: 'Remada unilateral com halter', cue: 'Apoie mão e joelho no banco, puxe o halter em direção ao quadril.' },
            { name: 'Desenvolvimento com halteres', cue: 'Empurre para cima sem arquear a lombar.' },
          ],
        },
        {
          title: 'Core',
          exercises: [
            { name: 'Dead bug', fixed: '3 × 10 cada lado', cue: 'Lombar colada no chão, estenda braço e perna opostos devagar.' },
            { name: 'Elevação pélvica unilateral', fixed: '3 × 12 cada lado', cue: 'Uma perna no chão, outra no ar. Suba o quadril e aperte o glúteo.' },
          ],
        },
      ],
    },
    {
      id: 'qui',
      label: 'Quinta',
      kind: 'treino',
      focus: 'Corrida: rodagem leve',
      muscles: ['Resistência aeróbica'],
      warmup: ['5 min de caminhada rápida', 'Mobilidade de tornozelo e quadril: 10 de cada lado'],
      blocks: [
        {
          title: 'Corrida',
          exercises: [
            { name: 'Rodagem', byWeek: ['25 min', '30 min', '35 min', '25 min'], cue: 'Ritmo de conversa do início ao fim. É leve de propósito.' },
            { name: 'Educativos no final', fixed: '4 × 20 m', cue: 'Skipping e anfersen, focando em passadas curtas e rápidas.' },
          ],
        },
      ],
    },
    {
      id: 'sex',
      label: 'Sexta',
      kind: 'treino',
      focus: 'Força corpo inteiro',
      muscles: ['Pernas', 'Costas', 'Peitoral', 'Core'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Corpo inteiro',
          exercises: [
            { name: 'Agachamento goblet', cue: 'Halter colado ao peito, tronco alto, desça controlando.' },
            { name: 'Stiff com halteres', cue: 'Quadril para trás, halteres rentes às pernas, coluna reta.' },
            { name: 'Flexão de braço', cue: 'Corpo em linha reta, peito quase encosta no chão.', alternative: 'Flexão com os joelhos apoiados.' },
            { name: 'Subida no banco (step-up)', cue: 'Suba empurrando com a perna de cima, sem impulso da de baixo.' },
            { name: 'Panturrilha sentado', fixed: '3 × 15', cue: 'Amplitude completa, pausa embaixo e em cima.' },
          ],
        },
      ],
    },
    {
      id: 'sab',
      label: 'Sábado',
      kind: 'treino',
      focus: 'Longão',
      muscles: ['Resistência aeróbica'],
      warmup: ['5 min de caminhada rápida', 'Educativos leves: 2 × 20 m de skipping'],
      blocks: [
        {
          title: 'Corrida',
          exercises: [
            { name: 'Longão', byWeek: ['5 km', '6 km', '8 km', '5 km'], cue: 'Ritmo de conversa. Leve água se passar de 45 minutos.' },
          ],
        },
      ],
    },
    {
      id: 'dom',
      label: 'Domingo',
      kind: 'descanso',
      focus: 'Descanso',
      tasks: ['Descanso completo', 'Alongamento leve de 10 minutos, se quiser'],
    },
  ],
  glossary: [...BASE_GLOSSARY, ...RUN_GLOSSARY],
  safety: BASE_SAFETY,
} as const satisfies Plan;
