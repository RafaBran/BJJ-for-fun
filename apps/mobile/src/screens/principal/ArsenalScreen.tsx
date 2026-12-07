import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { api, ApiError } from '../../api/client';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApi } from '../../hooks/useApi';
import type { ItemArsenal, SituacaoArsenal } from '../../api/tipos';
import { Icone } from '../../components/Icone';

// Paleta escura do app, aplicada direto nos estilos desta tela (o app roda sempre no tema escuro).
const COR = {
  fundo: '#13131A',
  cartao: '#1F1F27',
  texto: '#E5E1E9',
  secundario: '#C7C5D0',
  erro: '#FFB4AB',
};

// Ordem em que a situação muda ao tocar no item (RF-42).
const PROXIMA: Record<SituacaoArsenal, SituacaoArsenal> = {
  QUERO_APRENDER: 'TREINANDO',
  TREINANDO: 'DOMINADA',
  DOMINADA: 'QUERO_APRENDER',
};

const ROTULO: Record<SituacaoArsenal, string> = {
  QUERO_APRENDER: 'Quero aprender',
  TREINANDO: 'Treinando',
  DOMINADA: 'Dominada',
};

// Cor de cada situação: cinza para "quero aprender", índigo para "treinando", verde para "dominada".
const ESTILO: Record<SituacaoArsenal, { fundo: string; texto: string }> = {
  QUERO_APRENDER: { fundo: '#34344A', texto: '#E1E2F9' },
  TREINANDO: { fundo: '#2A3BB5', texto: '#E0E1FF' },
  DOMINADA: { fundo: '#7FDB94', texto: '#00391A' },
};

// Meu Arsenal: técnicas escolhidas pelo próprio aluno (RF-40 a RF-44).
export function ArsenalScreen() {
  const insets = useSafeAreaInsets();
  const { dados, erro, carregando, recarregar, setDados } = useApi<ItemArsenal[]>('/meu-arsenal');
  const [aviso, setAviso] = useState<string | null>(null);

  async function mudarSituacao(item: ItemArsenal) {
    const nova = PROXIMA[item.situacao];
    try {
      await api(`/meu-arsenal/${item.tecnica.id}`, { method: 'PUT', body: { situacao: nova } });
      setDados((atual) =>
        atual?.map((i) => (i.tecnica.id === item.tecnica.id ? { ...i, situacao: nova } : i)) ?? null,
      );
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível atualizar');
    }
  }

  async function remover(item: ItemArsenal) {
    try {
      await api(`/meu-arsenal/${item.tecnica.id}`, { method: 'DELETE' });
      setDados((atual) => atual?.filter((i) => i.tecnica.id !== item.tecnica.id) ?? null);
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível remover');
    }
  }

  if (carregando && !dados) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COR.fundo }}>
        <ActivityIndicator size="large" color={COR.texto} />
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: COR.fundo }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, paddingTop: insets.top + 20, gap: 14 }}
      data={dados ?? []}
      keyExtractor={(i) => i.tecnica.id}
      refreshControl={<RefreshControl refreshing={carregando} onRefresh={recarregar} tintColor={COR.texto} />}
      ListHeaderComponent={
        <View style={{ marginBottom: 8, gap: 8 }}>
          <Text size="sm" style={{ color: COR.secundario, fontWeight: '600', textTransform: 'uppercase' }}>
            Seu repertório
          </Text>
          <Heading size="2xl" style={{ color: COR.texto }}>Meu Arsenal</Heading>
          <Text size="sm" style={{ color: COR.secundario }}>
            Toque na situação para avançar. Contatos são as aulas em que você treinou a técnica.
          </Text>
          {aviso ? <Text style={{ color: COR.erro }}>{aviso}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        <View style={{ alignItems: 'center', gap: 12, paddingVertical: 64 }}>
          <Icone nome="bookmark-outline" tamanho={40} tom="neutro" />
          <Text style={{ color: COR.secundario, textAlign: 'center' }}>
            {erro ?? 'Seu arsenal está vazio. Adicione técnicas pelo catálogo.'}
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={{ gap: 12, borderRadius: 16, backgroundColor: COR.cartao, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <Heading size="sm" style={{ flex: 1, color: COR.texto }}>{item.tecnica.nome}</Heading>
            <Pressable onPress={() => remover(item)} hitSlop={10}>
              <Icone nome="trash-outline" tamanho={18} tom="neutro" />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable
              onPress={() => mudarSituacao(item)}
              style={{
                borderRadius: 999,
                paddingHorizontal: 14,
                paddingVertical: 6,
                backgroundColor: ESTILO[item.situacao].fundo,
              }}
            >
              <Text size="sm" style={{ color: ESTILO[item.situacao].texto, fontWeight: '600' }}>
                {ROTULO[item.situacao]}
              </Text>
            </Pressable>
            <Text size="sm" style={{ color: COR.secundario }}>
              {item.contatos} {item.contatos === 1 ? 'contato' : 'contatos'}
            </Text>
          </View>
        </View>
      )}
    />
  );
}
