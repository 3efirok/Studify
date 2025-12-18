import { NextFunction, Request, Response } from 'express';
import {
  copyDeckFromShareCode,
  createDeck,
  deleteDeck,
  ensureShareCode,
  getDeckById,
  getSharedDeckFull,
  getUserDecks,
  updateDeck,
} from '../services/deck.service';
import { createHttpError } from '../utils/httpError';

export async function createDeckController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    const { title, description } = req.body;

    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    if (!title || typeof title !== 'string') {
      return next(createHttpError('Title is required', 400));
    }

    const deck = await createDeck(userId, { title, description });
    res.status(201).json(deck);
  } catch (error) {
    next(error);
  }
}

export async function getMyDecks(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const decks = await getUserDecks(userId);
    res.json(decks);
  } catch (error) {
    next(error);
  }
}

export async function getDeck(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.id);

    if (!Number.isFinite(deckId)) {
      return next(createHttpError('Invalid deck id', 400));
    }

    const shareCodeQuery = req.query.shareCode;
    if (shareCodeQuery && typeof shareCodeQuery !== 'string') {
      return next(createHttpError('Invalid shareCode', 400));
    }

    const deck = await getDeckById(userId, deckId, shareCodeQuery);
    res.json(deck);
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

export async function updateDeckController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.id);
    if (!Number.isFinite(deckId)) {
      return next(createHttpError('Invalid deck id', 400));
    }

    const { title, description } = req.body;
    const deck = await updateDeck(userId, deckId, { title, description });
    res.json(deck);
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

export async function deleteDeckController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.id);
    if (!Number.isFinite(deckId)) {
      return next(createHttpError('Invalid deck id', 400));
    }

    await deleteDeck(userId, deckId);
    res.status(204).send();
  } catch (error) {
    if (error instanceof Error && error.message === 'Deck not found') {
      return next(createHttpError('Deck not found', 404));
    }
    next(error);
  }
}

export async function shareDeckController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const deckId = Number(req.params.id);
    if (!Number.isFinite(deckId)) {
      return next(createHttpError('Invalid deck id', 400));
    }

    const shareCode = await ensureShareCode(userId, deckId);
    res.json({ shareCode });
  } catch (error) {
    if (error instanceof Error && error.message === 'Deck not found') {
      return next(createHttpError('Deck not found', 404));
    }
    if (error instanceof Error && error.message === 'Failed to generate share code') {
      return next(createHttpError('Failed to generate share code', 500));
    }
    if (error instanceof Error && error.message === 'Forbidden') {
      return next(createHttpError('Forbidden', 403));
    }
    next(error);
  }
}

export async function getSharedDeckController(req: Request, res: Response, next: NextFunction) {
  try {
    const { code } = req.params;
    const deck = await getSharedDeckFull(code);
    res.json(deck);
  } catch (error) {
    if (error instanceof Error && error.message === 'Shared deck not found') {
      return next(createHttpError('Shared deck not found', 404));
    }
    next(error);
  }
}

export async function copyDeckController(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(createHttpError('Unauthorized', 401));
    }

    const { shareCode } = req.body;

    if (!shareCode || typeof shareCode !== 'string') {
      return next(createHttpError('shareCode is required', 400));
    }

    const deck = await copyDeckFromShareCode(userId, shareCode);
    res.status(201).json(deck);
  } catch (error) {
    if (error instanceof Error && error.message === 'Shared deck not found') {
      return next(createHttpError('Shared deck not found', 404));
    }
    if (error instanceof Error && error.message === 'Failed to copy deck') {
      return next(createHttpError('Failed to copy deck', 500));
    }
    next(error);
  }
}
