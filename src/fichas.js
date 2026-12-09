// Regras tiradas dos artigos do Projeto. O usuário ainda precisa revisar.
const FYFE = 'Fyfe et al., Sports Med 2022 (revisão narrativa)'
const DOMA = 'Doma et al., Sports Med 2019 (revisão)'
export const FICHAS = [
  { id: 'F1', texto: 'Força: cargas altas (≥85% de 1RM), descanso acima de 2 min, menos de 15 séries por músculo por semana. Iniciantes não precisam começar com cargas tão altas.', fonte: `${FYFE}, p. 466` },
  { id: 'F2', texto: 'Hipertrofia: cargas de 30% a mais de 70% de 1RM com esforço alto (não precisa chegar à falha), ao menos 2 vezes por semana por músculo, descanso de 30 s ou mais; mais volume ajuda, sobretudo em treinados.', fonte: `${FYFE}, p. 466` },
  { id: 'F3', texto: 'Pouco tempo: 1 a 2 séries por exercício, priorizando exercícios multiarticulares, já melhora força.', fonte: `${FYFE}, p. 469 e 473-474` },
  { id: 'F4', texto: 'Força e aeróbico: separar em turnos ou dias. Se na mesma sessão e a prioridade for força, fazer a força antes.', fonte: `${FYFE}, p. 475` },
  { id: 'F5', texto: 'Prioridade em endurance e treinos no mesmo dia: aeróbico antes da musculação, com pelo menos meio dia entre eles.', fonte: `${DOMA}, conclusões` },
  { id: 'F6', texto: 'Após musculação de pernas, deixar ao menos 1 dia antes de corrida intensa; mais de 1 dia se o volume foi muito alto, com superséries ou até a falha. A corrida pede mais recuperação que bicicleta, remo ou natação.', fonte: `${DOMA}, conclusões` },
]
