import { useColorScheme } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';

// Tons semânticos: a cor muda com o tema claro/escuro, para o ícone sempre contrastar com o fundo.
export type TomIcone = 'neutro' | 'primario' | 'sobreContainer' | 'sobreSecundario';

const CORES: Record<'claro' | 'escuro', Record<TomIcone, string>> = {
  claro: {
    neutro: '#767680',
    primario: '#3B47D6',
    sobreContainer: '#0D1466',
    sobreSecundario: '#181A2C',
  },
  escuro: {
    neutro: '#C7C5D0',
    primario: '#BAC3FF',
    sobreContainer: '#E0E1FF',
    sobreSecundario: '#E1E2F9',
  },
};

// Ícones desenhados em SVG (traço, grade 24x24). Não usa fonte, então funciona no Expo Go.
const DESENHOS: Record<string, () => React.ReactNode> = {
  calendar: () => (
    <>
      <Rect x="3" y="4" width="18" height="18" rx="2" />
      <Line x1="16" y1="2" x2="16" y2="6" />
      <Line x1="8" y1="2" x2="8" y2="6" />
      <Line x1="3" y1="10" x2="21" y2="10" />
    </>
  ),
  'calendar-outline': () => DESENHOS.calendar(),
  'chevron-forward': () => <Polyline points="9 18 15 12 9 6" />,
  'arrow-forward': () => (
    <>
      <Line x1="5" y1="12" x2="19" y2="12" />
      <Polyline points="12 5 19 12 12 19" />
    </>
  ),
  business: () => (
    <>
      <Path d="M4 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18" />
      <Path d="M16 10h2a2 2 0 0 1 2 2v10" />
      <Line x1="2" y1="22" x2="22" y2="22" />
      <Line x1="8" y1="6" x2="12" y2="6" />
      <Line x1="8" y1="10" x2="12" y2="10" />
      <Line x1="8" y1="14" x2="12" y2="14" />
    </>
  ),
  'business-outline': () => DESENHOS.business(),
  'school-outline': () => (
    <>
      <Polygon points="22 10 12 5 2 10 12 15 22 10" />
      <Path d="M6 12v5c3 3 9 3 12 0v-5" />
    </>
  ),
  'person-circle-outline': () => (
    <>
      <Circle cx="12" cy="12" r="10" />
      <Circle cx="12" cy="10" r="3" />
      <Path d="M6.2 18.5c1.4-2.2 3.4-3.3 5.8-3.3s4.4 1.1 5.8 3.3" />
    </>
  ),
  'checkmark-done-outline': () => (
    <>
      <Polyline points="2 12 7 17 16 8" />
      <Polyline points="13 17 14 18 22 9" />
    </>
  ),
  'add-circle-outline': () => (
    <>
      <Circle cx="12" cy="12" r="10" />
      <Line x1="12" y1="8" x2="12" y2="16" />
      <Line x1="8" y1="12" x2="16" y2="12" />
    </>
  ),
  'trash-outline': () => (
    <>
      <Line x1="3" y1="6" x2="21" y2="6" />
      <Path d="M8 6V4h8v2" />
      <Path d="M6 6l1 15h10l1-15" />
    </>
  ),
  search: () => (
    <>
      <Circle cx="11" cy="11" r="7" />
      <Line x1="21" y1="21" x2="16.65" y2="16.65" />
    </>
  ),
  'play-circle': () => (
    <>
      <Circle cx="12" cy="12" r="10" />
      <Polygon points="10 8 16 12 10 16" />
    </>
  ),
  'open-outline': () => (
    <>
      <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <Polyline points="15 3 21 3 21 9" />
      <Line x1="10" y1="14" x2="21" y2="3" />
    </>
  ),
  'checkmark-circle': () => (
    <>
      <Circle cx="12" cy="12" r="10" />
      <Polyline points="8 12 11 15 16 9" />
    </>
  ),
  'bookmark-outline': () => <Path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />,
  'body-outline': () => (
    <>
      <Circle cx="12" cy="4.5" r="2" />
      <Line x1="5" y1="9" x2="19" y2="9" />
      <Line x1="12" y1="9" x2="12" y2="15" />
      <Polyline points="8 22 12 15 16 22" />
    </>
  ),
  'briefcase-outline': () => (
    <>
      <Rect x="2" y="7" width="20" height="14" rx="2" />
      <Path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
    </>
  ),
  'ellipse-outline': () => <Circle cx="12" cy="12" r="9" />,
};

type Props = { nome: string; tamanho: number; tom: TomIcone; cor?: string };

// Cor explícita (cor) tem prioridade sobre o tom do tema, usada pelos ícones das abas.
export function Icone({ nome, tamanho, tom, cor }: Props) {
  const escuro = useColorScheme() === 'dark';
  const desenho = DESENHOS[nome] ?? DESENHOS['ellipse-outline'];
  const corFinal = cor ?? CORES[escuro ? 'escuro' : 'claro'][tom];
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke={corFinal} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {desenho()}
    </Svg>
  );
}
