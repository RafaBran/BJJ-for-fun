import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// No celular o token vai para o SecureStore. Na prévia web (que não tem SecureStore)
// usa localStorage, para o login funcionar também no navegador.
const CHAVE = 'bjj_token';

export async function lerToken(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(CHAVE) ?? null;
  return SecureStore.getItemAsync(CHAVE);
}

export async function gravarToken(token: string): Promise<void> {
  if (Platform.OS === 'web') return globalThis.localStorage?.setItem(CHAVE, token);
  return SecureStore.setItemAsync(CHAVE, token);
}

export async function apagarToken(): Promise<void> {
  if (Platform.OS === 'web') return globalThis.localStorage?.removeItem(CHAVE);
  return SecureStore.deleteItemAsync(CHAVE);
}
