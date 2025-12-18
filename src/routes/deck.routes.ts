import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  copyDeckController,
  createDeckController,
  deleteDeckController,
  getDeck,
  getMyDecks,
  getSharedDeckController,
  shareDeckController,
  updateDeckController,
} from '../controllers/deck.controller';

const router = Router();

/**
 * @openapi
 * /api/decks/shared/{code}:
 *   get:
 *     summary: Get shared deck by share code (public)
 *     tags:
 *       - Sharing
 *     parameters:
 *       - in: path
 *         name: code
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Shared deck
 *       404:
 *         description: Not found
 */
router.get('/api/decks/shared/:code', getSharedDeckController);

router.use(authenticate);

/**
 * @openapi
 * /api/decks:
 *   post:
 *     summary: Create a deck
 *     tags:
 *       - Decks
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Deck created
 *       401:
 *         description: Unauthorized
 */
router.post('/api/decks', createDeckController);

/**
 * @openapi
 * /api/decks:
 *   get:
 *     summary: Get current user's decks
 *     tags:
 *       - Decks
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of decks
 *       401:
 *         description: Unauthorized
 */
router.get('/api/decks', getMyDecks);

/**
 * @openapi
 * /api/decks/{id}:
 *   get:
 *     summary: Get deck with cards
 *     tags:
 *       - Decks
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *       - in: query
 *         name: shareCode
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Deck data
 *       404:
 *         description: Not found
 */
router.get('/api/decks/:id', getDeck);

/**
 * @openapi
 * /api/decks/{id}:
 *   patch:
 *     summary: Update deck
 *     tags:
 *       - Decks
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Updated deck
 *       404:
 *         description: Not found
 */
router.patch('/api/decks/:id', updateDeckController);

/**
 * @openapi
 * /api/decks/{id}:
 *   delete:
 *     summary: Delete deck with cards/sessions
 *     tags:
 *       - Decks
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       204:
 *         description: Deleted
 *       404:
 *         description: Not found
 */
router.delete('/api/decks/:id', deleteDeckController);

/**
 * @openapi
 * /api/decks/{id}/share:
 *   post:
 *     summary: Generate or return share code
 *     tags:
 *       - Sharing
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Share code
 */
router.post('/api/decks/:id/share', shareDeckController);

/**
 * @openapi
 * /api/decks/copy:
 *   post:
 *     summary: Copy a deck by share code
 *     tags:
 *       - Sharing
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - shareCode
 *             properties:
 *               shareCode:
 *                 type: string
 *           examples:
 *             sample:
 *               summary: Copy deck by code
 *               value:
 *                 shareCode: abcd1234
 *     responses:
 *       201:
 *         description: Copied deck
 *       404:
 *         description: Not found
 */
router.post('/api/decks/copy', copyDeckController);

export default router;
