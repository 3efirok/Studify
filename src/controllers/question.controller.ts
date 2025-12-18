import { NextFunction, Request, Response } from 'express';
import {
  createQuestion,
  deleteQuestion,
  listQuestions,
  updateQuestion,
} from '../services/question.service';
import { createHttpError } from '../utils/httpError';

export async function createQuestionController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.deckId);
    if (!Number.isFinite(deckId)) {
      return next(createHttpError('Invalid deck id', 400));
    }

    const { title, prompt, type, answerText, options } = req.body;

    if (!title || !prompt || !type) {
      return next(createHttpError('title, prompt and type are required', 400));
    }

    const question = await createQuestion(userId, deckId, {
      title,
      prompt,
      type,
      answerText,
      options,
    });
    res.status(201).json(question);
  } catch (error) {
    if (error instanceof Error && error.message === 'Deck not found') {
      return next(createHttpError('Deck not found', 404));
    }
    if (error instanceof Error && error.message === 'Forbidden') {
      return next(createHttpError('Forbidden', 403));
    }
    next(error);
  }
}

export async function listQuestionsController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.deckId);
    if (!Number.isFinite(deckId)) {
      return next(createHttpError('Invalid deck id', 400));
    }

    const shareCodeQuery = req.query.shareCode;
    if (shareCodeQuery && typeof shareCodeQuery !== 'string') {
      return next(createHttpError('Invalid shareCode', 400));
    }

    const questions = await listQuestions(userId, deckId, shareCodeQuery);
    res.json(questions);
  } catch (error) {
    if (error instanceof Error && error.message === 'Deck not found') {
      return next(createHttpError('Deck not found', 404));
    }
    if (error instanceof Error && error.message === 'Forbidden') {
      return next(createHttpError('Forbidden', 403));
    }
    next(error);
  }
}

export async function updateQuestionController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const questionId = Number(req.params.id);
    if (!Number.isFinite(questionId)) {
      return next(createHttpError('Invalid question id', 400));
    }

    const { title, prompt, type, answerText, options } = req.body;
    const question = await updateQuestion(userId, questionId, {
      title,
      prompt,
      type,
      answerText,
      options,
    });
    res.json(question);
  } catch (error) {
    if (error instanceof Error && error.message === 'Question not found') {
      return next(createHttpError('Question not found', 404));
    }
    if (error instanceof Error && error.message === 'Forbidden') {
      return next(createHttpError('Forbidden', 403));
    }
    next(error);
  }
}

export async function deleteQuestionController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const questionId = Number(req.params.id);
    if (!Number.isFinite(questionId)) {
      return next(createHttpError('Invalid question id', 400));
    }

    await deleteQuestion(userId, questionId);
    res.status(204).send();
  } catch (error) {
    if (error instanceof Error && error.message === 'Question not found') {
      return next(createHttpError('Question not found', 404));
    }
    if (error instanceof Error && error.message === 'Forbidden') {
      return next(createHttpError('Forbidden', 403));
    }
    next(error);
  }
}
