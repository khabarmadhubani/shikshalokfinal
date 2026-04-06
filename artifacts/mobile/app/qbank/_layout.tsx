import { Stack } from "expo-router";

export default function QBankLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[subjectId]" />
      <Stack.Screen name="practice/[subjectId]" />
      <Stack.Screen name="quiz/[quizId]" />
    </Stack>
  );
}
