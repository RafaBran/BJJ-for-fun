import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { Icone } from '../../components/Icone';
import { api, ApiError } from '../../api/client';
import { useApi } from '../../hooks/useApi';
import type { GestaoParams } from '../../navigation/gestao';

type Props = NativeStackScreenProps<GestaoParams, 'AulaPresenca'>;
type Pessoa = { id: string; nome: string };

// Marca quem esteve presente na aula. Só alunos matriculados na turma podem ser marcados.
export function AulaPresencaScreen({ route, navigation }: Props) {
  const { turmaId, aulaId } = route.params;
  const matriculados = useApi<{ usuario: Pessoa }[]>(`/turmas/${turmaId}/matriculas`);
  const presentes = useApi<{ usuario: Pessoa }[]>(`/aulas/${aulaId}/presencas`);
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [iniciado, setIniciado] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Começa com os presentes já salvos.
  useEffect(() => {
    if (iniciado || !presentes.dados) return;
    setMarcados(new Set(presentes.dados.map((p) => p.usuario.id)));
    setIniciado(true);
  }, [presentes.dados, iniciado]);

  function alternar(id: string) {
    setMarcados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  async function salvar() {
    setErro(null);
    setSalvando(true);
    try {
      await api(`/aulas/${aulaId}/presencas`, { method: 'PUT', body: { usuarioIds: [...marcados] } });
      navigation.goBack();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar a presença');
    } finally {
      setSalvando(false);
    }
  }

  if ((matriculados.carregando || presentes.carregando) && !iniciado) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const lista = matriculados.dados ?? [];

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 20 }}>
      <View className="gap-1">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Presença</Text>
        <Heading size="xl">{marcados.size} de {lista.length} presentes</Heading>
      </View>

      {lista.length === 0 ? <Text className="text-muted-foreground">Nenhum aluno matriculado nesta turma.</Text> : null}

      <View className="gap-3">
        {lista.map((m) => {
          const presente = marcados.has(m.usuario.id);
          return (
            <Pressable
              key={m.usuario.id}
              onPress={() => alternar(m.usuario.id)}
              className={`flex-row items-center gap-4 rounded-2xl p-4 active:opacity-80 ${presente ? 'bg-primary-container' : 'bg-card'}`}
            >
              <Icone nome={presente ? 'checkmark-circle' : 'ellipse-outline'} tamanho={24} tom={presente ? 'sobreContainer' : 'neutro'} />
              <Text className={`flex-1 font-semibold ${presente ? 'text-on-primary-container' : 'text-foreground'}`}>{m.usuario.nome}</Text>
            </Pressable>
          );
        })}
      </View>

      {erro ? (
        <View className="rounded-2xl bg-destructive/15 p-4">
          <Text className="text-destructive">{erro}</Text>
        </View>
      ) : null}

      <BotaoPrincipal label={salvando ? 'Salvando...' : 'Salvar presença'} onPress={salvar} disabled={salvando} />
    </ScrollView>
  );
}
