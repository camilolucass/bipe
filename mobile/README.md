# Bipe — app mobile

App em React Native com Expo (SDK 58) e Expo Router. Conversa só com a API do Bipe (`../api`).

## Telas

| Tela | Arquivo | O que faz |
| --- | --- | --- |
| Entrar | `src/app/login.tsx` | Login com e-mail e senha |
| Criar conta | `src/app/registro.tsx` | Cadastro com aceite dos Termos |
| Perto de mim | `src/app/(tabs)/index.tsx` | Mercados no raio de 1, 3, 5 ou 10 km, por distância ou nota |
| Buscar | `src/app/(tabs)/busca.tsx` | Busca pelo nome, sem se importar com acentos |
| Diário | `src/app/(tabs)/diario.tsx` | Minhas visitas avaliadas e botão de sair |
| Mercado | `src/app/mercado/[id].tsx` | Nota geral, notas por tópico, distribuição, avaliações e denúncia |
| Bipar | `src/app/avaliar/[id].tsx` | Avaliação com 3 tópicos de 0,5 a 5 estrelas e resenha opcional |

A sessão (token JWT) fica guardada com `expo-secure-store` e expira junto com o token.

## Rodando

1. Suba a API (veja o README da raiz).
2. Copie `.env.example` para `.env` e coloque o IP do computador onde a API roda. No emulador Android, `http://10.0.2.2:8080` já funciona sem `.env`.
3. Instale e rode:

```bash
cd mobile
npm install
npx expo start
```

4. Abra no celular com o app **Expo Go** (lendo o QR code) ou no emulador (`a` para Android).

## Verificações

```bash
npm run typecheck
npx expo export --platform android
```

## Identidade

| Token | Cor | Uso |
| --- | --- | --- |
| `fundo` | `#FBF8F1` | Papel de cupom fiscal |
| `tinta` | `#1D1B16` | Textos |
| `laser` | `#E0442F` | Cor da marca: o laser do leitor de código de barras |
| `estrela` | `#F2A93B` | Estrelas e barras de nota |
