@AGENTS.md

# App do Bipe

O visual a seguir está em `../DESIGN.md`. Telas e o que cada uma faz: `README.md` desta pasta.

## Instalação de pacotes

`npx expo install <pacote>` é o certo. Se ele falhar por rede, use `npm install <pacote>@<versão>` com a versão de `node_modules/expo/bundledNativeModules.json`. O `.npmrc` usa `legacy-peer-deps=true` porque o npm acusa conflito de peers entre pacotes do Expo.

## Padrões do código

- Valores só pelo tema (`src/theme.ts`: `cores`, `espaco`, `raio`, `texto`, `entrelinha`, `tamanho`, `fonte`). Nada de cor, fonte ou espaço literal na tela.
- Todo estilo de texto leva `fontFamily: fonte.<peso>` (nunca `fontWeight`, que não troca de arquivo de fonte). Títulos de tela e de seção: `fonte.titulo`; números e datas: `fonte.mono`.
- Seções separadas por picote: `<Secao picote titulo=... />` ou `<Picote />`.
- Peças compartilhadas em `src/components`: `ui` (Botao, Campo, Carregando, Aviso, Cartao, Chip, Secao, Abas), `cartoes` (NotaSelo, MercadoCartao, AvaliacaoCartao), `capas` (MercadoCapa, LinhaDeCapas, PilhaDeCapas, ListaCartao), `social` (Avatar, BotaoSeguir, MembroLinha, EventoLinha), `graficos` (Histograma, Barras), `Comentarios`, `ListaPaginada`, `EscolherMercado`, `PerfilTela` e `Icone` (Ionicons de `@expo/vector-icons`). Reuse antes de criar.
- Tela que carrega dados: `useFocusEffect` + `useCallback(carregar)`; enquanto carrega, `<Carregando />`; com erro, `<Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', ... }} />`; lista vazia, `<Aviso>` no `ListEmptyComponent`.
- Listas paginadas: `ListaPaginada` com `carregar(pagina)` devolvendo `Pagina<T>`.
- Toque: `Pressable` com `accessibilityRole` e opacidade 0,85 quando pressionado; alvo mínimo de 48 (`tamanho.toque`).
- Ação principal da tela fica num rodapé fixo com `Botao`.
- Chamadas à API só por `src/api/client.ts` (objeto `api`); tipos em `src/api/types.ts`, espelhando os DTOs da API.
- O lint proíbe `setState` direto dentro de `useEffect`: use `useFocusEffect` ou ajuste o estado no handler.
