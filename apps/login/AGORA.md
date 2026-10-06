# Login Agora

Fork do Login v2 do ZITADEL com um visual por site. Cada site da Agora (DUKU, DANS…) é um cliente OIDC. O login descobre o cliente do pedido e aplica o tema desse site. Fluxos, definições e textos continuam a ser os do ZITADEL.

O visual segue o canvas da Conta Agora (`docs/design/conta-agora-login/` e `docs/prelaunch/02-produto-especificacao/conta-agora-login.md` no `agora-workspace`). Ficam de fora, por agora, a copy em PT-PT e as peças que pedem mais do que CSS (diálogos, mostrar palavra-passe, contadores de reenvio). A secção 3 da spec descreve essas peças.

## Onde está o código

O código da Agora está todo em `src/agora/`:

- `themes.ts`: os temas (cores e modo) e os nomes do header e do cookie.
- `themes.scss`: a camada do canvas. Primeiro vêm a moldura e os primitivos, que só leem tokens (`--bg`, `--t1`, `--mg`…). Depois vem um bloco por site com os tokens e a tipografia. Os componentes do ZITADEL não são alterados: o CSS chega-lhes pelas classes utilitárias que já têm.
- `shell.tsx`: a moldura de cada página. Em telemóvel é uma coluna com a marca e a língua no topo e as ligações (ajuda, termos, privacidade) no fundo. A partir de 640 px é a mesma coluna num cartão de 440 px. A marca é o logo da organização; sem logo, é o `wordmark` do tema.
- `resolve.ts`: descobre o site a partir do `requestId` (pedido OIDC → `client_id` → tema).
- `branding.ts`: põe as cores do tema por cima do branding da organização.

Fora desta pasta há só quatro alterações, todas marcadas com `Agora:`:

- `src/proxy.ts` define o header `x-agora-theme` e o cookie `agora-login-theme`.
- `src/app/(login)/layout.tsx`: com um site, aplica `data-agora-theme`, `lang`, a fonte e o `themes.scss`. Também lê as ligações legais da instância e monta o `AgoraShellProvider` em vez do rodapé do ZITADEL.
- `src/components/dynamic-theme.tsx`: com um site, entrega a página ao `AgoraShell`.
- `src/lib/zitadel.ts`: o `getBrandingSettings` passa por `withAgoraTheme`.

## Configuração

| Variável | Exemplo | O que faz |
|---|---|---|
| `AGORA_LOGIN_THEMES` | `<client id do DUKU>=duku` | Liga cada `client_id` a um tema. Para vários sites, separa os pares por vírgulas. |

Sem esta variável, o login fica com o visual do ZITADEL. As restantes variáveis são as da imagem oficial (`ZITADEL_API_URL`, token do login client…).

O `client_id` está em Projeto → Applications → app → Client ID, e muda de ambiente para ambiente.

## Novo tema

1. Em `themes.ts`, acrescenta o id a `AgoraThemeId` e, em `AGORA_THEMES`, as cores e o `wordmark`.
2. Em `themes.scss`, acrescenta um bloco `[data-agora-theme="<id>"]` com todos os tokens (o do DUKU serve de modelo) e o que o site tiver de próprio.
3. Se o site usa outra fonte, carrega-a com `next/font` no `layout.tsx`.
4. Em `AGORA_LOGIN_THEMES`, acrescenta `<client id>=<id>`.

## Deploy (Railway)

O serviço do login no Railway faz o build a partir deste repo, no ramo `agora-login`. A configuração está no `railway.json`:

- **Dockerfile**: `apps/login/Dockerfile.agora`. Gera os pacotes proto e client, corre os testes, faz o build do Next e monta a imagem igual à oficial. Se um teste falhar, não há deploy.
- **Watch paths**: `apps/login/**`, `packages/**`, `proto/**`. Mudanças fora destas pastas não fazem deploy.
- **Healthcheck**: `/ui/v2/login/ready`.

O `.dockerignore` deixa de fora o backend Go e o build local. Os membros do workspace pnpm têm de ficar, porque o `--frozen-lockfile` precisa deles.

## Atualizar o ZITADEL

O login e a API sobem sempre juntos, para a mesma versão.

```sh
git remote add upstream https://github.com/zitadel/zitadel.git   # uma vez
git fetch upstream --tags
git rebase --onto <nova-tag> <tag-atual> agora-login
```

Depois do rebase:

1. Corre os testes (`pnpm --filter @zitadel/login exec vitest --run`).
2. Faz `git push --force-with-lease`, porque o rebase reescreve o ramo.

Os conflitos só podem aparecer nas três alterações fora de `src/agora/`.

Não faças push para o `main`: os workflows do ZITADEL correm lá. O ramo de trabalho, e o default do repo, é o `agora-login`.
