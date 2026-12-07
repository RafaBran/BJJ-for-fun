// Parâmetros de cada tela, para navegação tipada.

export type AuthParams = {
  Login: undefined;
  Cadastro: undefined;
};

export type TurmasParams = {
  TurmasLista: undefined;
  TurmaDetalhe: { turmaId: string; nome: string };
};

export type TecnicasParams = {
  TecnicasLista: undefined;
  TecnicaDetalhe: { tecnicaId: string; nome: string };
  TecnicaForm: { tecnicaId?: string };
};
