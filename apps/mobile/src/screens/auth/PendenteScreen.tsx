import { View } from 'react-native';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth/AuthContext';
import { ConvitesProfessor } from '../../components/ConvitesProfessor';

// Mostrada quando a conta existe mas nenhum vínculo foi aprovado ainda (RF-04).
export function PendenteScreen() {
  const insets = useSafeAreaInsets();
  const { usuario, recarregar, sair } = useAuth();
  const recusado = usuario?.vinculos.some((v) => v.status === 'RECUSADO');

  return (
    <View className="flex-1 justify-center gap-4 bg-background p-6" style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}>
      <Heading size="xl" className="text-center">
        {recusado ? 'Cadastro não aprovado' : 'Aguardando aprovação'}
      </Heading>
      <Text className="text-center text-muted-foreground">
        {recusado
          ? 'O professor não aprovou seu cadastro. Fale com ele para mais informações.'
          : 'Seu cadastro foi enviado. Assim que o professor aprovar, o conteúdo aparece aqui.'}
      </Text>
      <ConvitesProfessor />
      <Button variant="secondary" onPress={recarregar}>
        <ButtonText>Verificar novamente</ButtonText>
      </Button>
      <Button variant="link" onPress={sair}>
        <ButtonText>Sair</ButtonText>
      </Button>
    </View>
  );
}
