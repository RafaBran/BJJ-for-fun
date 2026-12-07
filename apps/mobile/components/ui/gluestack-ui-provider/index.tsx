import React, { useEffect } from 'react';
import { View, ViewProps } from 'react-native';
import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { ToastProvider } from '@gluestack-ui/core/toast/creator';
import { Appearance, ColorSchemeName, useColorScheme } from "react-native";
import { colorScheme as temaCss } from 'react-native-css';

export type ModeType = 'light' | 'dark' | 'system';

export function GluestackUIProvider({
  mode = 'system',
  ...props
}: {
  mode?: ModeType;
  children?: React.ReactNode;
  style?: ViewProps['style'];
}) {
  const sistema = useColorScheme();

  useEffect(() => {
    // Appearance não aceita 'system': 'unspecified' devolve o controle ao sistema.
    Appearance.setColorScheme(mode === 'system' ? 'unspecified' : (mode as ColorSchemeName));
    // O NativeWind lê o tema de um estado próprio que pode ficar parado no claro: sincronizamos com o tema real.
    temaCss.set((mode === 'system' ? sistema : mode) ?? 'light');
  }, [mode, sistema]);

  return (
    <View
      style={[
        { flex: 1, height: '100%', width: '100%' },
        props.style,
      ]}
    >
      <OverlayProvider>
        <ToastProvider>{props.children}</ToastProvider>
      </OverlayProvider>
    </View>
  );
}
