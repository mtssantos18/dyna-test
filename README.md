# Products API

API simples de CRUD de produtos com Node.js, TypeScript, Express e PostgreSQL.

## Rodar localmente

1. Instale Node.js 20 ou superior.
2. Copie `.env.example` para `.env` e preencha `DATABASE_URL` com a URL do PostgreSQL.
3. Rode `npm install`, depois `npm run migrate` para aplicar as migrations e `npm run dev` para iniciar.
4. A API inicia em `http://localhost:3000` (ou na porta definida em `PORT`).

## Rotas

- `GET /products` — lista os produtos
- `GET /products/:id` — busca um produto
- `POST /products` — cria um produto
- `PUT /products/:id` — substitui os campos do produto
- `PATCH /products/:id` — atualiza campos enviados
- `DELETE /products/:id` — remove um produto

Exemplo de corpo para criar/atualizar:

```json
{
  "name": "Caneca",
  "description": "Caneca azul",
  "price": 29.9,
  "stock": 10
}
```

## Render e Neon

- Crie um banco no Neon e copie a connection string (com SSL).
- No Render, crie um **Web Service** conectado ao repositório.
- Build Command: `npm install && npm run build`
- Start Command: `npm start` (aplica migrations pendentes antes de iniciar a API).
- Adicione `DATABASE_URL` com a connection string pooled do Neon. Opcionalmente, defina `DIRECT_URL` com a connection string direta para as migrations. O Render fornece `PORT` automaticamente.

CORS está aberto para facilitar testes. Não use essa configuração sem restrições em produção.
