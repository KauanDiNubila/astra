# ADR 0016: Conta nova só por login social

- Status: Aceito
- Data: 2026-12-19

## Contexto

O cadastro por e-mail e senha não confirmava o e-mail. O login com Google ou GitHub vincula pelo e-mail a qualquer conta existente. Quem cadastrava o e-mail de outra pessoa com uma senha própria mantinha acesso à conta depois que a vítima entrasse pelo provedor.

O Google e o GitHub só vinculam com e-mail verificado (PR #130), então o risco restante vinha do cadastro por senha.

## Decisão

- **Conta nova nasce só pelo login com Google ou GitHub.** Sai `POST /auth/register`, junto com `RegisterUserUseCase`, `RegisterUserService`, `RegisterUserCommand` e a tela de cadastro. `/register` no front redireciona para `/login`.
- **Contas com senha continuam entrando**, assim como login, "esqueci a senha" e troca de senha.
- **Ao vincular um provedor a uma conta que tem senha, a senha é apagada** e os refresh tokens são revogados (`OAuthLogInService`, `User.removePassword`, PR #165, já em `main`). Esta decisão só fecha a entrada: sem cadastro por senha, não nasce conta nova exposta a isso.
- Os testes de integração criam usuários com senha por `POST /auth/test-support/register`, um controller que existe só em `src/test`.

## Consequências

- Com o PR #165, as contas antigas já se protegem no primeiro login social; com este ADR, não nascem contas novas com o problema.
- Conta antiga que já tinha um provedor vinculado não é alterada: a senha só é apagada na primeira vinculação.
- Os scripts de `frontend/perf` passaram a inserir os usuários direto no Postgres do `compose.yaml` (`docker compose exec postgres psql`), com a senha de teste já cifrada.
- Quando quase ninguém usar a senha, dá para remover login, recuperação e troca de senha, e a coluna `password_hash`. Vale um ADR novo.

## Referências

- ADR 0009: regra de negócio fica na entidade (`User.dropPassword`) e o caso de uso só orquestra.
