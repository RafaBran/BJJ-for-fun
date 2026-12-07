// Tipos das respostas da API. Espelham as rotas de apps/api.
// Quando houver um pacote compartilhado, estes tipos podem sair daqui.

export type Faixa = 'BRANCA' | 'AZUL' | 'ROXA' | 'MARROM' | 'PRETA';
export type Papel = 'PROFESSOR' | 'ALUNO';
export type StatusVinculo = 'PENDENTE' | 'APROVADO' | 'RECUSADO';

export type Me = {
  id: string;
  nome: string;
  email: string;
  faixa: Faixa;
  grau: number;
  ehAdmin: boolean;
  vinculos: { id: string; papel: Papel; status: StatusVinculo; aceitoEm: string | null; instituicao: { id: string; nome: string } }[];
};

export type Instituicao = { id: string; nome: string };

export type Turma = {
  id: string;
  nome: string;
  horarios: string | null;
  arquivada: boolean;
  instituicaoId: string;
};

export type Aviso = {
  id: string;
  titulo: string;
  texto: string;
  publicadoEm: string;
  validoAte: string | null;
  autor: { id: string; nome: string } | null;
};

export type BlocoAula = {
  id: string;
  tipo: 'AQUECIMENTO' | 'TECNICA' | 'DRILL' | 'ROLA' | 'FECHAMENTO';
  ordem: number;
  descricao: string | null;
  duracaoMin: number | null;
  tecnicas: { tecnica: { id: string; nome: string; categoria: string } }[];
};

export type Aula = {
  id: string;
  turmaId: string;
  data: string;
  duracaoMin: number | null;
  status: 'PLANEJADA' | 'REALIZADA';
  observacoes: string | null;
  blocos: BlocoAula[];
};

export type TecnicaResumo = {
  id: string;
  nome: string;
  categoria: string;
  nivel: string | null;
  posicaoOrigem: string | null;
  posicaoDestino: string | null;
};

export type TecnicaDetalhe = TecnicaResumo & {
  descricao: string | null;
  passos: string[];
  observacoes: string | null;
  varianteDe: { id: string; nome: string } | null;
  variacoes: { id: string; nome: string }[];
  videos: { id: string; url: string; titulo: string | null }[];
  preRequisitos: { id: string; nome: string }[];
};

export type SituacaoArsenal = 'QUERO_APRENDER' | 'TREINANDO' | 'DOMINADA';

export type ItemArsenal = {
  situacao: SituacaoArsenal;
  notas: string | null;
  contatos: number;
  tecnica: TecnicaResumo;
};

export type PerguntaRevisao = {
  tipo: 'POSICAO_ORIGEM' | 'PRE_REQUISITO';
  tecnicaId: string;
  enunciado: string;
  opcoes: { valor: string; rotulo: string }[];
};

export type ResultadoResposta = { correta: boolean; gabarito: string };
