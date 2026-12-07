// Endereço do backend. No celular, use o IP da sua máquina na rede local
// (ex.: http://192.168.1.12:3333), não localhost. Defina em apps/mobile/.env.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3333';
