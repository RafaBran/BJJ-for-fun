import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Button, ButtonText } from '@/components/ui/button';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { Campo } from '../../components/Campo';
import { api, ApiError } from '../../api/client';
import { useApi } from '../../hooks/useApi';
import type { GestaoParams } from '../../navigation/gestao';

type Props = NativeStackScreenProps<GestaoParams, 'TurmaGestao'>;
type Pessoa = { id: string; nome: string; email: string };
type Matricula = { usuario: Pessoa };
type VinculoAluno = { id: string; usuario: Pessoa };
type AulaResumo = { id: string; data: string; status: 'PLANEJADA' | 'REALIZADA'; blocos: { id: string }[] };
type AvisoResumo = { id: string; titulo: string; texto: string; publicadoEm: string };

// Alunos de uma turma: matricular os aprovados e remover quem sai. Também aulas e avisos.
export function TurmaGestaoScreen({ route, navigation }: Props) {
  const { turmaId, nome, instituicaoId, horarios, arquivada } = route.params;
  const matriculados = useApi<Matricula[]>(`/turmas/${turmaId}/matriculas`);
  const aprovados = useApi<VinculoAluno[]>(`/instituicoes/${instituicaoId}/vinculos?status=APROVADO`);
  const aulas = useApi<AulaResumo[]>(`/turmas/${turmaId}/aulas`);
  const avisos = useApi<AvisoResumo[]>(`/turmas/${turmaId}/avisos`);
  const [aviso, setAviso] = useState<string | null>(null);
  const [avisoTitulo, setAvisoTitulo] = useState('');
  const [avisoTexto, setAvisoTexto] = useState('');
  const [enviandoAviso, setEnviandoAviso] = useState(false);

  // Ao voltar de criar/editar aula ou presença, a lista precisa refletir o que foi salvo.
  const { recarregar: recarregarMatriculados } = matriculados;
  const { recarregar: recarregarAulas } = aulas;
  const { recarregar: recarregarAvisos } = avisos;
  useFocusEffect(
    useCallback(() => {
      recarregarMatriculados();
      recarregarAulas();
      recarregarAvisos();
    }, [recarregarMatriculados, recarregarAulas, recarregarAvisos]),
  );

  async function publicarAviso() {
    setAviso(null);
    setEnviandoAviso(true);
    try {
      await api(`/turmas/${turmaId}/avisos`, {
        method: 'POST',
        body: { titulo: avisoTitulo.trim(), texto: avisoTexto.trim() },
      });
      setAvisoTitulo('');
      setAvisoTexto('');
      avisos.recarregar();
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível publicar o aviso');
    } finally {
      setEnviandoAviso(false);
    }
  }

  function apagarAula(id: string) {
    Alert.alert('Apagar aula', 'A aula e a presença dela serão apagadas. Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          setAviso(null);
          try {
            await api(`/aulas/${id}`, { method: 'DELETE' });
            aulas.recarregar();
          } catch (e) {
            setAviso(e instanceof ApiError ? e.message : 'Não foi possível apagar a aula');
          }
        },
      },
    ]);
  }

  async function apagarAviso(id: string) {
    setAviso(null);
    try {
      await api(`/avisos/${id}`, { method: 'DELETE' });
      avisos.recarregar();
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível apagar o aviso');
    }
  }

  const idsMatriculados = new Set((matriculados.dados ?? []).map((m) => m.usuario.id));
  const disponiveis = (aprovados.dados ?? []).filter((v) => !idsMatriculados.has(v.usuario.id));

  async function matricular(usuarioId: string) {
    setAviso(null);
    try {
      await api(`/turmas/${turmaId}/matriculas`, { method: 'POST', body: { usuarioId } });
      matriculados.recarregar();
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível matricular');
    }
  }

  async function remover(usuarioId: string) {
    setAviso(null);
    try {
      await api(`/turmas/${turmaId}/matriculas/${usuarioId}`, { method: 'DELETE' });
      matriculados.recarregar();
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível remover');
    }
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 28 }}>
      <View className="gap-2">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">
          {arquivada ? 'Turma arquivada' : 'Turma'}
        </Text>
        <Heading size="2xl">{nome}</Heading>
        {horarios ? <Text className="text-muted-foreground">{horarios}</Text> : null}
        <Button
          variant="outline"
          className="mt-2 h-11 self-start rounded-full px-5"
          onPress={() =>
            navigation.navigate('TurmaForm', {
              instituicaoId,
              turma: { id: turmaId, nome, horarios, arquivada },
            })
          }
        >
          <ButtonText className="font-semibold text-foreground">Editar dados</ButtonText>
        </Button>
      </View>

      {aviso ? (
        <View className="rounded-2xl bg-destructive/15 p-4">
          <Text className="text-destructive">{aviso}</Text>
        </View>
      ) : null}

      <View className="gap-3">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">
          Alunos matriculados ({(matriculados.dados ?? []).length})
        </Text>
        {(matriculados.dados ?? []).length === 0 ? (
          <Text className="text-muted-foreground">Nenhum aluno matriculado.</Text>
        ) : null}
        {(matriculados.dados ?? []).map((m) => (
          <View key={m.usuario.id} className="flex-row items-center gap-3 rounded-2xl bg-card p-4">
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold text-foreground">{m.usuario.nome}</Text>
              <Text size="sm" className="text-muted-foreground">{m.usuario.email}</Text>
            </View>
            <Pressable onPress={() => remover(m.usuario.id)} className="rounded-full bg-destructive/15 px-3 py-1.5">
              <Text size="sm" className="font-semibold text-destructive">Remover</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <View className="gap-3">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Adicionar aluno</Text>
        {disponiveis.length === 0 ? (
          <Text className="text-muted-foreground">Nenhum aluno aprovado disponível. Aprove alunos na academia primeiro.</Text>
        ) : null}
        {disponiveis.map((v) => (
          <View key={v.id} className="flex-row items-center gap-3 rounded-2xl bg-card p-4">
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold text-foreground">{v.usuario.nome}</Text>
              <Text size="sm" className="text-muted-foreground">{v.usuario.email}</Text>
            </View>
            <Pressable onPress={() => matricular(v.usuario.id)} className="rounded-full bg-primary px-3 py-1.5">
              <Text size="sm" className="font-semibold text-primary-foreground">Matricular</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">Aulas</Text>
          <Pressable onPress={() => navigation.navigate('AulaForm', { turmaId })} className="rounded-full bg-primary px-4 py-2">
            <Text size="sm" className="font-semibold text-primary-foreground">+ Nova aula</Text>
          </Pressable>
        </View>
        {(aulas.dados ?? []).length === 0 ? <Text className="text-muted-foreground">Nenhuma aula registrada.</Text> : null}
        {(aulas.dados ?? []).map((a) => (
          <View key={a.id} className="gap-3 rounded-2xl bg-card p-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold text-foreground">
                {new Date(a.data).toLocaleDateString('pt-BR')}
              </Text>
              <View className={`rounded-full px-2.5 py-1 ${a.status === 'REALIZADA' ? 'bg-secondary' : 'bg-primary-container'}`}>
                <Text size="xs" className="font-semibold text-foreground">
                  {a.status === 'REALIZADA' ? 'Realizada' : 'Planejada'} · {a.blocos.length} blocos
                </Text>
              </View>
            </View>
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => navigation.navigate('AulaForm', { turmaId, aulaId: a.id })}
                className="h-10 flex-1 items-center justify-center rounded-full bg-secondary"
              >
                <Text size="sm" className="font-semibold text-secondary-foreground">Editar</Text>
              </Pressable>
              <Pressable onPress={() => apagarAula(a.id)} className="h-10 items-center justify-center rounded-full bg-destructive/15 px-4">
                <Text size="sm" className="font-semibold text-destructive">Apagar</Text>
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('AulaPresenca', { turmaId, aulaId: a.id })}
                className="h-10 flex-1 items-center justify-center rounded-full bg-primary"
              >
                <Text size="sm" className="font-semibold text-primary-foreground">Presença</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      <View className="gap-3">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Avisos</Text>
        {(avisos.dados ?? []).length === 0 ? <Text className="text-muted-foreground">Nenhum aviso publicado.</Text> : null}
        {(avisos.dados ?? []).map((a) => (
          <View key={a.id} className="gap-2 rounded-2xl bg-card p-4">
            <Text className="font-semibold text-foreground">{a.titulo}</Text>
            <Text size="sm" className="text-muted-foreground">{a.texto}</Text>
            <Pressable onPress={() => apagarAviso(a.id)} className="self-start rounded-full bg-destructive/15 px-3 py-1.5">
              <Text size="sm" className="font-semibold text-destructive">Apagar</Text>
            </Pressable>
          </View>
        ))}
        <Campo rotulo="Título" value={avisoTitulo} onChangeText={setAvisoTitulo} />
        <Campo rotulo="Mensagem" value={avisoTexto} onChangeText={setAvisoTexto} />
        <BotaoPrincipal
          label={enviandoAviso ? 'Publicando...' : 'Publicar aviso'}
          onPress={publicarAviso}
          disabled={enviandoAviso || avisoTitulo.trim().length < 2 || avisoTexto.trim().length < 2}
        />
      </View>
    </ScrollView>
  );
}
