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

// [nome, tipo no catálogo]
export const SUGESTOES = [
  ['Barra e anilhas', 'barbell'], ['Barra W', 'e-z curl bar'], ['Halteres', 'dumbbell'],
  ['Kettlebells', 'kettlebells'], ['Polia / crossover', 'cable'], ['Máquinas guiadas', 'machine'],
  ['Leg press', 'machine'], ['Smith', 'machine'], ['Banco', ''], ['Barra fixa', ''],
  ['Paralelas', ''], ['Elásticos', 'bands'], ['Medicine ball', 'medicine ball'],
  ['Bola suíça', 'exercise ball'], ['Rolo de liberação', 'foam roll'], ['Fita de suspensão (TRX)', ''],
  ['Corda de pular', ''], ['Esteira', ''], ['Bicicleta ergométrica', ''], ['Elíptico', ''],
  ['Remo ergômetro', ''], ['Bicicleta', ''], ['Piscina', ''], ['Pista de corrida', ''],
]

export const LOCAIS_PADRAO = [
  { id: 'academia', nome: 'Academia', itens: [], ocultos: [] },
  { id: 'casa', nome: 'Casa', itens: [], ocultos: [] },
  { id: 'ar-livre', nome: 'Ao ar livre', itens: [], ocultos: [] },
]

// Exercícios possíveis num local: sem equipamento, peso do corpo ou tipo disponível,
// menos os que o usuário marcou como impossíveis ali.
export function disponivel(exercicio, local) {
  if (local.ocultos.includes(exercicio.id)) return false
  const eq = exercicio.equipment
  return !eq || eq === 'body only' || local.itens.some((i) => i.tipo === eq)
}
