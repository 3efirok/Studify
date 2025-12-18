import { NextFunction, Request, Response } from 'express';
import { StudySessionType } from '@prisma/client';
import {
  finishSession,
  getSession,
  getTestResult,
  listSessions,
  markCardProgress,
  recordAnswer,
  startSession,
  submitFlashTestAnswer,
  submitTestAnswer,
} from '../services/session.service';
import { createHttpError } from '../utils/httpError';

export async function startSessionController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.deckId);
    if (!Number.isFinite(deckId)) {
      return next(createHttpError('Invalid deck id', 400));
    }

    const { mode, shareCode, onlyUnknown, optionsCount } = req.body;
    if (shareCode && typeof shareCode !== 'string') {
      return next(createHttpError('Invalid shareCode', 400));
    }
    if (onlyUnknown !== undefined && typeof onlyUnknown !== 'boolean') {
      return next(createHttpError('onlyUnknown must be boolean', 400));
    }
    if (optionsCount !== undefined && !Number.isFinite(Number(optionsCount))) {
      return next(createHttpError('optionsCount must be a number', 400));
    }

    if (
      mode !== StudySessionType.CARD &&
      mode !== StudySessionType.TEST &&
      mode !== StudySessionType.TEST_FLASH
    ) {
      return next(createHttpError('mode must be CARD, TEST or TEST_FLASH', 400));
    }

    const session = await startSession(
      userId,
      deckId,
      mode,
      shareCode,
      onlyUnknown,
      optionsCount !== undefined ? Number(optionsCount) : undefined
    );
    res.status(201).json(session);
  } catch (error) {
    if (error instanceof Error && error.message === 'Deck not found') {
      return next(createHttpError('Deck not found', 404));
    }
    if (error instanceof Error && error.message === 'Deck has no cards') {
      return next(createHttpError('Deck has no cards', 400));
    }
    if (error instanceof Error && error.message === 'Deck has no questions') {
      return next(createHttpError('Deck has no questions', 400));
    }
    if (error instanceof Error && error.message === 'Need at least 2 cards') {
      return next(createHttpError('Need at least 2 cards', 400));
    }
    if (error instanceof Error && error.message === 'No unknown cards') {
      return next(createHttpError('No unknown cards', 400));
    }
    next(error);
  }
}

export async function recordAnswerController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const sessionId = Number(req.params.sessionId);
    if (!Number.isFinite(sessionId)) {
      return next(createHttpError('Invalid session id', 400));
    }

    const { cardId, isCorrect } = req.body;

    if (!Number.isFinite(Number(cardId))) {
      return next(createHttpError('cardId must be a number', 400));
    }

    if (typeof isCorrect !== 'boolean') {
      return next(createHttpError('isCorrect must be boolean', 400));
    }

    const result = await recordAnswer(userId, sessionId, Number(cardId), isCorrect);
    res.status(201).json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'Session not found') {
      return next(createHttpError('Session not found', 404));
    }
    if (error instanceof Error && error.message === 'Session already finished') {
      return next(createHttpError('Session already finished', 400));
    }
    if (error instanceof Error && error.message === 'Card not found') {
      return next(createHttpError('Card not found for this session', 404));
    }
    next(error);
  }
}

export async function finishSessionController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const sessionId = Number(req.params.sessionId);
    if (!Number.isFinite(sessionId)) {
      return next(createHttpError('Invalid session id', 400));
    }

    const session = await finishSession(userId, sessionId);
    res.json(session);
  } catch (error) {
    if (error instanceof Error && error.message === 'Session not found') {
      return next(createHttpError('Session not found', 404));
    }
    if (error instanceof Error && error.message === 'Session already finished') {
      return next(createHttpError('Session already finished', 400));
    }
    next(error);
  }
}

export async function markCardProgressController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const sessionId = Number(req.params.sessionId);
    if (!Number.isFinite(sessionId)) {
      return next(createHttpError('Invalid session id', 400));
    }

    const { cardId, known } = req.body;
    if (!Number.isFinite(Number(cardId))) {
      return next(createHttpError('cardId must be a number', 400));
    }
    if (typeof known !== 'boolean') {
      return next(createHttpError('known must be boolean', 400));
    }

    const result = await markCardProgress(userId, sessionId, Number(cardId), known);
    res.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'Session not found') {
      return next(createHttpError('Session not found', 404));
    }
    if (error instanceof Error && error.message === 'Session is not CARD mode') {
      return next(createHttpError('Session is not CARD mode', 400));
    }
    if (error instanceof Error && error.message === 'Session already finished') {
      return next(createHttpError('Session already finished', 400));
    }
    if (error instanceof Error && error.message === 'Card not found') {
      return next(createHttpError('Card not found', 404));
    }
    next(error);
  }
}

export async function submitTestAnswerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const sessionId = Number(req.params.sessionId);
    if (!Number.isFinite(sessionId)) {
      return next(createHttpError('Invalid session id', 400));
    }

    const { questionId, selectedOptionId, selectedOptionIds, answerText } = req.body;
    if (!Number.isFinite(Number(questionId))) {
      return next(createHttpError('questionId must be a number', 400));
    }

    const result = await submitTestAnswer(userId, sessionId, {
      questionId: Number(questionId),
      selectedOptionId: Number.isFinite(Number(selectedOptionId))
        ? Number(selectedOptionId)
        : undefined,
      selectedOptionIds: Array.isArray(selectedOptionIds)
        ? selectedOptionIds.map((v: unknown) => Number(v))
        : undefined,
      answerText,
    });

    res.status(201).json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'Session not found') {
      return next(createHttpError('Session not found', 404));
    }
    if (error instanceof Error && error.message === 'Session already finished') {
      return next(createHttpError('Session already finished', 400));
    }
    if (error instanceof Error && error.message === 'Session is not TEST mode') {
      return next(createHttpError('Session is not TEST mode', 400));
    }
    if (error instanceof Error && error.message === 'Question not found') {
      return next(createHttpError('Question not found', 404));
    }
    if (error instanceof Error && error.message === 'Option not found') {
      return next(createHttpError('Option not found', 404));
    }
    if (error instanceof Error && error.message === 'Question is not the current step') {
      return next(createHttpError('Question is not the current step', 400));
    }
    if (
      error instanceof Error &&
      (error.message === 'selectedOptionId is required' ||
        error.message === 'selectedOptionIds is required' ||
        error.message === 'selectedOptionIds must be numbers' ||
        error.message === 'answerText is required' ||
        error.message === 'Unsupported question type')
    ) {
      return next(createHttpError(error.message, 400));
    }

    next(error);
  }
}

export async function submitFlashTestAnswerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const sessionId = Number(req.params.sessionId);
    if (!Number.isFinite(sessionId)) {
      return next(createHttpError('Invalid session id', 400));
    }

    const { cardId, selectedIndex, selectedOptionText } = req.body;
    if (!Number.isFinite(Number(cardId))) {
      return next(createHttpError('cardId must be a number', 400));
    }

    const result = await submitFlashTestAnswer(userId, sessionId, {
      cardId: Number(cardId),
      selectedIndex: Number.isFinite(Number(selectedIndex)) ? Number(selectedIndex) : undefined,
      selectedOptionText:
        typeof selectedOptionText === 'string' ? selectedOptionText : undefined,
    });

    res.status(201).json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'Session not found') {
      return next(createHttpError('Session not found', 404));
    }
    if (error instanceof Error && error.message === 'Session already finished') {
      return next(createHttpError('Session already finished', 400));
    }
    if (error instanceof Error && error.message === 'Session is not TEST_FLASH mode') {
      return next(createHttpError('Session is not TEST_FLASH mode', 400));
    }
    if (error instanceof Error && error.message === 'Question not found') {
      return next(createHttpError('Question not found', 404));
    }
    if (error instanceof Error && error.message === 'Question is not the current step') {
      return next(createHttpError('Question is not the current step', 400));
    }
    if (
      error instanceof Error &&
      (error.message === 'Selected option not valid' || error.message === 'Question already answered')
    ) {
      return next(createHttpError(error.message, 400));
    }
    next(error);
  }
}

export async function getTestResultController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const sessionId = Number(req.params.sessionId);
    if (!Number.isFinite(sessionId)) {
      return next(createHttpError('Invalid session id', 400));
    }

    const result = await getTestResult(userId, sessionId);
    res.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'Session not found') {
      return next(createHttpError('Session not found', 404));
    }
    if (error instanceof Error && error.message === 'Session is not TEST mode') {
      return next(createHttpError('Session is not TEST mode', 400));
    }
    next(error);
  }
}

export async function getSessionController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const sessionId = Number(req.params.sessionId);
    if (!Number.isFinite(sessionId)) {
      return next(createHttpError('Invalid session id', 400));
    }

    const session = await getSession(userId, sessionId);
    res.json(session);
  } catch (error) {
    if (error instanceof Error && error.message === 'Session not found') {
      return next(createHttpError('Session not found', 404));
    }
    next(error);
  }
}

export async function listSessionsController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckIdParam = req.query.deckId;
    const deckId = deckIdParam ? Number(deckIdParam) : undefined;

    if (deckIdParam && !Number.isFinite(deckId)) {
      return next(createHttpError('deckId must be a number', 400));
    }

    const sessions = await listSessions(userId, deckId);
    res.json(sessions);
  } catch (error) {
    next(error);
  }
}
