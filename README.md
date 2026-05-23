# ReMedi Mobile — PoC

PoC em Expo React Native (TypeScript) para validar a integração com o `remedi-backend`.

## O que esta PoC valida

| Feature | Endpoint | Status |
|---|---|---|
| Registro de conta | `POST /auth/register` | ✅ |
| Login | `POST /auth/login` | ✅ |
| Logout | `POST /auth/logout` | ✅ |
| Perfil do usuário | `GET /me` | ✅ |
| Registro de push token | `POST /me/devices` | ✅ |
| Listagem de doses | `GET /dose-events` | ✅ |
| Marcar como tomada | `POST /dose-events/batch` | ✅ |
| Snooze de dose | `POST /dose-events/:id/snooze` | ✅ |
| Resumo de aderência | `GET /adherence/summary` | ✅ |
| Receber push notification | Expo Push API → FCM/APNs | ✅ |

## Pré-requisitos

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Backend `remedi-backend` rodando localmente
- Dispositivo físico com Expo Go instalado **ou** emulador Android/iOS

## Instalação

```bash
cd remedi-mobile
npm install
```

## Configuração da URL da API

Edite `app.json` → campo `extra.apiUrl`:

```json
"extra": {
  "apiUrl": "http://SEU_IP_LOCAL:3333"
}
```

| Ambiente | URL |
|---|---|
| iOS Simulator | `http://localhost:3333` |
| Emulador Android | `http://10.0.2.2:3333` |
| Dispositivo físico | `http://192.168.x.x:3333` (IP da sua máquina) |

Para descobrir seu IP local:
```bash
# Linux/Mac
ip route get 1 | awk '{print $7}'
# ou
ifconfig | grep "inet " | grep -v 127.0.0.1
```

## Rodando

```bash
# Inicia o Metro bundler
npm start

# Abre direto no emulador Android
npm run android

# Abre direto no simulador iOS (macOS only)
npm run ios
```

Escaneie o QR code com o app **Expo Go** no celular.

## Fluxo de teste completo

### 1. Subir o backend

```bash
cd remedi-backend
docker compose -f infra/compose/database.yml up -d
pnpm dev
```

### 2. Criar uma conta no app

- Toque em "Criar conta" na tela de login
- Use qualquer email/senha (mínimo 8 chars, 1 maiúscula, 1 número)

### 3. Verificar o push token

Após o login, a tela Home exibe o card "🔔 Push Notifications":
- **✅ Token registrado no backend** — o `ExponentPushToken[...]` foi enviado para `POST /me/devices`
- Se aparecer erro, verifique se está em dispositivo físico (simuladores não recebem push real)

### 4. Testar push notification manualmente

Com o token em mãos, envie um push de teste via curl:

```bash
curl -X POST https://exp.host/api/v2/push/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "ExponentPushToken[SEU_TOKEN_AQUI]",
    "title": "💊 Hora do remédio",
    "body": "Está na hora de tomar: Dipirona",
    "data": { "doseId": "test-123", "screen": "DoseDetail" }
  }'
```

### 5. Testar o fluxo completo via backend

```bash
# 1. Crie uma medicação e schedule via API
# 2. O GenerateDoseEvents vai criar DoseEvents e enfileirar jobs no BullMQ
# 3. Quando o job disparar, o worker chama SendDoseReminder
# 4. O push chega no celular com status NOTIFIED
# 5. Na tela Home, toque em "✅ Tomei" ou "⏰ +15min"
```

## Estrutura do projeto

```
remedi-mobile/
├── src/
│   ├── config/
│   │   └── api.ts              # Axios instance + interceptors JWT
│   ├── hooks/
│   │   └── usePushNotifications.ts  # Permissão + token + registro no backend
│   ├── navigation/
│   │   ├── AppNavigator.tsx    # Stack navigator
│   │   └── types.ts            # Tipos das rotas
│   ├── screens/
│   │   ├── LoginScreen.tsx     # Login + registro
│   │   └── HomeScreen.tsx      # Dashboard: push status + doses + aderência
│   ├── services/
│   │   ├── authService.ts      # /auth/*
│   │   ├── deviceService.ts    # /me/devices
│   │   ├── doseService.ts      # /dose-events/*
│   │   └── adherenceService.ts # /adherence/*
│   ├── storage/
│   │   └── storage.ts          # Tokens em memória (use expo-secure-store em prod)
│   └── types/
│       └── api.ts              # Tipos espelhando os DTOs do backend
├── App.tsx
├── app.json
├── babel.config.js             # Alias @/ → src/
└── index.ts
```

## Notas para produção

- Substituir `storage.ts` por `expo-secure-store` para persistir tokens com segurança
- Implementar refresh token automático no interceptor do axios
- Adicionar navegação para tela de detalhes da dose ao tocar na notificação
- Configurar `projectId` no `app.json` após criar o projeto no Expo EAS
