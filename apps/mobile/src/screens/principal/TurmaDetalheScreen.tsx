import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useApi } from '../../hooks/useApi';
import type { Aula, Aviso } from '../../api/tipos';
import type { TurmasParams } from '../../navigation/tipos';

type Props = NativeStackScreenProps<TurmasParams, 'TurmaDetalhe'>;

const ROTULO_BLOCO: Record<string, string> = {
  AQUECIMENTO: 'Aquecimento',
  TECNICA: 'Técnica',
  DRILL: 'Drill',
  ROLA: 'Rola',
  FECHAMENTO: 'Fechamento',
};

function formatarData(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}

// Avisos e aulas de uma turma. O aluno só vê aulas realizadas (RF-17).
export function TurmaDetalheScreen({ route }: Props) {
  const { turmaId } = route.params;
  const avisos = useApi<Aviso[]>(`/turmas/${turmaId}/avisos`);
  const aulas = useApi<Aula[]>(`/turmas/${turmaId}/aulas`);

  const carregando = avisos.carregando || aulas.carregando;
  const recarregar = () => {
    avisos.recarregar();
    aulas.recarregar();
  };

  if (!avisos.dados && !aulas.dados && carregando) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: 20, gap: 28 }}
      refreshControl={<RefreshControl refreshing={carregando} onRefresh={recarregar} />}
    >
      {(avisos.dados ?? []).length > 0 ? (
        <View className="gap-3">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">Avisos</Text>
          {avisos.dados!.map((a) => (
            <View key={a.id} className="gap-1.5 rounded-2xl border-l-4 border-primary bg-card p-4">
              <Text className="font-semibold text-foreground">{a.titulo}</Text>
              <Text className="text-foreground">{a.texto}</Text>
              <Text size="xs" className="text-muted-foreground">{formatarData(a.publicadoEm)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View className="gap-3">
        <Text size="sm" className="font-semibold uppercase text-muted-foreground">Aulas realizadas</Text>
        {(aulas.dados ?? []).length === 0 ? (
          <Text className="text-muted-foreground">{aulas.erro ?? 'Nenhuma aula realizada ainda.'}</Text>
        ) : null}
        {(aulas.dados ?? []).map((aula) => (
          <View key={aula.id} className="gap-4 rounded-2xl bg-card p-5">
            <Heading size="sm" className="capitalize">{formatarData(aula.data)}</Heading>
            {aula.blocos.map((bloco) => (
              <View key={bloco.id} className="gap-1.5">
                <View className="self-start rounded-full bg-primary-container px-3 py-1">
                  <Text size="xs" className="font-semibold text-on-primary-container">
                    {ROTULO_BLOCO[bloco.tipo] ?? bloco.tipo}
                    {bloco.descricao ? ` · ${bloco.descricao}` : ''}
                  </Text>
                </View>
                {bloco.tecnicas.length > 0 ? (
                  <Text size="sm" className="text-foreground">
                    {bloco.tecnicas.map((t) => t.tecnica.nome).join(', ')}
                  </Text>
                ) : null}
              </View>
            ))}
            {aula.observacoes ? <Text size="sm" className="text-muted-foreground">{aula.observacoes}</Text> : null}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
