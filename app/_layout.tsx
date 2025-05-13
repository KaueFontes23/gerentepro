// app/_layout.tsx
import { Stack } from 'expo-router';
import 'react-native-reanimated';



export default function RootLayout() {
  return (
    <Stack>
      {/* Tela de login fora das abas */}
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      
      {/* Grupo de tabs */}
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false }}
      />
    </Stack>
  );
}
