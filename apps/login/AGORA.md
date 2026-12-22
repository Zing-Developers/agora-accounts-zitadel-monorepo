# Login Agora

Fork do Login v2 do ZITADEL com um visual por site. Base atual: `v4.22.1`. Cada site da Agora (DUKU, DANS…) é um cliente OIDC. O login descobre o cliente do pedido e aplica o tema desse site. Fluxos, definições e textos continuam a ser os do ZITADEL.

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
- `src/lib/server/zitadel.ts`: o `getBrandingSettings` passa por `withAgoraTheme`.

## Configuração

| Variável | Exemplo | O que faz |
|---|---|---|
| `AGORA_LOGIN_THEMES` | `<client id do DUKU>=duku` | Liga cada `client_id` a um tema. Para vários sites, separa os pares por vírgulas. |
| `ZITADEL_SESSION_COOKIE_SECRET` | `openssl rand -base64 32` | Assina o cookie de sessão e as provas de verificação de email, de fornecedor externo e de dispositivo. Define-a sempre, com um valor diferente em cada ambiente e pelo menos 32 caracteres. |

Sem `AGORA_LOGIN_THEMES`, o login fica com o visual do ZITADEL. As restantes variáveis são as da imagem oficial (`ZITADEL_API_URL`, token do login client…).

Em `CUSTOM_REQUEST_HEADERS` nunca se remove nem se troca o `x-zitadel-public-host`. É por ele que a API confirma que o regresso de um fornecedor externo vai para um domínio de confiança (GHSA-8cr2-7rvm-hxq5).

O `client_id` está em Projeto → Applications → app → Client ID, e muda de ambiente para ambiente.

## Novo tema

1. Em `themes.ts`, acrescenta o id a `AgoraThemeId` e, em `AGORA_THEMES`, as cores e o `wordmark`.
2. Em `themes.scss`, acrescenta um bloco `[data-agora-theme="<id>"]` com todos os tokens (o do DUKU serve de modelo) e o que o site tiver de próprio.
3. Se o site usa outra fonte, carrega-a com `next/font` no `layout.tsx`.
4. Em `AGORA_LOGIN_THEMES`, acrescenta `<client id>=<id>`.

## Deploy (Railway)

O serviço do login no Railway faz o build a partir deste repo, com a configuração do `railway.json`:

- **Dockerfile**: `apps/login/Dockerfile.agora`. Gera os pacotes proto e client, corre os testes, faz o build do Next e monta a imagem igual à oficial. Se um teste falhar, não há deploy.
- **Watch paths**: `apps/login/**`, `packages/**`, `proto/**`. Mudanças fora destas pastas não fazem deploy.
- **Healthcheck**: `/ui/v2/login/ready`.

O `.dockerignore` deixa de fora o backend Go e o build local. Os membros do workspace pnpm têm de ficar, porque o `--frozen-lockfile` precisa deles.

## Atualizar o ZITADEL

O login e a API sobem sempre juntos, para a mesma versão.

```sh
git remote add upstream https://github.com/zitadel/zitadel.git   # uma vez
git fetch upstream --tags
git fetch origin
git switch --no-track -c chore/zitadel-<nova-tag> origin/develop
git merge <nova-tag>
```

Depois do merge:

1. Vê os conflitos. Só podem aparecer nas quatro alterações fora de `src/agora/`. Fica o lado do ZITADEL, e as nossas linhas `Agora:` voltam a entrar por cima.
2. Confirma os seletores do `themes.scss`. O CSS agarra-se às classes e à estrutura dos componentes do ZITADEL, por isso uma mudança lá parte o visual sem dar conflito. Na `v4.22.1`, a página `/passkey/set` deixou de ter `<form>` e a linha de botões perdeu o estilo. Para ver o que mudou: `git diff <tag-atual> <nova-tag> -- apps/login/src/components`.
3. O código de `src/agora/` que corre no servidor importa `server-only`. `"use server"` só é permitido em `src/lib/actions/`, onde cada export é um endpoint público. O lint e o build falham se isto não for respeitado.
4. Corre os testes (`pnpm --filter @zitadel/login exec vitest --run`), o lint e o build do `Dockerfile.agora`.
5. Lê os avisos de segurança novos em https://github.com/zitadel/zitadel/security/advisories e atualiza a secção seguinte.
6. Atualiza a versão no início deste ficheiro e abre a PR para a `develop`. Faz o merge da PR com «Create a merge commit». Com squash ou rebase, o git perde a ligação à tag e a atualização seguinte volta a dar conflitos já resolvidos.

## Avisos de segurança

Estado na `v4.22.1` (22 de dezembro de 2026).

Corrigidos no login, com o código deste ramo:

| Aviso | O que era | Corrigido em |
|---|---|---|
| GHSA-84fg-x5h4-w8xv | Prova de email verificado que se podia forjar | 4.19.5 |
| GHSA-3gwf-ph53-v73c | Pedido OIDC ou SAML concluído com uma sessão sem fatores (a API tem a outra metade da correção) | 4.20.3 |
| GHSA-qqv8-37gw-ww2q | Novo autenticador sem passar o segundo fator | 4.20.5 |
| GHSA-8cr2-7rvm-hxq5 | Regresso de um fornecedor externo para um host do atacante (depende também da API) | 4.20.8 |

Estes três são do servidor. O login não os resolve: a **API do ZITADEL tem de estar na `v4.22.1` ou acima** antes de ir para o ar.

| Aviso | O que era | Corrigido em |
|---|---|---|
| GHSA-5gr8-8wfj-3rhc | Tomar o projeto de outra organização, criando um com o mesmo ID | 4.22.1 |
| GHSA-68mv-8rxc-2rrr | Tomar o utilizador de outra organização, criando um com o mesmo ID | 4.20.8 |
| GHSA-qx3g-qf45-rmvq | Chegar a administrador da instância ao criar um projeto | 4.20.8 |

Não faças push para o `main`: os workflows do ZITADEL correm lá. Este repo é público, por isso segredos, client IDs e dados de clientes nunca entram aqui.
