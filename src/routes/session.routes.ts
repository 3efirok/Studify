import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  finishSessionController,
  getSessionController,
  listSessionsController,
  markCardProgressController,
  recordAnswerController,
  startSessionController,
  submitFlashTestAnswerController,
  submitTestAnswerController,
  getTestResultController,
} from '../controllers/session.controller';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/decks/{deckId}/sessions:
 *   post:
 *     summary: Start a study session for a deck
 *     tags:
 *       - Sessions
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
 *               - mode
 *             properties:
 *               mode:
 *                 type: string
 *                 enum: [CARD, TEST, TEST_FLASH]
 *               shareCode:
 *                 type: string
 *               onlyUnknown:
 *                 type: boolean
 *               optionsCount:
 *                 type: integer
 *                 minimum: 2
 *                 maximum: 8
 *           examples:
 *             cardOwner:
 *               summary: CARD for owner
 *               value:
 *                 mode: CARD
 *             cardSharedUnknown:
 *               summary: CARD only unknown via shareCode
 *               value:
 *                 mode: CARD
 *                 onlyUnknown: true
 *                 shareCode: abcd1234
 *             testShared:
 *               summary: TEST via shareCode
 *               value:
 *                 mode: TEST
 *                 shareCode: abcd1234
 *     responses:
 *       201:
 *         description: Session started
 */
router.post('/api/decks/:deckId/sessions', startSessionController);

/**
 * @openapi
 * /api/sessions:
 *   get:
 *     summary: List sessions for current user
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: deckId
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of sessions
 */
router.get('/api/sessions', listSessionsController);

/**
 * @openapi
 * /api/sessions/{sessionId}:
 *   get:
 *     summary: Get session with answers
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Session details
 */
router.get('/api/sessions/:sessionId', getSessionController);

/**
 * @openapi
 * /api/sessions/{sessionId}/answers:
 *   post:
 *     summary: Record an answer inside session
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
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
 *               - cardId
 *               - isCorrect
 *             properties:
 *               cardId:
 *                 type: integer
 *               isCorrect:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Answer stored
 */
router.post('/api/sessions/:sessionId/answers', recordAnswerController);

/**
 * @openapi
 * /api/sessions/{sessionId}/card-mark:
 *   post:
 *     summary: Mark card as known/unknown (CARD mode)
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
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
 *               - cardId
 *               - known
 *             properties:
 *               cardId:
 *                 type: integer
 *               known:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Progress saved
 *         content:
 *           application/json:
 *             example:
 *               progress:
 *                 id: 1
 *                 userId: 1
 *                 cardId: 10
 *                 known: true
 *               nextCard:
 *                 id: 11
 *                 question: "Next question?"
 *                 answer: "Next answer"
 *               finished: false
 */
router.post('/api/sessions/:sessionId/card-mark', markCardProgressController);

/**
 * @openapi
 * /api/sessions/{sessionId}/test-answers:
 *   post:
 *     summary: Submit test answer (TEST mode)
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             oneOf:
 *               - type: object
 *                 required: [questionId, selectedOptionId]
 *                 properties:
 *                   questionId:
 *                     type: integer
 *                   selectedOptionId:
 *                     type: integer
 *               - type: object
 *                 required: [questionId, selectedOptionIds]
 *                 properties:
 *                   questionId:
 *                     type: integer
 *                   selectedOptionIds:
 *                     type: array
 *                     items:
 *                       type: integer
 *               - type: object
 *                 required: [questionId, answerText]
 *                 properties:
 *                   questionId:
 *                     type: integer
 *                   answerText:
 *                     type: string
 *           examples:
 *             single:
 *               summary: Single choice answer
 *               value:
 *                 questionId: 10
 *                 selectedOptionId: 101
 *             multi:
 *               summary: Multiple choice answer
 *               value:
 *                 questionId: 11
 *                 selectedOptionIds: [201, 203]
 *             text:
 *               summary: Text answer
 *               value:
 *                 questionId: 12
 *                 answerText: "my answer"
 *     responses:
 *       201:
 *         description: Test answer stored
 *         content:
 *           application/json:
 *             example:
 *               answer:
 *                 id: 1
 *                 sessionId: 5
 *                 questionId: 10
 *                 isCorrect: true
 *               nextQuestion:
 *                 id: 11
 *                 title: "Next"
 *                 prompt: "Next Q?"
 *                 type: TEST_SINGLE
 *                 options:
 *                   - id: 100
 *                     questionId: 11
 *                     text: "Option A"
 *                   - id: 101
 *                     questionId: 11
 *                     text: "Option B"
 *               finished: false
 *               stats:
 *                 totalAnswered: 1
 *                 correctCount: 1
 *                 progressPercent: 20
 */
router.post('/api/sessions/:sessionId/test-answers', submitTestAnswerController);

/**
 * @openapi
 * /api/sessions/{sessionId}/flash-answers:
 *   post:
 *     summary: Submit flash test answer (TEST_FLASH mode)
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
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
 *               - cardId
 *             properties:
 *               cardId:
 *                 type: integer
 *               selectedIndex:
 *                 type: integer
 *               selectedOptionText:
 *                 type: string
 *           examples:
 *             byIndex:
 *               summary: Select by index
 *               value:
 *                 cardId: 10
 *                 selectedIndex: 2
 *             byText:
 *               summary: Select by text
 *               value:
 *                 cardId: 10
 *                 selectedOptionText: "Option A"
 *     responses:
 *       201:
 *         description: Flash answer stored
 *         content:
 *           application/json:
 *             example:
 *               answered:
 *                 cardId: 10
 *                 isCorrect: true
 *               nextQuestion:
 *                 kind: FLASH
 *                 cardId: 11
 *                 prompt: "Next?"
 *                 options: ["A","B","C"]
 *               finished: false
 *               stats:
 *                 totalAnswered: 1
 *                 correctCount: 1
 *                 progressPercent: 20
 */
router.post('/api/sessions/:sessionId/flash-answers', submitFlashTestAnswerController);

/**
 * @openapi
 * /api/sessions/{sessionId}/finish:
 *   post:
 *     summary: Finish a session
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Finished session with stats
 */
router.post('/api/sessions/:sessionId/finish', finishSessionController);

/**
 * @openapi
 * /api/sessions/{sessionId}/result:
 *   get:
 *     summary: Get test session result with answers
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Session result
 */
router.get('/api/sessions/:sessionId/result', getTestResultController);

export default router;
