/**
 * Playbook Musculação 40+.
 * Divisão superior/inferior em 4 dias, com recuperação ativa entre eles e ciclo de 4 semanas
 * (adaptação → construção → intensidade → recuperação). Depois da semana 4, recomeça com mais carga.
 */
import type { Plan } from '../types';

const STANDARD_WARMUP = [
  '5 min de bike ou esteira em ritmo leve, até aquecer o corpo',
  'Mobilidade: 10 rotações de quadril e 10 de ombro para cada lado',
  'No 1º exercício, faça 2 séries leves (metade da carga) antes das séries do dia',
] as const;

export const PLAN_40 = {
  id: 'musculacao-40',
  eyebrow: 'Playbook Final Form · 40+',
  title: 'Musculação 40+',
  tagline: 'O tempo não tira o seu melhor. Refina.',
  intro:
    'Quatro treinos por semana, recuperação planejada e progressão no seu ritmo. Tudo pensado para ganhar força e massa muscular cuidando de ombro, joelho e lombar.',
  howTo: [
    'Escolha a semana em que você está. Comece sempre pela Semana 1.',
    'Toque no dia de hoje para abrir o treino completo.',
    'Marque cada série feita. Seu progresso fica salvo neste aparelho.',
  ],
  weeks: [
    {
      number: 1,
      name: 'Adaptação',
      sets: 3,
      reps: '12',
      rest: '60–90 s',
      effort: 'Termine cada série sentindo que faria mais 3 ou 4 repetições.',
      note: 'Semana de aprender os movimentos e achar a carga certa. Sem pressa.',
    },
    {
      number: 2,
      name: 'Construção',
      sets: 3,
      reps: '10',
      rest: '90 s',
      effort: 'Termine cada série sentindo que faria mais 2 ou 3 repetições.',
      note: 'Suba um pouco a carga em relação à Semana 1, mantendo a execução limpa.',
    },
    {
      number: 3,
      name: 'Intensidade',
      sets: 4,
      reps: '8–10',
      rest: '90–120 s',
      effort: 'Termine cada série sentindo que faria só mais 1 ou 2 repetições.',
      note: 'A semana mais pesada do ciclo. Capriche no descanso e no sono.',
    },
    {
      number: 4,
      name: 'Recuperação',
      sets: 2,
      reps: '12',
      rest: '60 s',
      effort: 'Carga leve: termine cada série sobrando 4 ou mais repetições.',
      note: 'Semana leve de propósito: é aqui que o corpo assimila o trabalho. Depois, recomece da Semana 1 com mais carga.',
    },
  ],
  days: [
    {
      id: 'seg',
      label: 'Segunda',
      kind: 'treino',
      focus: 'Inferiores A',
      muscles: ['Quadríceps', 'Glúteos', 'Posterior de coxa', 'Panturrilha', 'Abdômen'],
      warmup: STANDARD_WARMUP,
      blocks: [
        {
          title: 'Pernas',
          exercises: [
            {
              name: 'Leg press 45°',
              cue: 'Pés na largura do quadril, no meio da plataforma. Desça até onde a lombar continua encostada.',
              alternative: 'Se o joelho incomodar, suba os pés na plataforma e reduza a amplitude.',
            },
            {
              name: 'Agachamento goblet com halter',
              cue: 'Halter colado ao peito, tronco alto. Desça controlando em 3 segundos.',
              alternative: 'Agachamento no banco: sente e levante de um banco firme.',
            },
            {
              name: 'Cadeira extensora',
              cue: 'Suba em 1 segundo, segure 1 segundo lá em cima e desça devagar.',
              alternative: 'Se o joelho reclamar, faça só a metade final do movimento.',
            },
            {
              name: 'Cadeira flexora',
              cue: 'Quadril colado no banco. Puxe até o fim e volte sem deixar o peso bater.',
            },
            {
              name: 'Panturrilha sentado',
              cue: 'Pausa de 1 segundo em baixo e em cima. Amplitude completa.',
            },
          ],
        },
        {
          title: 'Abdômen',
          exercises: [
            {
              name: 'Prancha frontal',
              fixed: '3 × 30–40 s',
              cue: 'Cotovelos embaixo dos ombros, abdômen e glúteos contraídos. Respire normalmente.',
              alternative: 'Prancha com os joelhos no chão.',
            },
          ],
        },
      ],
    },
    {
      id: 'ter',
      label: 'Terça',
      kind: 'treino',
      focus: 'Superiores A',
      muscles: ['Peitoral', 'Costas', 'Ombros', 'Tríceps'],
      warmup: STANDARD_WARMUP,
      blocks: [
        {
          title: 'Peito e costas',
          exercises: [
            {
              name: 'Supino reto com halteres',
              cue: 'Escápulas encaixadas no banco. Desça até a linha do peito, cotovelos a 45° do corpo.',
              alternative: 'Supino na máquina, mais estável para o ombro.',
            },
            {
              name: 'Remada baixa com triângulo',
              cue: 'Peito alto, puxe o triângulo até o umbigo levando os cotovelos para trás.',
            },
            {
              name: 'Supino inclinado na máquina',
              cue: 'Banco a 30°. Empurre sem travar os cotovelos no final.',
              alternative: 'Supino inclinado com halteres, pegada neutra (palmas uma para a outra).',
            },
            {
              name: 'Remada unilateral com halter',
              cue: 'Mão e joelho apoiados no banco, coluna reta. Puxe o halter em direção ao quadril.',
            },
          ],
        },
        {
          title: 'Ombros e tríceps',
          exercises: [
            {
              name: 'Elevação lateral com halteres',
              cue: 'Suba até a altura dos ombros, cotovelos levemente flexionados. Carga leve, execução perfeita.',
              alternative: 'Elevação lateral na polia, um braço de cada vez.',
            },
            {
              name: 'Tríceps na polia com corda',
              cue: 'Cotovelos parados ao lado do corpo. Abra a corda no final do movimento.',
            },
          ],
        },
      ],
    },
    {
      id: 'qua',
      label: 'Quarta',
      kind: 'recuperacao',
      focus: 'Recuperação ativa',
      tasks: [
        'Caminhada de 30 a 40 minutos em ritmo de conversa',
        'Mobilidade de quadril: 2 × 10 de cada lado',
        'Alongamento de peitoral e posterior de coxa: 2 × 30 s',
        'Hidratação caprichada e sono de 7 horas ou mais',
      ],
    },
    {
      id: 'qui',
      label: 'Quinta',
      kind: 'treino',
      focus: 'Inferiores B',
      muscles: ['Posterior de coxa', 'Glúteos', 'Quadríceps', 'Panturrilha', 'Abdômen'],
      warmup: STANDARD_WARMUP,
      blocks: [
        {
          title: 'Pernas',
          exercises: [
            {
              name: 'Levantamento terra romeno com halteres',
              cue: 'Joelhos levemente dobrados, leve o quadril para trás. Halteres descem rentes às pernas, coluna sempre reta.',
              alternative: 'Elevação pélvica no chão, se a lombar estiver sensível.',
            },
            {
              name: 'Elevação pélvica no banco',
              cue: 'Costas apoiadas no banco, queixo para baixo. Suba o quadril e aperte os glúteos por 1 segundo.',
            },
            {
              name: 'Mesa flexora',
              cue: 'Quadril colado no apoio. Desça em 3 segundos.',
              alternative: 'Cadeira flexora.',
            },
            {
              name: 'Passada com halteres',
              cue: 'Passo longo, tronco alto. O joelho de trás desce quase até o chão.',
              alternative: 'Subida no banco (step-up), mais gentil com o joelho.',
            },
            {
              name: 'Panturrilha em pé',
              cue: 'Suba na ponta dos pés, pausa de 1 segundo e desça alongando bem.',
            },
          ],
        },
        {
          title: 'Abdômen',
          exercises: [
            {
              name: 'Dead bug',
              fixed: '3 × 10 de cada lado',
              cue: 'Deitado, lombar colada no chão. Estenda braço e perna opostos sem tirar a lombar do chão.',
            },
          ],
        },
      ],
    },
    {
      id: 'sex',
      label: 'Sexta',
      kind: 'treino',
      focus: 'Superiores B',
      muscles: ['Costas', 'Ombros', 'Peitoral', 'Bíceps', 'Tríceps'],
      warmup: STANDARD_WARMUP,
      blocks: [
        {
          title: 'Costas e ombros',
          exercises: [
            {
              name: 'Puxada frontal pegada aberta',
              cue: 'Puxe a barra até a parte de cima do peito, sem jogar o corpo para trás.',
              alternative: 'Puxada com pegada neutra (triângulo), mais confortável para o ombro.',
            },
            {
              name: 'Desenvolvimento com halteres sentado',
              cue: 'Encosto alto, empurre os halteres para cima sem bater um no outro.',
              alternative: 'Desenvolvimento na máquina.',
            },
            {
              name: 'Voador (peck deck)',
              cue: 'Cotovelos na altura do peito. Feche os braços e segure 1 segundo no meio.',
            },
            {
              name: 'Face pull na polia',
              cue: 'Polia na altura do rosto, puxe a corda em direção à testa abrindo os cotovelos. Ótimo para a saúde do ombro.',
            },
          ],
        },
        {
          title: 'Braços',
          exercises: [
            {
              name: 'Rosca direta com halteres',
              cue: 'Cotovelos parados, suba girando o punho para fora. Desça devagar.',
              alternative: 'Rosca martelo, se o punho incomodar.',
            },
            {
              name: 'Tríceps na polia com barra V',
              cue: 'Cotovelos colados no corpo, estenda até o fim sem inclinar o tronco.',
            },
          ],
        },
      ],
    },
    {
      id: 'sab',
      label: 'Sábado',
      kind: 'recuperacao',
      focus: 'Recuperação ativa',
      tasks: [
        'Atividade leve que você goste: caminhada, bike, natação ou trilha (30 a 60 min)',
        'Mobilidade de ombros e coluna: 2 × 10',
        'Nada de treino pesado hoje',
      ],
    },
    {
      id: 'dom',
      label: 'Domingo',
      kind: 'descanso',
      focus: 'Descanso',
      tasks: ['Descanso completo. O músculo cresce enquanto você descansa.', 'Planeje as refeições e o treino da semana'],
    },
  ],
  glossary: [
    { term: 'Série', meaning: 'Um bloco de repetições seguidas. "3 × 12" quer dizer 3 séries de 12 repetições.' },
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
    { term: 'Alternativa', meaning: 'Troca segura para quando a articulação reclamar ou o aparelho estiver ocupado.' },
    {
      term: 'Semana de recuperação',
      meaning: 'Semana mais leve no fim do ciclo. Não é tempo perdido: é quando o corpo consolida o ganho.',
    },
  ],
  safety: [
    'Antes de começar, faça um check-up com o seu médico.',
    'Dor articular aguda, tontura, falta de ar fora do normal ou dor no peito: pare o treino e procure orientação.',
    'Execução vem antes da carga. Sempre.',
  ],
} as const satisfies Plan;
