import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { api, ApiError } from '../../api/client';
import { useApi } from '../../hooks/useApi';
import type { GestaoParams } from '../../navigation/gestao';

type Props = NativeStackScreenProps<GestaoParams, 'Aprovacoes'>;
type Item = { id: string; usuario: { nome: string; email: string }; instituicao: { nome: string } };
type Painel = { professores: Item[]; alunos: Item[] };

// Administrador: aprova professores que aceitaram convite e alunos de qualquer academia.
export function AprovacoesScreen() {
  const painel = useApi<Painel>('/admin/aprovacoes');
  const [aviso, setAviso] = useState<string | null>(null);

  async function decidir(caminho: string) {
    setAviso(null);
    try {
      await api(caminho, { method: 'POST' });
      painel.recarregar();
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível concluir');
    }
  }

  if (painel.carregando && !painel.dados) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const professores = painel.dados?.professores ?? [];
  const alunos = painel.dados?.alunos ?? [];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 28 }}
      refreshControl={<RefreshControl refreshing={painel.carregando} onRefresh={painel.recarregar} />}
    >
      <Heading size="2xl">Aprovações</Heading>
      {aviso ? (
        <View className="rounded-2xl bg-destructive/15 p-4">
          <Text className="text-destructive">{aviso}</Text>
        </View>
      ) : null}

      <View className="gap-3">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">
          Professores ({professores.length})
        </Text>
        {professores.length === 0 ? <Text className="text-muted-foreground">Nenhum professor aguardando.</Text> : null}
        {professores.map((p) => (
          <Linha
            key={p.id}
            titulo={p.usuario.nome}
            detalhe={`${p.usuario.email} · ${p.instituicao.nome}`}
            onAprovar={() => decidir(`/admin/professores/${p.id}/aprovar`)}
            onRecusar={() => decidir(`/admin/professores/${p.id}/recusar`)}
          />
        ))}
      </View>

      <View className="gap-3">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Alunos ({alunos.length})</Text>
        {alunos.length === 0 ? <Text className="text-muted-foreground">Nenhum aluno aguardando.</Text> : null}
        {alunos.map((a) => (
          <Linha
            key={a.id}
            titulo={a.usuario.nome}
            detalhe={`${a.usuario.email} · ${a.instituicao.nome}`}
            onAprovar={() => decidir(`/vinculos/${a.id}/aprovar`)}
            onRecusar={() => decidir(`/vinculos/${a.id}/recusar`)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

function Linha({
  titulo,
  detalhe,
  onAprovar,
  onRecusar,
}: {
  titulo: string;
  detalhe: string;
  onAprovar: () => void;
  onRecusar: () => void;
}) {
  return (
    <View className="gap-3 rounded-2xl bg-card p-4">
      <View className="gap-0.5">
        <Text className="font-semibold text-foreground">{titulo}</Text>
        <Text size="sm" className="text-muted-foreground">{detalhe}</Text>
      </View>
      <View className="flex-row gap-3">
        <Pressable onPress={onAprovar} className="h-11 flex-1 items-center justify-center rounded-full bg-primary">
          <Text className="font-semibold text-primary-foreground">Aprovar</Text>
        </Pressable>
        <Pressable onPress={onRecusar} className="h-11 flex-1 items-center justify-center rounded-full bg-secondary">
          <Text className="font-semibold text-secondary-foreground">Recusar</Text>
        </Pressable>
      </View>
    </View>
  );
}
