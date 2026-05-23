import { Redirect } from 'expo-router'

// Redireciona a rota raiz para a tela de login
export default function Index() {
  return <Redirect href="/(auth)/login" />
}
