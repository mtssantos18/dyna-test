import 'dotenv/config';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { Pool } from 'pg';

const app = express();
const port = Number(process.env.PORT) || 3000;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('neon.tech')
    ? { rejectUnauthorized: false }
    : undefined,
});

app.use(cors());
app.use(express.json());

type ProductInput = {
  name?: unknown;
  description?: unknown;
  price?: unknown;
  stock?: unknown;
};

function validateProduct(body: ProductInput, partial = false): string | null {
  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
      return 'name deve ser um texto não vazio.';
    }
  }
  if (body.description !== undefined && body.description !== null && typeof body.description !== 'string') {
    return 'description deve ser um texto ou null.';
  }
  if (!partial || body.price !== undefined) {
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) {
      return 'price deve ser um número maior ou igual a zero.';
    }
  }
  if (body.stock !== undefined && (!Number.isInteger(body.stock) || Number(body.stock) < 0)) {
    return 'stock deve ser um inteiro maior ou igual a zero.';
  }
  return null;
}

app.get('/', (_req, res) => res.json({ message: 'Products API is running' }));

app.get('/products', async (_req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id');
    res.json(result.rows);
  } catch (error) { next(error); }
});

app.get('/products/:id', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Produto não encontrado.' });
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

app.post('/products', async (req: Request<unknown, unknown, ProductInput>, res, next) => {
  const validationError = validateProduct(req.body);
  if (validationError) return res.status(400).json({ error: validationError });
  try {
    const { name, description = null, price, stock = 0 } = req.body;
    const result = await pool.query(
      'INSERT INTO products (name, description, price, stock) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, description, price, stock],
    );
    res.status(201).json(result.rows[0]);
  } catch (error) { next(error); }
});

app.put('/products/:id', async (req: Request<{ id: string }, unknown, ProductInput>, res, next) => {
  const validationError = validateProduct(req.body);
  if (validationError) return res.status(400).json({ error: validationError });
  try {
    const { name, description = null, price, stock = 0 } = req.body;
    const result = await pool.query(
      'UPDATE products SET name = $1, description = $2, price = $3, stock = $4, updated_at = NOW() WHERE id = $5 RETURNING *',
      [name, description, price, stock, req.params.id],
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Produto não encontrado.' });
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

app.patch('/products/:id', async (req: Request<{ id: string }, unknown, ProductInput>, res, next) => {
  const validationError = validateProduct(req.body, true);
  if (validationError) return res.status(400).json({ error: validationError });
  try {
    const { name, description, price, stock } = req.body;
    const result = await pool.query(
      `UPDATE products SET
        name = COALESCE($1, name), description = COALESCE($2, description),
        price = COALESCE($3, price), stock = COALESCE($4, stock), updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [name, description, price, stock, req.params.id],
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Produto não encontrado.' });
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

app.delete('/products/:id', async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Produto não encontrado.' });
    res.status(204).send();
  } catch (error) { next(error); }
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

async function start() {
  if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL no ambiente.');
  app.listen(port, () => console.log(`API rodando na porta ${port}`));
}

start().catch((error) => {
  console.error('Não foi possível iniciar a API:', error);
  process.exit(1);
});
