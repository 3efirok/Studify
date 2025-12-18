import prisma from '../prisma/client';
import { assertDeckCanView, assertDeckOwner } from './access.service';

export async function createCard(
  userId: number,
  deckId: number,
  data: { question: string; answer: string }
) {
  await assertDeckOwner(userId, deckId);

  const card = await prisma.card.create({
    data: {
      deckId,
      question: data.question,
      answer: data.answer,
    },
  });

  return card;
}

export async function getCardsForDeck(userId: number, deckId: number, shareCode?: string) {
  await assertDeckCanView(userId, deckId, shareCode);

  const cards = await prisma.card.findMany({
    where: { deckId },
    orderBy: { createdAt: 'desc' },
  });

  return cards;
}

export async function updateCard(
  userId: number,
  deckId: number,
  cardId: number,
  data: { question?: string; answer?: string }
) {
  await assertDeckOwner(userId, deckId);

  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card || card.deckId !== deckId) {
    throw new Error('Card not found');
  }

  const updated = await prisma.card.update({
    where: { id: cardId },
    data: {
      question: data.question ?? undefined,
      answer: data.answer ?? undefined,
    },
  });

  return updated;
}

export async function deleteCard(userId: number, deckId: number, cardId: number) {
  await assertDeckOwner(userId, deckId);

  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card || card.deckId !== deckId) {
    throw new Error('Card not found');
  }

  await prisma.$transaction(async (tx) => {
    await tx.studyAnswer.deleteMany({ where: { cardId } });
    await tx.card.delete({ where: { id: cardId } });
  });
}
