// Rotas da área de gestão (professor e administrador).
export type GestaoParams = {
  GestaoLista: undefined;
  Academia: { instituicaoId: string; nome: string };
  TurmaForm: { instituicaoId: string; turma?: { id: string; nome: string; horarios: string | null; arquivada: boolean } };
  TurmaGestao: {
    turmaId: string;
    nome: string;
    instituicaoId: string;
    horarios: string | null;
    arquivada: boolean;
  };
  AulaForm: { turmaId: string; aulaId?: string };
  AulaPresenca: { turmaId: string; aulaId: string };
  NovaAcademia: undefined;
  Aprovacoes: undefined;
};
