import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { Campo } from '../../components/Campo';
import { api, ApiError } from '../../api/client';
import type { GestaoParams } from '../../navigation/gestao';

type Props = NativeStackScreenProps<GestaoParams, 'TurmaForm'>;

// Criar ou editar uma turma. Arquivar esconde a turma dos alunos, sem apagar o histórico.
export function TurmaFormScreen({ route, navigation }: Props) {
  const { instituicaoId, turma } = route.params;
  const editando = !!turma;

  const [nome, setNome] = useState(turma?.nome ?? '');
  const [horarios, setHorarios] = useState(turma?.horarios ?? '');
  const [arquivada, setArquivada] = useState(turma?.arquivada ?? false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function salvar() {
    setErro(null);
    setEnviando(true);
    try {
      if (editando) {
        await api(`/turmas/${turma!.id}`, {
          method: 'PATCH',
          body: { nome, horarios: horarios || null, arquivada },
        });
      } else {
        await api(`/instituicoes/${instituicaoId}/turmas`, {
          method: 'POST',
          body: { nome, horarios: horarios || undefined },
        });
      }
      navigation.goBack();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 24 }}>
      <Heading size="xl">{editando ? 'Editar turma' : 'Nova turma'}</Heading>

      <View className="gap-5">
        <Campo rotulo="Nome da turma" placeholder="Ex.: Iniciantes noite" value={nome} onChangeText={setNome} />
        <Campo
          rotulo="Horários"
          placeholder="Ex.: Ter e Qui 20h"
          dica="Opcional."
          value={horarios}
          onChangeText={setHorarios}
        />
      </View>

      {editando ? (
        <Pressable onPress={() => setArquivada((v) => !v)}>
          <Card className="flex-row items-center justify-between border-0 bg-card p-4">
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold text-foreground">Arquivar turma</Text>
              <Text size="sm" className="text-muted-foreground">Some da lista dos alunos. O histórico continua salvo.</Text>
            </View>
            <View className={`h-7 w-12 justify-center rounded-full px-1 ${arquivada ? 'bg-primary' : 'bg-muted'}`}>
              <View className={`h-5 w-5 rounded-full bg-white ${arquivada ? 'self-end' : 'self-start'}`} />
            </View>
          </Card>
        </Pressable>
      ) : null}

      {erro ? (
        <View className="rounded-2xl bg-destructive/15 p-4">
          <Text className="text-destructive">{erro}</Text>
        </View>
      ) : null}

      <BotaoPrincipal
        label={enviando ? 'Salvando...' : 'Salvar'}
        onPress={salvar}
        disabled={enviando || nome.trim().length < 2}
      />
    </ScrollView>
  );
}
