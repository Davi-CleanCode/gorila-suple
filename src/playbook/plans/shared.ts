/** Blocos de conteúdo reaproveitados entre os playbooks. */
import type { GlossaryEntry } from '../types';

export const STRENGTH_WARMUP = [
  '5 min de bike, esteira ou remo em ritmo leve, até aquecer o corpo',
  'Mobilidade: 10 rotações de quadril e 10 de ombro para cada lado',
  'No 1º exercício, faça 2 séries leves (metade da carga) antes das séries do dia',
] as const;

export const RUN_WARMUP = [
  '10 min de trote bem leve',
  'Educativos: 2 × 20 m de skipping, anfersen e passada lateral',
  '2 acelerações progressivas de 60 m',
] as const;

export const BASE_GLOSSARY: readonly GlossaryEntry[] = [
  { term: 'Série', meaning: 'Um bloco de repetições seguidas. "4 × 10" quer dizer 4 séries de 10 repetições.' },
  { term: 'Repetição', meaning: 'Uma execução completa do movimento: descer e subir.' },
  { term: 'Descanso', meaning: 'Tempo parado entre uma série e outra. Use o cronômetro do rodapé.' },
  {
    term: 'Esforço',
    meaning:
      'Quanto ainda sobraria no tanque ao fim da série. "Sobrar 2" significa que você conseguiria fazer mais 2 repetições com boa execução.',
  },
  {
    term: 'Carga',
    meaning: 'O peso usado. Quando todas as séries ficarem fáceis no esforço pedido, aumente um pouco no treino seguinte.',
  },
  { term: 'Alternativa', meaning: 'Troca para quando o aparelho estiver ocupado ou alguma articulação reclamar.' },
  {
    term: 'Semana de recuperação',
    meaning: 'Semana mais leve no fim do ciclo. Não é tempo perdido: é quando o corpo consolida o ganho.',
  },
];

export const RUN_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'Ritmo de conversa',
    meaning: 'Rápido o bastante para suar, leve o bastante para falar frases completas. É a base de toda corrida leve.',
  },
  { term: 'Tiro', meaning: 'Trecho em ritmo forte e controlado. Entre um tiro e outro, 90 s de trote leve ou caminhada.' },
  { term: 'Trote', meaning: 'Corrida bem leve, quase caminhando. Serve para aquecer, recuperar e desaquecer.' },
];

export const BASE_SAFETY = [
  'Se você tem alguma condição de saúde, passe por uma avaliação médica antes de começar.',
  'Dor articular aguda, tontura, falta de ar fora do normal ou dor no peito: pare o treino e procure orientação.',
  'Execução vem antes da carga. Sempre.',
] as const;
