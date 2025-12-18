import dotenv from 'dotenv';

dotenv.config();

const parsedPort = process.env.PORT ? Number(process.env.PORT) : undefined;
const PORT = Number.isFinite(parsedPort) ? parsedPort : 4000;

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required');
}

const NODE_ENV = process.env.NODE_ENV;
const DATABASE_URL = process.env.DATABASE_URL;

export const env = {
  PORT,
  JWT_SECRET,
  NODE_ENV,
  DATABASE_URL,
};
