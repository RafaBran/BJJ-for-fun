import { useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth/AuthContext';
import { useApi } from '../../hooks/useApi';
import type { GestaoParams } from '../../navigation/gestao';
import { Icone } from '../../components/Icone';

type Props = NativeStackScreenProps<GestaoParams, 'GestaoLista'>;
type Academia = { id: string; nome: string };

// Academias que o usuário gere. Administrador vê todas; professor vê as em que é professor aprovado.
export function GestaoScreen({ navigation }: Props) {
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();
  const admin = usuario?.ehAdmin === true;
  const todas = useApi<{ id: string; nome: string; ativa: boolean }[]>('/admin/instituicoes');
  const { recarregar: recarregarTodas } = todas;
  useFocusEffect(useCallback(() => { recarregarTodas(); }, [recarregarTodas]));

  const academias: Academia[] = admin
    ? (todas.dados ?? []).map((a) => ({ id: a.id, nome: a.nome }))
    : (usuario?.vinculos ?? [])
        .filter((v) => v.papel === 'PROFESSOR' && v.status === 'APROVADO')
        .map((v) => ({ id: v.instituicao.id, nome: v.instituicao.nome }));

  if (todas.carregando && !todas.dados && admin) {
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
      data={academias}
      keyExtractor={(a) => a.id}
      refreshControl={<RefreshControl refreshing={todas.carregando} onRefresh={todas.recarregar} />}
      ListHeaderComponent={
        <View className="mb-2 gap-4">
          <View className="gap-1">
            <Text size="sm" className="font-semibold uppercase text-muted-foreground">Gestão</Text>
            <Heading size="2xl">Academias</Heading>
          </View>

          {admin ? (
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => navigation.navigate('Aprovacoes')}
                className="flex-1 gap-2 rounded-2xl bg-primary-container p-4 active:opacity-80"
              >
                <Icone nome="checkmark-done-outline" tamanho={22} tom="sobreContainer" />
                <Text className="font-semibold text-on-primary-container">Aprovações</Text>
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('NovaAcademia')}
                className="flex-1 gap-2 rounded-2xl bg-secondary p-4 active:opacity-80"
              >
                <Icone nome="add-circle-outline" tamanho={22} tom="sobreSecundario" />
                <Text className="font-semibold text-secondary-foreground">Nova academia</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View className="items-center gap-3 py-16">
          <Icone nome="business-outline" tamanho={40} tom="neutro" />
          <Text className="text-center text-muted-foreground">
            {admin ? 'Nenhuma academia cadastrada.' : 'Você ainda não é professor de nenhuma academia.'}
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => navigation.navigate('Academia', { instituicaoId: item.id, nome: item.nome })}
          className="flex-row items-center gap-4 rounded-2xl bg-card p-4 active:opacity-80"
        >
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-container">
            <Icone nome="business" tamanho={22} tom="sobreContainer" />
          </View>
          <Text className="flex-1 text-base font-semibold text-foreground">{item.nome}</Text>
          <Icone nome="chevron-forward" tamanho={20} tom="neutro" />
        </Pressable>
      )}
    />
  );
}
