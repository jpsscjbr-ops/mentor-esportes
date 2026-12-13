export const BASE_EXERCICIOS =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/1932bd844ae839ec2d9bcdc95be43f49636ee0d4/'

export const MUSCULOS = {
  abdominals: 'Abdômen', abductors: 'Abdutores', adductors: 'Adutores', biceps: 'Bíceps',
  calves: 'Panturrilhas', chest: 'Peito', forearms: 'Antebraços', glutes: 'Glúteos',
  hamstrings: 'Posteriores da coxa', lats: 'Dorsais', 'lower back': 'Lombar',
  'middle back': 'Meio das costas', neck: 'Pescoço', quadriceps: 'Quadríceps',
  shoulders: 'Ombros', traps: 'Trapézio', triceps: 'Tríceps',
}
export const CATEGORIAS = {
  strength: 'Força', stretching: 'Alongamento', plyometrics: 'Pliometria',
  powerlifting: 'Powerlifting', 'olympic weightlifting': 'Levantamento olímpico',
  strongman: 'Strongman', cardio: 'Cardio',
}
export const NIVEIS = { beginner: 'Iniciante', intermediate: 'Intermediário', expert: 'Avançado' }

// Tipos de equipamento reconhecidos pelo catálogo
export const TIPOS = {
  '': 'Não filtra o catálogo', barbell: 'Barra', 'e-z curl bar': 'Barra W', dumbbell: 'Halteres',
  kettlebells: 'Kettlebell', cable: 'Polia', machine: 'Máquina', bands: 'Elástico',
  'medicine ball': 'Medicine ball', 'exercise ball': 'Bola suíça', 'foam roll': 'Rolo',
  other: 'Outros (cordas, trenó, argolas…)',
}

// Por grupo muscular: [nome, tipo no catálogo]. Mudar um nome desmarca o item já salvo.
const g = (tipo, ...nomes) => nomes.map((n) => [n, tipo])
export const GRUPOS = {
  'Pesos livres e acessórios': [
    ['Barra e anilhas', 'barbell'], ['Barra W', 'e-z curl bar'], ['Halteres', 'dumbbell'],
    ['Kettlebells', 'kettlebells'], ...g('', 'Banco', 'Banco inclinável', 'Barra hexagonal (trap bar)', 'Caneleiras', 'Colete de peso'),
    ['Elásticos', 'bands'], ['Medicine ball', 'medicine ball'], ['Bola suíça', 'exercise ball'],
  ],
  Peito: [
    ...g('machine', 'Supino máquina', 'Supino inclinado máquina', 'Supino declinado máquina', 'Peck deck (voador)'),
    ...g('cable', 'Polia / crossover'), ...g('', 'Banco de supino reto', 'Banco de supino inclinado', 'Banco de supino declinado'),
  ],
  Costas: [
    ...g('cable', 'Puxada alta (pulley)', 'Remada baixa'),
    ...g('machine', 'Remada máquina (articulada)', 'Remada cavalinho (T-bar)', 'Pulldown articulado', 'Pullover máquina', 'Graviton (barra fixa assistida)'),
    ...g('', 'Barra fixa', 'Banco romano (extensão lombar)'), ...g('machine', 'Extensora lombar máquina'),
  ],
  Ombros: g('machine', 'Desenvolvimento máquina', 'Elevação lateral máquina', 'Crucifixo inverso máquina', 'Encolhimento máquina'),
  'Bíceps e antebraços': [...g('machine', 'Rosca Scott máquina', 'Rosca bíceps máquina'), ...g('', 'Banco Scott', 'Rolo de punho', 'Hand grip')],
  Tríceps: [...g('machine', 'Tríceps máquina', 'Mergulho máquina'), ...g('cable', 'Polia de tríceps (corda ou barra)'), ...g('', 'Paralelas')],
  'Quadríceps': g('machine', 'Leg press', 'Leg press horizontal', 'Cadeira extensora', 'Hack machine', 'Agachamento pendular', 'Agachamento no cinto (belt squat)', 'Smith')
    .concat(g('', 'Rack / gaiola de agachamento', 'Caixa (step ou box)')),
  'Posteriores e glúteos': [
    ...g('machine', 'Mesa flexora', 'Cadeira flexora', 'Flexora em pé', 'Elevação pélvica máquina', 'Glúteo máquina (coice)'),
    ...g('', 'GHD (glute ham)'),
  ],
  'Adutores, abdutores e panturrilhas': g('machine', 'Cadeira adutora', 'Cadeira abdutora', 'Panturrilha em pé', 'Panturrilha sentado (banco sóleo)'),
  'Abdômen e core': [
    ...g('machine', 'Abdominal máquina', 'Rotação de tronco máquina'),
    ...g('', 'Banco abdominal', 'Cadeira romana (elevação de pernas)', 'Roda abdominal'),
  ],
  'Cardio': g('', 'Esteira', 'Bicicleta ergométrica', 'Spinning', 'Air bike', 'Elíptico', 'Escada (simulador)', 'Remo ergômetro', 'Ski ergômetro', 'Corda de pular'),
  'Funcional e mobilidade': [
    ...g('', 'Fita de suspensão (TRX)'), ...g('other', 'Corda naval', 'Argolas', 'Trenó', 'Pneu', 'Corda de subir'),
    ['Rolo de liberação', 'foam roll'], ...g('', 'Colchonete', 'Bosu', 'Cones e escada de agilidade'),
  ],
  'Ao ar livre e outros': g('', 'Rua / calçada', 'Bicicleta', 'Piscina', 'Pista de corrida', 'Parque / trilha', 'Quadra'),
}
export const SUGESTOES = Object.values(GRUPOS).flat()

export const LOCAIS_PADRAO = [
  { id: 'academia', nome: 'Academia', itens: [], ocultos: [] },
  { id: 'casa', nome: 'Casa', itens: [], ocultos: [] },
  { id: 'ar-livre', nome: 'Ao ar livre', itens: [], ocultos: [] },
]

// Exercícios possíveis num local: sem equipamento, peso do corpo ou tipo disponível,
// menos os que o usuário marcou como impossíveis ali.
// Exercícios "sem equipamento" que na prática exigem uma estrutura (barra, banco, paralelas…).
const EXIGE = [
  [/inverted row|pull-?up|chin-?up|hanging|muscle.up/i, /barra fixa|graviton|argola|trx|suspens|corda de subir/i],
  [/glute ham raise/i, /banco romano|cadeira romana|glute/i],
  [/bench dips|dips - triceps/i, /paralela|banco|cadeira/i],
  [/bench jump|flat bench|step-up|decline (crunch|oblique|reverse)/i, /banco|degrau|caixa/i],
]

export function disponivel(exercicio, local) {
  if (local.ocultos.includes(exercicio.id)) return false
  const eq = exercicio.equipment
  if (eq && eq !== 'body only') return local.itens.some((i) => i.tipo === eq)
  const regra = EXIGE.find(([nome]) => nome.test(exercicio.name))
  return !regra || local.itens.some((i) => regra[1].test(i.nome || i.name || ''))
}
