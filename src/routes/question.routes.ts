import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  createQuestionController,
  deleteQuestionController,
  listQuestionsController,
  updateQuestionController,
} from '../controllers/question.controller';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/decks/{deckId}/questions:
 *   post:
 *     summary: Create a question in deck (owner only)
 *     tags:
 *       - Questions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deckId
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - prompt
 *               - type
 *             properties:
 *               title:
 *                 type: string
 *               prompt:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [TEST_SINGLE, TEST_MULTI, TEXT]
 *               answerText:
 *                 type: string
 *               options:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [text, isCorrect]
 *                   properties:
 *                     text:
 *                       type: string
 *                     isCorrect:
 *                       type: boolean
 *           examples:
 *             single:
 *               summary: Single choice
 *               value:
 *                 title: Capital of France
 *                 prompt: Choose the capital
 *                 type: TEST_SINGLE
 *                 options:
 *                   - text: Paris
 *                     isCorrect: true
 *                   - text: Rome
 *                     isCorrect: false
 *             multi:
 *               summary: Multiple choice
 *               value:
 *                 title: Colors
 *                 prompt: Select primary colors
 *                 type: TEST_MULTI
 *                 options:
 *                   - text: Red
 *                     isCorrect: true
 *                   - text: Blue
 *                     isCorrect: true
 *                   - text: Green
 *                     isCorrect: false
 *             text:
 *               summary: Text answer
 *               value:
 *                 title: Year
 *                 prompt: What year is it?
 *                 type: TEXT
 *                 answerText: "2024"
 *     responses:
 *       201:
 *         description: Question created
 */
router.post('/api/decks/:deckId/questions', createQuestionController);

/**
 * @openapi
 * /api/decks/{deckId}/questions:
 *   get:
 *     summary: List questions for deck (owner or via shareCode)
 *     tags:
 *       - Questions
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
 *     responses:
 *       200:
 *         description: List of questions
 */
router.get('/api/decks/:deckId/questions', listQuestionsController);

/**
 * @openapi
 * /api/questions/{id}:
 *   patch:
 *     summary: Update question (owner only)
 *     tags:
 *       - Questions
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
 *               prompt:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [TEST_SINGLE, TEST_MULTI, TEXT]
 *               answerText:
 *                 type: string
 *               options:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     text:
 *                       type: string
 *                     isCorrect:
 *                       type: boolean
 *     responses:
 *       200:
 *         description: Question updated
 */
router.patch('/api/questions/:id', updateQuestionController);

/**
 * @openapi
 * /api/questions/{id}:
 *   delete:
 *     summary: Delete question (owner only)
 *     tags:
 *       - Questions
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
 */
router.delete('/api/questions/:id', deleteQuestionController);

export default router;
