import { ScrollView, View } from 'react-native';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth/AuthContext';
import type { Faixa } from '../../api/tipos';
import { ConvitesProfessor } from '../../components/ConvitesProfessor';
import { Icone } from '../../components/Icone';

const NOME_FAIXA: Record<Faixa, string> = {
  BRANCA: 'Branca',
  AZUL: 'Azul',
  ROXA: 'Roxa',
  MARROM: 'Marrom',
  PRETA: 'Preta',
};

// Cor da faixa, como referência visual. Branca ganha borda para aparecer no fundo claro.
const COR_FAIXA: Record<Faixa, string> = {
  BRANCA: '#F5F5F5',
  AZUL: '#2563EB',
  ROXA: '#7C3AED',
  MARROM: '#7C4A2D',
  PRETA: '#111111',
};

export function PerfilScreen() {
  const { usuario, sair } = useAuth();
  const insets = useSafeAreaInsets();
  if (!usuario) return null;

  const aprovados = usuario.vinculos.filter((v) => v.status === 'APROVADO');
  const iniciais = usuario.nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: 40, gap: 20 }}>
      <View className="items-center gap-3 pt-4">
        <View className="h-24 w-24 items-center justify-center rounded-full bg-primary-container">
          <Text className="text-3xl font-bold text-on-primary-container">{iniciais}</Text>
        </View>
        <Heading size="xl">{usuario.nome}</Heading>
        <Text className="text-muted-foreground">{usuario.email}</Text>
      </View>

      <View className="flex-row items-center gap-4 rounded-2xl bg-card p-5">
        <View
          className="h-12 w-12 items-center justify-center rounded-xl border border-border"
          style={{ backgroundColor: COR_FAIXA[usuario.faixa] }}
        >
          <View className="h-1.5 w-7 rounded-full bg-black/60" />
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-foreground">Faixa {NOME_FAIXA[usuario.faixa]}</Text>
          <Text size="sm" className="text-muted-foreground">{usuario.grau}º grau</Text>
        </View>
      </View>

      <View className="gap-3 rounded-2xl bg-card p-5">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Instituições</Text>
        {aprovados.length === 0 ? (
          <Text className="text-muted-foreground">Nenhuma instituição aprovada.</Text>
        ) : null}
        {aprovados.map((v) => (
          <View key={v.id} className="flex-row items-center gap-3">
            <Icone nome="business-outline" tamanho={20} tom="neutro" />
            <Text className="flex-1 text-foreground">{v.instituicao.nome}</Text>
            <View className="rounded-full bg-secondary px-2.5 py-1">
              <Text size="xs" className="font-semibold text-secondary-foreground">
                {v.papel === 'PROFESSOR' ? 'Professor' : 'Aluno'}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <ConvitesProfessor />

      <Button variant="outline" className="h-14 rounded-full" onPress={sair}>
        <ButtonText className="text-base font-semibold text-foreground">Sair</ButtonText>
      </Button>
    </ScrollView>
  );
}
