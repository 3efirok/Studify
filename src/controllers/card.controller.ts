import { NextFunction, Request, Response } from 'express';
import { createCard, deleteCard, getCardsForDeck, updateCard } from '../services/card.service';
import { createHttpError } from '../utils/httpError';

export async function createCardController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.deckId);
    if (!Number.isFinite(deckId)) {
      return next(createHttpError('Invalid deck id', 400));
    }

    const { question, answer } = req.body;

    if (!question || !answer) {
      return next(createHttpError('question and answer are required', 400));
    }

    const card = await createCard(userId, deckId, { question, answer });
    res.status(201).json(card);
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

export async function getCardsForDeckController(
  req: Request,
  res: Response,
  next: NextFunction
) {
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

    const cards = await getCardsForDeck(userId, deckId, shareCodeQuery);
    res.json(cards);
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

export async function updateCardController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.deckId);
    const cardId = Number(req.params.cardId);

    if (!Number.isFinite(deckId) || !Number.isFinite(cardId)) {
      return next(createHttpError('Invalid ids provided', 400));
    }

    const { question, answer } = req.body;
    const card = await updateCard(userId, deckId, cardId, { question, answer });
    res.json(card);
  } catch (error) {
    if (error instanceof Error && error.message === 'Deck not found') {
      return next(createHttpError('Deck not found', 404));
    }
    if (error instanceof Error && error.message === 'Card not found') {
      return next(createHttpError('Card not found', 404));
    }
    if (error instanceof Error && error.message === 'Forbidden') {
      return next(createHttpError('Forbidden', 403));
    }
    next(error);
  }
}

export async function deleteCardController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.deckId);
    const cardId = Number(req.params.cardId);

    if (!Number.isFinite(deckId) || !Number.isFinite(cardId)) {
      return next(createHttpError('Invalid ids provided', 400));
    }

    await deleteCard(userId, deckId, cardId);
    res.status(204).send();
  } catch (error) {
    if (error instanceof Error && error.message === 'Deck not found') {
      return next(createHttpError('Deck not found', 404));
    }
    if (error instanceof Error && error.message === 'Card not found') {
      return next(createHttpError('Card not found', 404));
    }
    if (error instanceof Error && error.message === 'Forbidden') {
      return next(createHttpError('Forbidden', 403));
    }
    next(error);
  }
}
