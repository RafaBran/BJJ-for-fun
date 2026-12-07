import { useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icone } from '../components/Icone';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View } from 'react-native';
import { ActivityIndicator } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import type { AuthParams, TecnicasParams, TurmasParams } from './tipos';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { CadastroScreen } from '../screens/auth/CadastroScreen';
import { PendenteScreen } from '../screens/auth/PendenteScreen';
import { TurmasScreen } from '../screens/principal/TurmasScreen';
import { TurmaDetalheScreen } from '../screens/principal/TurmaDetalheScreen';
import { TecnicasScreen } from '../screens/principal/TecnicasScreen';
import { TecnicaDetalheScreen } from '../screens/principal/TecnicaDetalheScreen';
import { TecnicaFormScreen } from '../screens/principal/TecnicaFormScreen';
import { ArsenalScreen } from '../screens/principal/ArsenalScreen';
import { RevisaoScreen } from '../screens/principal/RevisaoScreen';
import { PerfilScreen } from '../screens/principal/PerfilScreen';
import type { GestaoParams } from './gestao';
import { GestaoScreen } from '../screens/gestao/GestaoScreen';
import { AcademiaScreen } from '../screens/gestao/AcademiaScreen';
import { TurmaFormScreen } from '../screens/gestao/TurmaFormScreen';
import { TurmaGestaoScreen } from '../screens/gestao/TurmaGestaoScreen';
import { NovaAcademiaScreen } from '../screens/gestao/NovaAcademiaScreen';
import { AulaFormScreen } from '../screens/gestao/AulaFormScreen';
import { AulaPresencaScreen } from '../screens/gestao/AulaPresencaScreen';
import { AprovacoesScreen } from '../screens/gestao/AprovacoesScreen';

const AuthStack = createNativeStackNavigator<AuthParams>();
const TurmasStack = createNativeStackNavigator<TurmasParams>();
const TecnicasStack = createNativeStackNavigator<TecnicasParams>();
const GestaoStack = createNativeStackNavigator<GestaoParams>();
const Tabs = createBottomTabNavigator();

function AuthNavegador() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: useCores().fundo } }}>
      <AuthStack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <AuthStack.Screen name="Cadastro" component={CadastroScreen} options={{ title: 'Cadastro' }} />
    </AuthStack.Navigator>
  );
}

function TurmasNavegador() {
  return (
    <TurmasStack.Navigator screenOptions={useCabecalho()}>
      <TurmasStack.Screen name="TurmasLista" component={TurmasScreen} options={{ headerShown: false }} />
      <TurmasStack.Screen
        name="TurmaDetalhe"
        component={TurmaDetalheScreen}
        options={({ route }) => ({ title: route.params.nome })}
      />
    </TurmasStack.Navigator>
  );
}

function TecnicasNavegador() {
  return (
    <TecnicasStack.Navigator screenOptions={useCabecalho()}>
      <TecnicasStack.Screen name="TecnicasLista" component={TecnicasScreen} options={{ headerShown: false }} />
      <TecnicasStack.Screen name="TecnicaForm" component={TecnicaFormScreen} options={({ route }) => ({ title: route.params.tecnicaId ? 'Editar técnica' : 'Nova técnica' })} />
      <TecnicasStack.Screen
        name="TecnicaDetalhe"
        component={TecnicaDetalheScreen}
        options={({ route }) => ({ title: route.params.nome })}
      />
    </TecnicasStack.Navigator>
  );
}

// Paleta do tema claro/escuro, seguindo o sistema (Material 3).
function useCores() {
  const escuro = useColorScheme() === 'dark';
  return escuro
    ? { fundo: '#13131A', texto: '#E5E1E9', primaria: '#BAC3FF', muted: '#C7C5D0', cartao: '#1F1F27' }
    : { fundo: '#FBF8FD', texto: '#1B1B21', primaria: '#3B47D6', muted: '#46464F', cartao: '#F5F2F8' };
}

function useCabecalho() {
  const c = useCores();
  return { headerStyle: { backgroundColor: c.fundo }, headerTintColor: c.texto, headerShadowVisible: false, contentStyle: { backgroundColor: c.fundo } };
}

const ICONES: Record<string, string> = {
  Turmas: 'calendar-outline',
  'Técnicas': 'body-outline',
  Arsenal: 'bookmark-outline',
  'Revisão': 'school-outline',
  Perfil: 'person-circle-outline',
  Gestão: 'briefcase-outline',
};

function useOpcoesTabs() {
  const c = useCores();
  const insets = useSafeAreaInsets();
  return ({ route }: { route: { name: string } }) => ({
    headerShown: false,
    tabBarActiveTintColor: c.primaria,
    tabBarInactiveTintColor: c.muted,
    // Altura soma a área do sistema (barra de gestos/navegação do Android), para a barra não ficar por cima dela.
    tabBarStyle: {
      backgroundColor: c.cartao,
      borderTopWidth: 0,
      height: 60 + insets.bottom,
      paddingTop: 6,
      paddingBottom: insets.bottom + 4,
    },
    tabBarLabelStyle: { fontSize: 12, fontWeight: '600' as const },
    tabBarIcon: ({ color, size }: { color: string; size: number }) =>
      <Icone nome={ICONES[route.name] ?? 'ellipse-outline'} tamanho={size} tom="neutro" cor={color} />,
  });
}

function GestaoNavegador() {
  return (
    <GestaoStack.Navigator screenOptions={useCabecalho()}>
      <GestaoStack.Screen name="GestaoLista" component={GestaoScreen} options={{ headerShown: false }} />
      <GestaoStack.Screen name="Academia" component={AcademiaScreen} options={({ route }) => ({ title: route.params.nome })} />
      <GestaoStack.Screen name="TurmaForm" component={TurmaFormScreen} options={{ title: 'Turma' }} />
      <GestaoStack.Screen name="TurmaGestao" component={TurmaGestaoScreen} options={({ route }) => ({ title: route.params.nome })} />
      <GestaoStack.Screen name="AulaForm" component={AulaFormScreen} options={({ route }) => ({ title: route.params.aulaId ? 'Editar aula' : 'Nova aula' })} />
      <GestaoStack.Screen name="AulaPresenca" component={AulaPresencaScreen} options={{ title: 'Presença' }} />
      <GestaoStack.Screen name="NovaAcademia" component={NovaAcademiaScreen} options={{ title: 'Nova academia' }} />
      <GestaoStack.Screen name="Aprovacoes" component={AprovacoesScreen} options={{ title: 'Aprovações' }} />
    </GestaoStack.Navigator>
  );
}

// Professores e administrador veem Gestão no lugar de Arsenal e Revisão (que são do aluno).
function PrincipalTabs() {
  const { usuario } = useAuth();
  const gestor =
    usuario?.ehAdmin === true || (usuario?.vinculos.some((v) => v.papel === 'PROFESSOR' && v.status === 'APROVADO') ?? false);

  return (
    <Tabs.Navigator screenOptions={useOpcoesTabs()}>
      {gestor ? <Tabs.Screen name="Gestão" component={GestaoNavegador} /> : null}
      <Tabs.Screen name="Turmas" component={TurmasNavegador} />
      <Tabs.Screen name="Técnicas" component={TecnicasNavegador} />
      {gestor ? null : <Tabs.Screen name="Arsenal" component={ArsenalScreen} />}
      {gestor ? null : <Tabs.Screen name="Revisão" component={RevisaoScreen} />}
      <Tabs.Screen name="Perfil" component={PerfilScreen} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  const { usuario, carregando } = useAuth();

  if (carregando) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  let conteudo;
  if (!usuario) {
    conteudo = <AuthNavegador />;
  } else if (!usuario.ehAdmin && !usuario.vinculos.some((v) => v.status === 'APROVADO')) {
    conteudo = <PendenteScreen />;
  } else {
    conteudo = <PrincipalTabs />;
  }

  return <NavigationContainer>{conteudo}</NavigationContainer>;
}
