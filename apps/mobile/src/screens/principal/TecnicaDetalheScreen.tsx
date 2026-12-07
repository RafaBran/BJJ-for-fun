import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { api, ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { useApi } from '../../hooks/useApi';
import type { TecnicaDetalhe } from '../../api/tipos';
import type { TecnicasParams } from '../../navigation/tipos';
import { Icone } from '../../components/Icone';

type Props = NativeStackScreenProps<TecnicasParams, 'TecnicaDetalhe'>;

export function TecnicaDetalheScreen({ route, navigation }: Props) {
  const { tecnicaId } = route.params;
  const { usuario } = useAuth();
  const gestor = usuario?.ehAdmin === true || (usuario?.vinculos.some((v) => v.papel === 'PROFESSOR' && v.status === 'APROVADO') ?? false);
  const { dados, erro, carregando } = useApi<TecnicaDetalhe>(`/tecnicas/${tecnicaId}`);
  const [mensagem, setMensagem] = useState<string | null>(null);

  async function adicionarAoArsenal() {
    setMensagem(null);
    try {
      await api(`/meu-arsenal/${tecnicaId}`, { method: 'PUT', body: { situacao: 'QUERO_APRENDER' } });
      setMensagem('Adicionada ao seu arsenal.');
    } catch (e) {
      setMensagem(e instanceof ApiError ? e.message : 'Não foi possível adicionar');
    }
  }

  if (carregando && !dados) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }
  if (!dados) {
    return <Text className="p-6 text-center text-muted-foreground">{erro ?? 'Técnica não encontrada'}</Text>;
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 24 }}>
      <View className="gap-3">
        <View className="flex-row flex-wrap gap-2">
          <View className="rounded-full bg-primary-container px-3 py-1">
            <Text size="xs" className="font-semibold text-on-primary-container">
              {dados.categoria.toLowerCase()}
              {dados.nivel ? ` · ${dados.nivel.toLowerCase()}` : ''}
            </Text>
          </View>
        </View>
        {dados.posicaoOrigem || dados.posicaoDestino ? (
          <View className="flex-row items-center gap-2 rounded-2xl bg-card p-4">
            <Text className="flex-1 text-center font-medium text-foreground">{dados.posicaoOrigem ?? '?'}</Text>
            <Icone nome="arrow-forward" tamanho={18} tom="neutro" />
            <Text className="flex-1 text-center font-medium text-foreground">{dados.posicaoDestino ?? '?'}</Text>
          </View>
        ) : null}
      </View>

      {gestor ? (
        <Pressable onPress={() => navigation.navigate('TecnicaForm', { tecnicaId })} className="h-11 items-center justify-center rounded-full bg-secondary">
          <Text className="font-semibold text-secondary-foreground">Editar técnica</Text>
        </Pressable>
      ) : null}

      {dados.descricao ? <Text className="text-base leading-6 text-foreground">{dados.descricao}</Text> : null}

      {dados.passos.length > 0 ? (
        <View className="gap-3">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">Passos</Text>
          <View className="gap-3 rounded-2xl bg-card p-5">
            {dados.passos.map((passo, i) => (
              <View key={i} className="flex-row gap-3">
                <View className="h-7 w-7 items-center justify-center rounded-full bg-primary">
                  <Text size="xs" className="font-bold text-primary-foreground">{i + 1}</Text>
                </View>
                <Text className="flex-1 pt-0.5 text-foreground">{passo}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {dados.preRequisitos.length > 0 ? (
        <View className="gap-2">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">Pré-requisitos</Text>
          <View className="flex-row flex-wrap gap-2">
            {dados.preRequisitos.map((p) => (
              <View key={p.id} className="rounded-full bg-secondary px-3 py-1.5">
                <Text size="sm" className="text-secondary-foreground">{p.nome}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {dados.videos.length > 0 ? (
        <View className="gap-3">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">Vídeos</Text>
          {dados.videos.map((v) => (
            <Pressable
              key={v.id}
              onPress={() => Linking.openURL(v.url)}
              className="flex-row items-center gap-3 rounded-2xl bg-card p-4 active:opacity-80"
            >
              <Icone nome="play-circle" tamanho={28} tom="primario" />
              <Text className="flex-1 font-medium text-foreground">{v.titulo ?? v.url}</Text>
              <Icone nome="open-outline" tamanho={18} tom="neutro" />
            </Pressable>
          ))}
        </View>
      ) : null}

      {dados.observacoes ? <Text size="sm" className="text-muted-foreground">{dados.observacoes}</Text> : null}

      <View className="gap-3">
        <Button className="h-14 rounded-full" onPress={adicionarAoArsenal}>
          <ButtonText className="text-base font-semibold">Adicionar ao meu arsenal</ButtonText>
        </Button>
        {mensagem ? <Text className="text-center text-foreground">{mensagem}</Text> : null}
      </View>
    </ScrollView>
  );
}
