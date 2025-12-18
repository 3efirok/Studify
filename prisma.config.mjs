import { defineConfig } from 'prisma/config';
import dotenv from 'dotenv';

dotenv.config();

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error('DATABASE_URL is required for Prisma config');
}

export default defineConfig({
  datasource: {
    provider: 'postgresql',
    url,
  },
});
