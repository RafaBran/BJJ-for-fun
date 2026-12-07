import { useState } from 'react';
import { View } from 'react-native';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useAuth } from '../auth/AuthContext';
import { api, ApiError } from '../api/client';

// Convites para ser professor de uma instituição. Só o próprio convidado aceita ou recusa.
export function ConvitesProfessor() {
  const { usuario, recarregar } = useAuth();
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const convites = (usuario?.vinculos ?? []).filter((v) => v.papel === 'PROFESSOR' && v.status === 'PENDENTE' && !v.aceitoEm);
  if (convites.length === 0) return null;

  async function responder(id: string, acao: 'aceitar' | 'recusar') {
    setOcupado(true);
    setErro(null);
    try {
      await api(`/convites/${id}/${acao}`, { method: 'POST' });
      await recarregar();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível responder ao convite');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <View className="gap-3">
      {convites.map((c) => (
        <Card key={c.id} className="gap-2 p-4">
          <Text className="font-semibold">Convite para professor</Text>
          <Text className="text-muted-foreground">{c.instituicao.nome}</Text>
          <View className="flex-row gap-2">
            <Button className="flex-1" isDisabled={ocupado} onPress={() => responder(c.id, 'aceitar')}>
              <ButtonText>Aceitar</ButtonText>
            </Button>
            <Button className="flex-1" variant="secondary" isDisabled={ocupado} onPress={() => responder(c.id, 'recusar')}>
              <ButtonText>Recusar</ButtonText>
            </Button>
          </View>
          {erro ? <Text className="text-destructive">{erro}</Text> : null}
        </Card>
      ))}
    </View>
  );
}
