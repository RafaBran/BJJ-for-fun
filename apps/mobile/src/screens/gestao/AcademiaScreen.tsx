import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { Campo } from '../../components/Campo';
import { api, ApiError } from '../../api/client';
import { useApi } from '../../hooks/useApi';
import type { GestaoParams } from '../../navigation/gestao';
import { Icone } from '../../components/Icone';

type Props = NativeStackScreenProps<GestaoParams, 'Academia'>;
type TurmaGestao = { id: string; nome: string; horarios: string | null; arquivada: boolean };
type VinculoAluno = { id: string; usuario: { id: string; nome: string; email: string } };

// Gestão de uma academia: turmas, alunos aguardando aprovação e convite de professor.
export function AcademiaScreen({ route, navigation }: Props) {
  const { instituicaoId, nome } = route.params;
  const turmas = useApi<TurmaGestao[]>(`/instituicoes/${instituicaoId}/turmas?arquivadas=true`);
  const pendentes = useApi<VinculoAluno[]>(`/instituicoes/${instituicaoId}/vinculos?status=PENDENTE`);

  // Ao voltar de criar uma turma, a lista precisa mostrar a turma nova.
  const { recarregar: recarregarTurmas } = turmas;
  const { recarregar: recarregarPendentes } = pendentes;
  useFocusEffect(
    useCallback(() => {
      recarregarTurmas();
      recarregarPendentes();
    }, [recarregarTurmas, recarregarPendentes]),
  );

  const academia = useApi<{ id: string; nome: string; ativa: boolean }>(`/instituicoes/${instituicaoId}`);
  const [novoNome, setNovoNome] = useState('');
  const [salvandoNome, setSalvandoNome] = useState(false);
  const [emailProfessor, setEmailProfessor] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function decidirAluno(vinculoId: string, acao: 'aprovar' | 'recusar') {
    try {
      await api(`/vinculos/${vinculoId}/${acao}`, { method: 'POST' });
      pendentes.recarregar();
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível concluir');
    }
  }

  async function renomear() {
    setAviso(null);
    setSalvandoNome(true);
    try {
      await api(`/instituicoes/${instituicaoId}`, { method: 'PATCH', body: { nome: novoNome.trim() } });
      navigation.setParams({ nome: novoNome.trim() });
      setNovoNome('');
      setAviso('Nome da academia atualizado.');
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível renomear a academia');
    } finally {
      setSalvandoNome(false);
    }
  }

  async function reativar() {
    setAviso(null);
    try {
      await api(`/instituicoes/${instituicaoId}`, { method: 'PATCH', body: { ativa: true } });
      academia.recarregar();
      setAviso('Academia reativada.');
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível reativar a academia');
    }
  }

  function arquivar() {
    Alert.alert('Arquivar academia', 'A academia deixa de aparecer para os alunos. Confirmar?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Arquivar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/instituicoes/${instituicaoId}`, { method: 'PATCH', body: { ativa: false } });
            navigation.goBack();
          } catch (e) {
            setAviso(e instanceof ApiError ? e.message : 'Não foi possível arquivar a academia');
          }
        },
      },
    ]);
  }

  async function convidarProfessor() {
    setAviso(null);
    setEnviando(true);
    try {
      const r = await api<{ status: string }>(`/instituicoes/${instituicaoId}/professores`, {
        method: 'POST',
        body: { email: emailProfessor.trim() },
      });
      setEmailProfessor('');
      setAviso(
        r.status === 'APROVADO'
          ? 'Essa pessoa já é professor desta academia.'
          : 'Convite enviado. Ele aparece como pendente até aceitar e o administrador aprovar.',
      );
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível enviar o convite');
    } finally {
      setEnviando(false);
    }
  }

  const carregando = turmas.carregando && !turmas.dados;
  if (carregando) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 28 }}
      refreshControl={
        <RefreshControl
          refreshing={turmas.carregando || pendentes.carregando}
          onRefresh={() => {
            turmas.recarregar();
            pendentes.recarregar();
          }}
        />
      }
    >
      <View className="gap-1">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Academia</Text>
        <Heading size="2xl">{nome}</Heading>
      </View>

      {aviso ? (
        <View className="rounded-2xl bg-primary-container p-4">
          <Text className="text-on-primary-container">{aviso}</Text>
        </View>
      ) : null}

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">Turmas</Text>
          <Pressable onPress={() => navigation.navigate('TurmaForm', { instituicaoId })} className="rounded-full bg-primary px-4 py-2">
            <Text size="sm" className="font-semibold text-primary-foreground">+ Nova turma</Text>
          </Pressable>
        </View>
        {(turmas.dados ?? []).length === 0 ? (
          <Text className="text-muted-foreground">Nenhuma turma ainda.</Text>
        ) : null}
        {(turmas.dados ?? []).map((t) => (
          <Pressable
            key={t.id}
            onPress={() =>
              navigation.navigate('TurmaGestao', {
                turmaId: t.id,
                nome: t.nome,
                instituicaoId,
                horarios: t.horarios,
                arquivada: t.arquivada,
              })
            }
            className="flex-row items-center gap-4 rounded-2xl bg-card p-4 active:opacity-80"
          >
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold text-foreground">{t.nome}</Text>
              <Text size="sm" className="text-muted-foreground">
                {t.arquivada ? 'Arquivada' : t.horarios ?? 'Sem horário definido'}
              </Text>
            </View>
            <Icone nome="chevron-forward" tamanho={20} tom="neutro" />
          </Pressable>
        ))}
      </View>

      <View className="gap-3">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Alunos aguardando aprovação</Text>
        {(pendentes.dados ?? []).length === 0 ? (
          <Text className="text-muted-foreground">Nenhum aluno pendente.</Text>
        ) : null}
        {(pendentes.dados ?? []).map((v) => (
          <View key={v.id} className="gap-3 rounded-2xl bg-card p-4">
            <View className="gap-0.5">
              <Text className="font-semibold text-foreground">{v.usuario.nome}</Text>
              <Text size="sm" className="text-muted-foreground">{v.usuario.email}</Text>
            </View>
            <View className="flex-row gap-3">
              <Pressable onPress={() => decidirAluno(v.id, 'aprovar')} className="h-11 flex-1 items-center justify-center rounded-full bg-primary">
                <Text className="font-semibold text-primary-foreground">Aprovar</Text>
              </Pressable>
              <Pressable onPress={() => decidirAluno(v.id, 'recusar')} className="h-11 flex-1 items-center justify-center rounded-full bg-secondary">
                <Text className="font-semibold text-secondary-foreground">Recusar</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      <View className="gap-4">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Academia</Text>
        <Campo rotulo="Novo nome" placeholder={nome} value={novoNome} onChangeText={setNovoNome} />
        <BotaoPrincipal
          label={salvandoNome ? 'Salvando...' : 'Salvar nome'}
          onPress={renomear}
          disabled={salvandoNome || novoNome.trim().length < 2}
        />
        {academia.dados && !academia.dados.ativa ? (
          <View className="gap-3">
            <Text className="text-muted-foreground">Esta academia está arquivada.</Text>
            <Pressable onPress={reativar} className="h-12 items-center justify-center rounded-full bg-primary">
              <Text className="font-semibold text-primary-foreground">Reativar academia</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={arquivar} className="h-12 items-center justify-center rounded-full bg-destructive/15">
            <Text className="font-semibold text-destructive">Arquivar academia</Text>
          </Pressable>
        )}
      </View>

      <View className="gap-4">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Convidar professor</Text>
        <Campo
          rotulo="E-mail da pessoa"
          placeholder="professor@exemplo.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={emailProfessor}
          onChangeText={setEmailProfessor}
        />
        <BotaoPrincipal
          label={enviando ? 'Enviando...' : 'Enviar convite'}
          onPress={convidarProfessor}
          disabled={enviando || !emailProfessor.includes('@')}
        />
      </View>
    </ScrollView>
  );
}
