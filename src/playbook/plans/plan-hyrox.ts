/**
 * Playbook Musculação + Hyrox. Força, estações da prova e corrida na mesma semana,
 * com simulado de "corrida comprometida" (correr cansado) toda sexta.
 */
import type { Plan } from '../types';
import { BASE_GLOSSARY, BASE_SAFETY, RUN_GLOSSARY, RUN_WARMUP, STRENGTH_WARMUP } from './shared';

export const PLAN_HYROX = {
  id: 'musculacao-hyrox',
  eyebrow: 'Playbook Final Form · Híbrido',
  title: 'Musculação + Hyrox',
  tagline: 'Força de academia. Fôlego de prova.',
  intro:
    'Dois treinos de força com as estações do Hyrox, um de tiros, um simulado de prova e uma corrida longa por semana. Você chega na largada forte e acostumado a correr cansado.',
  howTo: [
    'Escolha a semana em que você está. Comece sempre pela Semana 1.',
    'Toque no dia de hoje: força, corrida ou simulado.',
    'Marque cada série e cada trecho feito. Seu progresso fica salvo neste aparelho.',
  ],
  weeks: [
    {
      number: 1,
      name: 'Base',
      sets: 3,
      reps: '10',
      rest: '90 s',
      effort: 'Força: sobrar 3 repetições. Corrida: ritmo controlado, sem chegar no limite.',
      note: 'Aprenda as estações e encontre seus ritmos. Volume baixo, técnica alta.',
    },
    {
      number: 2,
      name: 'Construção',
      sets: 4,
      reps: '8',
      rest: '90 s',
      effort: 'Força: sobrar 2 repetições. Corrida: tiros firmes e constantes.',
      note: 'Mais volume nas estações e nos tiros. Segure o mesmo ritmo do primeiro ao último.',
    },
    {
      number: 3,
      name: 'Pico',
      sets: 4,
      reps: '6',
      rest: '2 min',
      effort: 'Força: sobrar 1 repetição. Corrida: tiros fortes, ritmo de prova.',
      note: 'A semana mais dura do ciclo. Durma bem e capriche na alimentação.',
    },
    {
      number: 4,
      name: 'Recuperação',
      sets: 2,
      reps: '8',
      rest: '90 s',
      effort: 'Tudo leve: termine cada série e cada trecho com folga.',
      note: 'Semana leve para assimilar o ciclo. Depois, recomece da Semana 1 com mais carga e ritmo.',
    },
  ],
  days: [
    {
      id: 'seg',
      label: 'Segunda',
      kind: 'treino',
      focus: 'Força inferior + estações',
      muscles: ['Quadríceps', 'Glúteos', 'Posterior de coxa', 'Core'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Força',
          exercises: [
            { name: 'Agachamento livre', cue: 'Pés na largura dos ombros, desça até a coxa ficar paralela ao chão.', alternative: 'Agachamento goblet com halter.' },
            { name: 'Levantamento terra romeno', cue: 'Quadril para trás, barra rente às pernas, coluna sempre reta.' },
          ],
        },
        {
          title: 'Estações',
          exercises: [
            {
              name: 'Sled push (empurrar trenó)',
              byWeek: ['4 × 20 m', '5 × 20 m', '6 × 25 m', '3 × 20 m'],
              cue: 'Braços estendidos, tronco inclinado, passos curtos e rápidos.',
              alternative: 'Sem trenó: tiros de 20 m em subida ou empurrando anilha sobre um tapete.',
            },
            {
              name: 'Sandbag lunges (passada com saco)',
              byWeek: ['3 × 20 m', '4 × 20 m', '4 × 30 m', '2 × 20 m'],
              cue: 'Saco apoiado nos ombros, joelho de trás encosta de leve no chão.',
              alternative: 'Passada com halteres ou anilha no peito.',
            },
            {
              name: 'Wall balls',
              byWeek: ['3 × 15', '4 × 20', '5 × 20', '2 × 15'],
              cue: 'Agache, suba explodindo e lance a bola no alvo. Pegue já descendo para o próximo agachamento.',
              alternative: 'Agachamento com arremesso de medicine ball para cima.',
            },
          ],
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
              byWeek: ['6 × 400 m', '8 × 400 m', '5 × 1 km', '4 × 400 m'],
              cue: 'Ritmo forte e constante. Entre os tiros, 90 s de trote leve. O último tiro tem que sair igual ao primeiro.',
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
      focus: 'Força superior + remo e ski',
      muscles: ['Costas', 'Peitoral', 'Ombros', 'Pegada'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Força',
          exercises: [
            { name: 'Puxada frontal', cue: 'Puxe até o peito sem jogar o corpo para trás.' },
            { name: 'Supino com halteres', cue: 'Escápulas encaixadas, desça até a linha do peito.' },
            { name: 'Remada curvada com barra', cue: 'Tronco a 45°, puxe a barra até o umbigo.' },
            { name: 'Desenvolvimento com halteres', cue: 'Empurre para cima sem arquear a lombar.' },
          ],
        },
        {
          title: 'Estações',
          exercises: [
            {
              name: 'Remo (ergômetro)',
              byWeek: ['4 × 250 m', '5 × 250 m', '4 × 500 m', '3 × 250 m'],
              cue: 'Pernas, tronco e braços, nessa ordem. Volte na ordem inversa. 1 min de descanso entre os blocos.',
            },
            {
              name: 'SkiErg',
              byWeek: ['4 × 250 m', '5 × 250 m', '4 × 500 m', '3 × 250 m'],
              cue: 'Puxe com o corpo todo, dobrando quadril e joelhos a cada puxada.',
              alternative: 'Sem SkiErg: puxada alta na polia com corda, em pé, 1 min contínuo.',
            },
            {
              name: 'Farmers carry (caminhada com peso)',
              byWeek: ['3 × 50 m', '4 × 50 m', '4 × 100 m', '2 × 50 m'],
              cue: 'Halteres ou kettlebells pesados, ombros para trás, passos firmes.',
            },
          ],
        },
      ],
    },
    {
      id: 'qui',
      label: 'Quinta',
      kind: 'recuperacao',
      focus: 'Recuperação ativa',
      tasks: ['Bike ou caminhada leve de 30 minutos', 'Mobilidade de quadril, tornozelo e ombros: 2 × 10 cada', 'Rolo de liberação em panturrilha e coxa: 1 min cada'],
    },
    {
      id: 'sex',
      label: 'Sexta',
      kind: 'treino',
      focus: 'Simulado de prova',
      muscles: ['Condicionamento', 'Corpo inteiro'],
      warmup: RUN_WARMUP,
      blocks: [
        {
          title: 'Corrida + estação',
          exercises: [
            {
              name: 'Corrida + burpee broad jump',
              byWeek: ['500 m + 10 burpees', '800 m + 15 burpees', '1 km + 20 m de burpee broad jump', '500 m + 10 burpees'],
              cue: 'Faça os blocos em sequência, sem pausa entre eles. A ideia é correr já cansado, como na prova.',
            },
            { name: 'Corrida + remo', byWeek: ['500 m + 250 m', '800 m + 400 m', '1 km + 500 m', '500 m + 250 m'], cue: 'Saia do remo e volte a correr no mesmo ritmo.' },
            { name: 'Corrida + sandbag lunges', byWeek: ['500 m + 20 m', '800 m + 30 m', '1 km + 50 m', '500 m + 20 m'], cue: 'Pernas vão queimar. Passos curtos na corrida até soltar.' },
            { name: 'Corrida + wall balls', byWeek: ['500 m + 20', '800 m + 30', '1 km + 50', '500 m + 20'], cue: 'Quebre as wall balls em blocos de 10 se precisar, mas não pare por muito tempo.' },
          ],
        },
      ],
    },
    {
      id: 'sab',
      label: 'Sábado',
      kind: 'treino',
      focus: 'Corrida longa leve',
      muscles: ['Resistência aeróbica'],
      warmup: ['5 min de caminhada rápida', 'Educativos leves: 2 × 20 m de skipping'],
      blocks: [
        {
          title: 'Corrida',
          exercises: [
            { name: 'Corrida contínua', byWeek: ['30 min', '40 min', '50 min', '30 min'], cue: 'Ritmo de conversa do início ao fim. Se não consegue falar, diminua.' },
          ],
        },
      ],
    },
    {
      id: 'dom',
      label: 'Domingo',
      kind: 'descanso',
      focus: 'Descanso',
      tasks: ['Descanso completo', 'Hidratação e boa alimentação para a semana que vem'],
    },
  ],
  glossary: [
    ...BASE_GLOSSARY,
    ...RUN_GLOSSARY,
    { term: 'Corrida comprometida', meaning: 'Correr logo depois de uma estação, com as pernas cansadas. É exatamente o que acontece no Hyrox.' },
  ],
  safety: BASE_SAFETY,
} as const satisfies Plan;
