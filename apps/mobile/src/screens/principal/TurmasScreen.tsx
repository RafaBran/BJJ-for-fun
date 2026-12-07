import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth/AuthContext';
import { api, ApiError } from '../../api/client';
import type { Turma } from '../../api/tipos';
import type { TurmasParams } from '../../navigation/tipos';
import { Icone } from '../../components/Icone';

type Props = NativeStackScreenProps<TurmasParams, 'TurmasLista'>;
type TurmaComInstituicao = Turma & { instituicaoNome: string };

// Turmas de todas as instituições em que o usuário tem vínculo aprovado.
export function TurmasScreen({ navigation }: Props) {
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();
  const [turmas, setTurmas] = useState<TurmaComInstituicao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    try {
      const aprovados = (usuario?.vinculos ?? []).filter((v) => v.status === 'APROVADO');
      const listas = await Promise.all(
        aprovados.map(async (v) => {
          const lista = await api<Turma[]>(`/instituicoes/${v.instituicao.id}/turmas`);
          return lista.map((t) => ({ ...t, instituicaoNome: v.instituicao.nome }));
        }),
      );
      setTurmas(listas.flat());
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro inesperado');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [usuario]);

  if (carregando && turmas.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, paddingTop: insets.top + 20, gap: 14 }}
      data={turmas}
      keyExtractor={(t) => t.id}
      refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
      ListHeaderComponent={
        <View className="mb-2 gap-1">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">Suas turmas</Text>
          <Heading size="2xl">Turmas</Heading>
        </View>
      }
      ListEmptyComponent={
        <View className="items-center gap-3 py-16">
          <Icone nome="calendar-outline" tamanho={40} tom="neutro" />
          <Text className="text-center text-muted-foreground">
            {erro ?? 'Nenhuma turma por enquanto. Quando o professor matricular você, elas aparecem aqui.'}
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => navigation.navigate('TurmaDetalhe', { turmaId: item.id, nome: item.nome })}
          className="flex-row items-center gap-4 rounded-2xl bg-card p-4 active:opacity-80"
        >
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-container">
            <Icone nome="calendar" tamanho={22} tom="sobreContainer" />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-base font-semibold text-foreground">{item.nome}</Text>
            {item.horarios ? <Text size="sm" className="text-muted-foreground">{item.horarios}</Text> : null}
            <Text size="xs" className="text-muted-foreground">{item.instituicaoNome}</Text>
          </View>
          <Icone nome="chevron-forward" tamanho={20} tom="neutro" />
        </Pressable>
      )}
    />
  );
}
