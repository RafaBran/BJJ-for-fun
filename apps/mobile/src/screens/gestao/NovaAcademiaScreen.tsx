import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { Campo } from '../../components/Campo';
import { api, ApiError } from '../../api/client';
import type { GestaoParams } from '../../navigation/gestao';

type Props = NativeStackScreenProps<GestaoParams, 'NovaAcademia'>;

// Só o administrador cria academias. Depois, convide o professor pela tela da academia.
export function NovaAcademiaScreen({ navigation }: Props) {
  const [nome, setNome] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function criar() {
    setErro(null);
    setEnviando(true);
    try {
      await api('/instituicoes', { method: 'POST', body: { nome: nome.trim() } });
      navigation.goBack();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível criar a academia');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 24 }}>
      <Heading size="xl">Nova academia</Heading>
      <Text className="text-muted-foreground">Depois de criada, convide o professor responsável pela tela da academia.</Text>
      <Campo rotulo="Nome da academia" placeholder="Ex.: Academia Centro" value={nome} onChangeText={setNome} />
      {erro ? (
        <View className="rounded-2xl bg-destructive/15 p-4">
          <Text className="text-destructive">{erro}</Text>
        </View>
      ) : null}
      <BotaoPrincipal label={enviando ? 'Criando...' : 'Criar academia'} onPress={criar} disabled={enviando || nome.trim().length < 2} />
    </ScrollView>
  );
}
