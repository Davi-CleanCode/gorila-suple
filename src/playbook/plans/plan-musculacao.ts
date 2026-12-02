/**
 * Playbook Musculação (hipertrofia). Divisão de 5 dias por grupos musculares,
 * ciclo de 4 semanas: base → volume → intensidade → recuperação.
 */
import type { Plan } from '../types';
import { BASE_GLOSSARY, BASE_SAFETY, STRENGTH_WARMUP } from './shared';

export const PLAN_MUSCULACAO = {
  id: 'musculacao',
  eyebrow: 'Playbook Final Form · Hipertrofia',
  title: 'Musculação',
  tagline: 'Divisão clara. Carga subindo. Shape respondendo.',
  intro:
    'Cinco treinos por semana, um grupo muscular por vez, com progressão de carga planejada. Serve para bulking e para cutting: quem muda é a dieta, o treino segue pesado.',
  howTo: [
    'Escolha a semana em que você está. Comece sempre pela Semana 1.',
    'Toque no dia de hoje para abrir o treino completo.',
    'Marque cada série feita e anote mentalmente a carga: na próxima semana ela sobe.',
  ],
  weeks: [
    {
      number: 1,
      name: 'Base',
      sets: 3,
      reps: '12',
      rest: '60–90 s',
      effort: 'Termine cada série sentindo que faria mais 2 ou 3 repetições.',
      note: 'Encontre a carga certa de cada exercício. Execução impecável antes de tudo.',
    },
    {
      number: 2,
      name: 'Volume',
      sets: 4,
      reps: '10',
      rest: '90 s',
      effort: 'Termine cada série sentindo que faria mais 2 repetições.',
      note: 'Uma série a mais em cada exercício. Mantenha a carga da Semana 1 ou suba um pouco.',
    },
    {
      number: 3,
      name: 'Intensidade',
      sets: 4,
      reps: '8',
      rest: '90–120 s',
      effort: 'Termine cada série sentindo que faria só mais 1 repetição.',
      note: 'Carga mais pesada do ciclo. Descanse bem entre as séries e não negocie a execução.',
    },
    {
      number: 4,
      name: 'Recuperação',
      sets: 2,
      reps: '12',
      rest: '60 s',
      effort: 'Carga leve: termine cada série sobrando 4 ou mais repetições.',
      note: 'Semana leve de propósito. Depois dela, recomece da Semana 1 com cargas maiores.',
    },
  ],
  days: [
    {
      id: 'seg',
      label: 'Segunda',
      kind: 'treino',
      focus: 'Peito e tríceps',
      muscles: ['Peitoral', 'Tríceps', 'Ombro anterior'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Peitoral',
          exercises: [
            { name: 'Supino reto com barra', cue: 'Escápulas encaixadas, pés firmes. Desça a barra até tocar o peito e empurre forte.', alternative: 'Supino reto com halteres.' },
            { name: 'Supino inclinado com halteres', cue: 'Banco a 30°. Desça os halteres até a linha do peito, cotovelos a 45° do corpo.' },
            { name: 'Crucifixo na polia (cross-over)', cue: 'Braços levemente flexionados, feche as mãos à frente do peito e segure 1 segundo.' },
            { name: 'Voador (peck deck)', cue: 'Cotovelos na altura do peito. Volte devagar sentindo o alongamento.' },
          ],
        },
        {
          title: 'Tríceps',
          exercises: [
            { name: 'Tríceps na polia com barra V', cue: 'Cotovelos colados no corpo, estenda até o fim sem balançar o tronco.' },
            { name: 'Tríceps francês com halter', cue: 'Sentado, halter atrás da cabeça. Só o antebraço se move.', alternative: 'Tríceps na polia com corda acima da cabeça.' },
          ],
        },
      ],
    },
    {
      id: 'ter',
      label: 'Terça',
      kind: 'treino',
      focus: 'Costas e bíceps',
      muscles: ['Dorsal', 'Trapézio médio', 'Bíceps', 'Antebraço'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Dorsal',
          exercises: [
            { name: 'Puxada frontal pegada aberta', cue: 'Puxe a barra até a parte de cima do peito, sem jogar o corpo para trás.' },
            { name: 'Remada curvada com barra', cue: 'Tronco inclinado a 45°, coluna reta. Puxe a barra até o umbigo.', alternative: 'Remada no cavalinho (T-bar) com apoio de peito.' },
            { name: 'Remada baixa com triângulo', cue: 'Peito alto, cotovelos rentes ao corpo. Segure 1 segundo com as costas contraídas.' },
            { name: 'Pulldown com corda', cue: 'Braços quase estendidos, leve a corda até as coxas usando as costas.' },
          ],
        },
        {
          title: 'Bíceps',
          exercises: [
            { name: 'Rosca direta com barra', cue: 'Cotovelos parados. Suba sem embalo e desça em 3 segundos.' },
            { name: 'Rosca martelo com halteres', cue: 'Palmas viradas uma para a outra, alternando os braços.' },
          ],
        },
      ],
    },
    {
      id: 'qua',
      label: 'Quarta',
      kind: 'treino',
      focus: 'Pernas: quadríceps',
      muscles: ['Quadríceps', 'Glúteos', 'Panturrilha'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Quadríceps',
          exercises: [
            { name: 'Agachamento livre', cue: 'Barra nas costas, pés na largura dos ombros. Desça até a coxa ficar paralela ao chão.', alternative: 'Agachamento no smith ou hack machine.' },
            { name: 'Leg press 45°', cue: 'Pés no meio da plataforma. Desça até onde a lombar continua encostada.' },
            { name: 'Afundo búlgaro com halteres', cue: 'Pé de trás apoiado no banco. Desça reto, joelho da frente alinhado com o pé.' },
            { name: 'Cadeira extensora', cue: 'Segure 1 segundo lá em cima e desça devagar.' },
          ],
        },
        {
          title: 'Panturrilha',
          exercises: [{ name: 'Panturrilha em pé', fixed: '4 × 15', cue: 'Pausa de 1 segundo em cima e alongue bem embaixo.' }],
        },
      ],
    },
    {
      id: 'qui',
      label: 'Quinta',
      kind: 'treino',
      focus: 'Ombros e abdômen',
      muscles: ['Ombros', 'Trapézio', 'Abdômen'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Ombros',
          exercises: [
            { name: 'Desenvolvimento com halteres sentado', cue: 'Encosto alto. Empurre os halteres para cima sem travar os cotovelos.' },
            { name: 'Elevação lateral com halteres', cue: 'Suba até a altura dos ombros, cotovelos levemente flexionados.' },
            { name: 'Elevação frontal na polia', cue: 'Suba até a linha dos olhos, sem balançar o corpo.' },
            { name: 'Voador invertido', cue: 'Peito apoiado, abra os braços puxando com a parte de trás do ombro.' },
            { name: 'Encolhimento com halteres', cue: 'Suba os ombros em direção às orelhas e segure 1 segundo.' },
          ],
        },
        {
          title: 'Abdômen',
          exercises: [
            { name: 'Abdominal na polia (crunch)', fixed: '4 × 15', cue: 'Ajoelhado, enrole o tronco levando os cotovelos em direção às coxas.' },
            { name: 'Elevação de pernas', fixed: '3 × 15', cue: 'Deitado ou pendurado, suba as pernas sem embalo e desça devagar.' },
          ],
        },
      ],
    },
    {
      id: 'sex',
      label: 'Sexta',
      kind: 'treino',
      focus: 'Pernas: posterior e glúteo',
      muscles: ['Posterior de coxa', 'Glúteos', 'Panturrilha'],
      warmup: STRENGTH_WARMUP,
      blocks: [
        {
          title: 'Posterior e glúteo',
          exercises: [
            { name: 'Stiff com barra', cue: 'Joelhos levemente dobrados, quadril para trás. Barra rente às pernas, coluna sempre reta.' },
            { name: 'Mesa flexora', cue: 'Quadril colado no apoio. Desça em 3 segundos.' },
            { name: 'Elevação pélvica com barra', cue: 'Costas no banco, queixo para baixo. Suba e aperte os glúteos por 1 segundo.' },
            { name: 'Cadeira abdutora', cue: 'Tronco levemente inclinado à frente. Abra as pernas e volte controlando.' },
          ],
        },
        {
          title: 'Panturrilha',
          exercises: [{ name: 'Panturrilha sentado', fixed: '4 × 15', cue: 'Amplitude completa, pausa embaixo e em cima.' }],
        },
      ],
    },
    {
      id: 'sab',
      label: 'Sábado',
      kind: 'recuperacao',
      focus: 'Recuperação ativa',
      tasks: ['Caminhada ou bike leve de 30 a 40 minutos', 'Alongamento de peitoral, quadril e posterior: 2 × 30 s cada', 'Dormir 7 horas ou mais'],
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
    ...BASE_GLOSSARY,
    {
      term: 'Bulking e cutting',
      meaning:
        'O treino é o mesmo nos dois. No bulking, busque subir a carga toda semana. No cutting, segure a carga o máximo possível e não corte séries: quem ajusta é a dieta.',
    },
  ],
  safety: BASE_SAFETY,
} as const satisfies Plan;
