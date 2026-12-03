# Achados e Perdidos

API REST de achados e perdidos para o campus. Quem acha um item cadastra uma descrição pública e
um **detalhe secreto** que só o dono de verdade saberia. Quem reivindica o item precisa descrever
esse detalhe, e quem achou aprova ou recusa.

Stack: Node.js, Express 5, PostgreSQL (Docker), Firebase Authentication, JWT.

## Como funciona a autenticação

0. Quem ainda não tem conta usa `POST /auth/cadastro` com `{ "email": "...", "senha": "..." }`. A
   API cria a conta no **Firebase**, salva o usuário na tabela `usuarios` e já devolve o token. A
   senha fica só no Firebase: o nosso banco nunca guarda senha.
1. `POST /auth/login` com `{ "email": "...", "senha": "..." }`.
2. A API pergunta ao **Firebase** se o email e a senha estão certos. Se estiverem, devolve **o
   nosso JWT** (válido por 1 hora). No primeiro login o usuário é salvo na tabela `usuarios`.
3. Todas as outras rotas exigem `Authorization: Bearer <nosso JWT>`. O middleware `exigirLogin`
   valida o token e busca o usuário no banco.

O token só diz **quem** é a pessoa. O que ela **pode** fazer (ex.: ser admin) vem sempre do banco,
porque um token pode ter sido alterado no front-end.

## Permissões

As verificações ficam em middlewares (`src/middlewares/permissoes.js`) que rodam **antes** do
controller. Se a pessoa não pode, a requisição para ali com 403.

| Middleware          | Regra                                                       |
| ------------------- | ----------------------------------------------------------- |
| `exigirLogin`       | Tem JWT válido e o usuário existe no banco                  |
| `exigirDonoOuAdmin` | É quem achou o item **ou** é admin (editar e apagar item)   |
| `exigirDonoDoItem`  | É quem achou o item (ver as reivindicações)                 |
| `podeReivindicar`   | Não é quem achou e o item ainda está `aberto`               |
| `podeDecidir`       | É quem achou o item e a reivindicação ainda está `pendente` |

O admin **já nasce cadastrado no banco** pelo `db/seed.sql`. Ninguém vira admin pela API.

## Rodando localmente

Requisitos: Node 20.6+, Docker com Compose.

```bash
cp .env.example .env        # preencha FIREBASE_API_KEY e JWT_SECRET
docker compose up -d        # Postgres na porta 5433, tabelas criadas pelo db/init.sql
npm install
npm run seed                # cadastra o admin (edite o UID em db/seed.sql antes)
npm run dev                 # API e tela em http://localhost:3000
```

O `db/init.sql` só roda quando o banco é criado pela primeira vez. Se ele mudar, recrie o banco
(isso apaga os dados locais): `docker compose down -v && docker compose up -d`.

Para ver as tabelas: `docker compose exec db psql -U app -d achados_perdidos -c '\dt'`.

A `FIREBASE_API_KEY` é a **Chave de API da Web**, em Configurações do projeto no console do
Firebase. As contas são criadas pela tela (botão "Criar conta") ou pelo `POST /auth/cadastro`.
Para isso funcionar, o login por **E-mail/senha** precisa estar ativado no console, em
Authentication > Método de login.

## Rotas

| Método | Caminho                     | Quem                          | O quê                                                          |
| ------ | --------------------------- | ----------------------------- | -------------------------------------------------------------- |
| POST   | `/auth/cadastro`            | qualquer um                   | `{ email, senha }` → `{ token }` (cria a conta)                |
| POST   | `/auth/login`               | qualquer um                   | `{ email, senha }` → `{ token }`                               |
| GET    | `/itens?status=aberto`      | logado                        | Lista itens (`status` opcional: `aberto`/`devolvido`)          |
| GET    | `/itens/:id`                | logado                        | Um item (nunca mostra o detalhe secreto)                       |
| POST   | `/itens`                    | logado                        | `{ titulo, local, detalheSecreto, descricao?, encontradoEm? }` |
| PUT    | `/itens/:id`                | quem achou ou admin           | Mesmo corpo do POST                                            |
| DELETE | `/itens/:id`                | quem achou ou admin           | Apaga o item e suas reivindicações                             |
| POST   | `/itens/:id/reivindicacoes` | qualquer um, menos quem achou | `{ resposta, contato? }`                                       |
| GET    | `/itens/:id/reivindicacoes` | quem achou                    | Reivindicações + detalhe secreto, para comparar                |
| PATCH  | `/reivindicacoes/:id`       | quem achou                    | `{ status: "aprovada" \| "recusada" }`                         |
| GET    | `/reivindicacoes/minhas`    | logado                        | Minhas reivindicações e o status delas                         |

Aprovar uma reivindicação marca o item como `devolvido` e recusa as outras pendentes, tudo numa
única transação.

## Testar no Bruno

A pasta `bruno/` é uma coleção pronta. No Bruno: **Open Collection** → escolha a pasta `bruno/` →
no canto de cima à direita, escolha o ambiente **VPS** (https://achados.planeit.app) ou **Local**
(http://localhost:3000).

1. Em `1 Conta/Login`, troque o email e a senha no corpo e envie. O token fica guardado sozinho.
2. `2 Itens/Cadastrar item` guarda o id do item novo. Buscar, Editar e Apagar usam esse id.
3. Para reivindicar, entre com **outra conta** (quem achou não pode reivindicar o próprio item) e
   envie `3 Reivindicacoes/Reivindicar item`.
4. Entre de novo com a conta de quem achou para ver as reivindicações e aprovar ou recusar.
5. `4 Erros esperados` mostra a API recusando: sem token (401), dado faltando (400) etc.

`Criar conta` cria uma conta de verdade no Firebase. Troque o email antes de enviar.
