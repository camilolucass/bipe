# Bipe — app mobile

App em React Native com Expo (SDK 58) e Expo Router. Conversa só com a API do Bipe (`../api`).

## Telas

| Tela | Arquivo | O que faz |
| --- | --- | --- |
| Entrar / Criar conta | `src/app/login.tsx`, `src/app/registro.tsx` | E-mail e senha, aceite dos Termos |
| Início | `src/app/(tabs)/index.tsx` | Populares da semana, novidades dos amigos, resenhas e listas populares, mais bem avaliados, quem está bipando |
| Buscar | `src/app/(tabs)/busca.tsx` | Mercados (ordem, tipo, esconder visitados), membros e listas |
| Bipar | `src/app/(tabs)/bipar.tsx` | Escolher o mercado (quero conhecer e onde já foi aparecem primeiro) |
| Atividade | `src/app/(tabs)/atividade.tsx` | Amigos, Você e Recebidas |
| Perfil | `src/app/(tabs)/perfil.tsx` e `src/app/membro/[id]/index.tsx` | 4 favoritos, números, atividade recente, histograma, resenhas, listas e menu das seções |
| Seções do perfil | `src/app/membro/[id]/[secao].tsx` | Diário, resenhas, mercados, quero conhecer, listas, curtidas, seguidores, seguindo, atividade |
| Seu ano no mercado | `src/app/membro/[id]/ano.tsx` | Retrospectiva anual |
| Mercado | `src/app/mercado/[id]/index.tsx` | Visitei, curtir, quero ir, pôr em lista, sua nota, amigos, notas, resenhas, listas, por perto |
| Resenhas do mercado | `src/app/mercado/[id]/avaliacoes.tsx` | Populares, recentes e de amigos |
| Avaliação | `src/app/avaliacao/[id].tsx` | Curtir, comentar, editar, apagar, denunciar |
| Bipar / editar | `src/app/avaliar/[id].tsx` | Data da visita, 3 tópicos, curtiu, resenha e tags |
| Lista | `src/app/lista/[id].tsx`, `editar.tsx`, `adicionar.tsx` | Ver, curtir, comentar, criar, reordenar e pôr mercados |
| Editar perfil | `src/app/perfil/editar.tsx` | Nome, bio, cidade, UF e 4 favoritos |
| Perto de mim | `src/app/perto.tsx` | Raio de 1, 3, 5 ou 10 km, por distância ou nota |

Peças compartilhadas em `src/components`: `ui` (Botao, Campo, Aviso, Chip, Secao, Abas), `cartoes`, `capas` (capa do mercado, pilha e cartão de lista), `social` (avatar, seguir, membro, evento), `graficos`, `Comentarios`, `ListaPaginada`, `EscolherMercado`, `PerfilTela` e `Icone` (Ionicons).

A sessão (token JWT) fica guardada com `expo-secure-store` e expira junto com o token.

## Rodando

1. Suba a API (veja o README da raiz).
2. No Expo Go, o app chama a API no mesmo IP do computador que roda o `expo start`, na porta 8080. Só crie o `.env` (copiando o `.env.example`) se a API estiver em outro endereço. No emulador Android sem Expo Go, o padrão é `http://10.0.2.2:8080`.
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
npx expo lint
npx expo export --platform android
```

## Identidade

| Token | Cor | Uso |
| --- | --- | --- |
| `fundo` | `#FBF8F1` | Papel de cupom fiscal |
| `tinta` | `#1D1B16` | Textos |
| `laser` | `#E0442F` | Cor da marca: o laser do leitor de código de barras |
| `estrela` | `#F2A93B` | Estrelas e barras de nota |
