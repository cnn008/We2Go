import { Stack } from 'expo-router';
import '../global.css';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="review" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="chat/[id]" options={{ headerShown: false, presentation: 'card' }} />
    </Stack>
  );
}
