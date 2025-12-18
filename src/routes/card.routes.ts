import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  createCardController,
  deleteCardController,
  getCardsForDeckController,
  updateCardController,
} from '../controllers/card.controller';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/decks/{deckId}/cards:
 *   post:
 *     summary: Create a card
 *     tags:
 *       - Cards
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deckId
 *         schema:
 *           type: integer
 *         required: true
 *       - in: query
 *         name: shareCode
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - question
 *               - answer
 *             properties:
 *               question:
 *                 type: string
 *               answer:
 *                 type: string
 *     responses:
 *       201:
 *         description: Card created
 */
router.post('/api/decks/:deckId/cards', createCardController);

/**
 * @openapi
 * /api/decks/{deckId}/cards:
 *   get:
 *     summary: List cards for deck
 *     tags:
 *       - Cards
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deckId
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: List of cards
 */
router.get('/api/decks/:deckId/cards', getCardsForDeckController);

/**
 * @openapi
 * /api/decks/{deckId}/cards/{cardId}:
 *   patch:
 *     summary: Update a card
 *     tags:
 *       - Cards
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deckId
 *         schema:
 *           type: integer
 *         required: true
 *       - in: path
 *         name: cardId
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               question:
 *                 type: string
 *               answer:
 *                 type: string
 *     responses:
 *       200:
 *         description: Updated card
 */
router.patch('/api/decks/:deckId/cards/:cardId', updateCardController);

/**
 * @openapi
 * /api/decks/{deckId}/cards/{cardId}:
 *   delete:
 *     summary: Delete a card
 *     tags:
 *       - Cards
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deckId
 *         schema:
 *           type: integer
 *         required: true
 *       - in: path
 *         name: cardId
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       204:
 *         description: Deleted
 */
router.delete('/api/decks/:deckId/cards/:cardId', deleteCardController);

export default router;
