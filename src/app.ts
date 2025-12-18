// src/app.ts
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { registerRoutes } from './routes';
import { errorHandler } from './middleware/error.middleware';
import { swaggerSpec } from './config/swagger';

const app = express();

app.use(express.json());

// 1) Swagger – public, no auth
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 2) All API routes
registerRoutes(app);

// 3) Global error handler
app.use(errorHandler);

export default app;
