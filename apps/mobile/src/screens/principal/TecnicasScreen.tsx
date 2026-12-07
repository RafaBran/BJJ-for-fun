import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth/AuthContext';
import { useApi } from '../../hooks/useApi';
import type { TecnicaResumo } from '../../api/tipos';
import type { TecnicasParams } from '../../navigation/tipos';
import { Icone } from '../../components/Icone';

type Props = NativeStackScreenProps<TecnicasParams, 'TecnicasLista'>;

// Catálogo geral de técnicas, com busca por nome (RF-26).
export function TecnicasScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { usuario } = useAuth();
  const gestor = usuario?.ehAdmin === true || (usuario?.vinculos.some((v) => v.papel === 'PROFESSOR' && v.status === 'APROVADO') ?? false);
  const [busca, setBusca] = useState('');
  const caminho = `/tecnicas${busca ? `?busca=${encodeURIComponent(busca)}` : ''}`;
  const { dados, erro, carregando } = useApi<TecnicaResumo[]>(caminho);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="px-5 pb-3 pt-2">
        <Input className="h-12 rounded-full border-0 bg-card px-4">
          <Icone nome="search" tamanho={18} tom="neutro" />
          <InputField
            className="text-base text-foreground"
            placeholder="Buscar técnica"
            placeholderTextColor="#767680"
            value={busca}
            onChangeText={setBusca}
            autoCapitalize="none"
          />
        </Input>
      </View>

      {gestor ? (
        <View className="px-5 pb-3">
          <Pressable onPress={() => navigation.navigate('TecnicaForm', {})} className="h-11 items-center justify-center rounded-full bg-primary">
            <Text className="font-semibold text-primary-foreground">+ Nova técnica</Text>
          </Pressable>
        </View>
      ) : null}

      {carregando && !dados ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}
          data={dados ?? []}
          keyExtractor={(t) => t.id}
          ListEmptyComponent={
            <View className="items-center gap-3 py-16">
              <Icone nome="body-outline" tamanho={40} tom="neutro" />
              <Text className="text-center text-muted-foreground">{erro ?? 'Nenhuma técnica encontrada.'}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('TecnicaDetalhe', { tecnicaId: item.id, nome: item.nome })}
              className="flex-row items-center gap-4 rounded-2xl bg-card p-4 active:opacity-80"
            >
              <View className="flex-1 gap-1">
                <Heading size="sm">{item.nome}</Heading>
                <Text size="sm" className="text-muted-foreground">
                  {item.categoria.toLowerCase()}
                  {item.posicaoOrigem ? ` · de: ${item.posicaoOrigem}` : ''}
                </Text>
              </View>
              <Icone nome="chevron-forward" tamanho={20} tom="neutro" />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
