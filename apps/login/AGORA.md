# Login Agora

Fork do Login v2 do ZITADEL com um visual por site. Cada site da Agora (DUKU, DANS…) é um cliente OIDC. O login descobre o cliente do pedido e aplica o tema desse site. Fluxos, definições e textos continuam a ser os do ZITADEL.

## Onde está o código

O código da Agora está todo em `src/agora/`:

- `themes.ts`: os temas (cores e modo) e os nomes do header e do cookie.
- `themes.scss`: o que cada tema muda além das cores (fonte, títulos, botões, fundo).
- `resolve.ts`: descobre o site a partir do `requestId` (pedido OIDC → `client_id` → tema).
- `branding.ts`: põe as cores do tema por cima do branding da organização.

Fora desta pasta há só três alterações, todas marcadas com `Agora:`:

- `src/proxy.ts` define o header `x-agora-theme` e o cookie `agora-login-theme`.
- `src/app/(login)/layout.tsx` aplica `data-agora-theme`, a fonte e o `themes.scss`.
- `src/lib/zitadel.ts`: o `getBrandingSettings` passa por `withAgoraTheme`.

## Configuração

| Variável | Exemplo | O que faz |
|---|---|---|
| `AGORA_LOGIN_THEMES` | `<client id do DUKU>=duku` | Liga cada `client_id` a um tema. Para vários sites, separa os pares por vírgulas. |

Sem esta variável, o login fica com o visual do ZITADEL. As restantes variáveis são as da imagem oficial (`ZITADEL_API_URL`, token do login client…).

O `client_id` está em Projeto → Applications → app → Client ID, e muda de ambiente para ambiente.

## Novo tema

1. Em `themes.ts`, acrescenta o id a `AgoraThemeId` e as cores a `AGORA_THEMES`.
2. Em `themes.scss`, acrescenta um bloco `[data-agora-theme="<id>"]`, se for preciso.
3. Se o site usa outra fonte, carrega-a com `next/font` no `layout.tsx`.
4. Em `AGORA_LOGIN_THEMES`, acrescenta `<client id>=<id>`.

## Imagem

O workflow `.github/workflows/agora-login.yml` corre a cada push no ramo `agora-login`. Faz os testes e o build, e publica em:

- `ghcr.io/zing-developers/agora-login:<versão>-agora.<n>` (fixa)
- `ghcr.io/zing-developers/agora-login:<versão>`
- `ghcr.io/zing-developers/agora-login:latest`

O serviço do login no Railway usa uma destas tags.

## Atualizar o ZITADEL

O login e a API sobem sempre juntos, para a mesma versão.

```sh
git remote add upstream https://github.com/zitadel/zitadel.git   # uma vez
git fetch upstream --tags
git rebase --onto <nova-tag> <tag-atual> agora-login
```

Depois do rebase:

1. Muda `ZITADEL_VERSION` no workflow.
2. Corre os testes (`pnpm --filter @zitadel/login exec vitest --run`).
3. Faz `git push --force-with-lease`, porque o rebase reescreve o ramo.

Os conflitos só podem aparecer nas três alterações fora de `src/agora/`.

Não faças push para o `main`: os workflows do ZITADEL correm lá e gastam os minutos do Actions. O ramo de trabalho, e o default do repo, é o `agora-login`.
