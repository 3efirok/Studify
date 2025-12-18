import { Express } from 'express';
import authRoutes from './auth.routes';
import deckRoutes from './deck.routes';
import cardRoutes from './card.routes';
import sessionRoutes from './session.routes';
import questionRoutes from './question.routes';
import healthRoutes from './health.routes';

export function registerRoutes(app: Express) {
  app.use(authRoutes);
  app.use(deckRoutes);
  app.use(cardRoutes);
  app.use(sessionRoutes);
  app.use(questionRoutes);
  app.use(healthRoutes);
}
