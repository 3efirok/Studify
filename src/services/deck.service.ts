import crypto from 'crypto';
import prisma from '../prisma/client';
import { assertDeckCanView, assertDeckOwner } from './access.service';

export async function createDeck(
  userId: number,
  data: { title: string; description?: string }
) {
  const deck = await prisma.deck.create({
    data: {
      title: data.title,
      description: data.description,
      ownerId: userId,
    },
  });

  return deck;
}

export async function getUserDecks(userId: number) {
  const decks = await prisma.deck.findMany({
    where: { ownerId: userId },
    include: {
      _count: {
        select: { cards: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return decks;
}

export async function getDeckById(userId: number, deckId: number, shareCode?: string) {
  await assertDeckCanView(userId, deckId, shareCode);

  const deck = await prisma.deck.findUnique({
    where: { id: deckId },
    include: {
      cards: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!deck) {
    throw new Error('Deck not found');
  }

  return deck;
}

export async function updateDeck(
  userId: number,
  deckId: number,
  data: { title?: string; description?: string }
) {
  await assertDeckOwner(userId, deckId);

  const deck = await prisma.deck.update({
    where: { id: deckId },
    data: {
      title: data.title ?? undefined,
      description: data.description ?? undefined,
    },
  });

  return deck;
}

export async function deleteDeck(userId: number, deckId: number) {
  await assertDeckOwner(userId, deckId);

  await prisma.$transaction(async (tx) => {
    await tx.testAnswer.deleteMany({
      where: {
        OR: [
          { session: { deckId } },
          { question: { deckId } },
        ],
      },
    });
    await tx.studyAnswer.deleteMany({
      where: {
        session: { deckId },
      },
    });
    await tx.cardProgress.deleteMany({
      where: { card: { deckId } },
    });
    await tx.studySession.deleteMany({ where: { deckId } });
    await tx.questionOption.deleteMany({ where: { question: { deckId } } });
    await tx.question.deleteMany({ where: { deckId } });
    await tx.card.deleteMany({ where: { deckId } });
    await tx.deck.delete({ where: { id: deckId } });
  });
}

async function generateUniqueShareCode() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = crypto.randomBytes(8).toString('hex');
    const existing = await prisma.deck.findUnique({ where: { shareCode: candidate } });
    if (!existing) {
      return candidate;
    }
  }
  throw new Error('Failed to generate share code');
}

export async function ensureShareCode(userId: number, deckId: number) {
  const deck = await assertDeckOwner(userId, deckId);

  if (deck.shareCode) {
    return deck.shareCode;
  }

  const shareCode = await generateUniqueShareCode();

  const updated = await prisma.deck.update({
    where: { id: deckId },
    data: { shareCode },
  });

  return updated.shareCode as string;
}

export async function getDeckByShareCode(shareCode: string) {
  const deck = await prisma.deck.findUnique({
    where: { shareCode },
    include: {
      cards: true,
    },
  });

  if (!deck) {
    throw new Error('Shared deck not found');
  }

  return deck;
}

export async function getSharedDeckFull(shareCode: string) {
  const deck = await prisma.deck.findUnique({
    where: { shareCode },
    select: {
      id: true,
      title: true,
      description: true,
      ownerId: true,
      createdAt: true,
      cards: {
        select: {
          id: true,
          question: true,
          answer: true,
        },
        orderBy: { createdAt: 'desc' },
      },
      questions: {
        select: {
          id: true,
          title: true,
          prompt: true,
          type: true,
          options: {
            select: {
              id: true,
              text: true,
            },
            orderBy: { id: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!deck) {
    throw new Error('Shared deck not found');
  }

  return deck;
}

export async function copyDeckFromShareCode(userId: number, shareCode: string) {
  const sharedDeck = await prisma.deck.findUnique({
    where: { shareCode },
    include: {
      cards: true,
      questions: {
        include: {
          options: true,
        },
      },
    },
  });

  if (!sharedDeck) {
    throw new Error('Shared deck not found');
  }

  const copiedDeck = await prisma.$transaction(async (tx) => {
    const newDeck = await tx.deck.create({
      data: {
        title: `${sharedDeck.title} (copy)`,
        description: sharedDeck.description,
        ownerId: userId,
        shareCode: null,
      },
    });

    if (sharedDeck.cards.length > 0) {
      await tx.card.createMany({
        data: sharedDeck.cards.map((card) => ({
          deckId: newDeck.id,
          question: card.question,
          answer: card.answer,
        })),
      });
    }

    if (sharedDeck.questions.length > 0) {
      for (const question of sharedDeck.questions) {
        const createdQuestion = await tx.question.create({
          data: {
            deckId: newDeck.id,
            title: question.title,
            prompt: question.prompt,
            type: question.type,
            answerText: question.answerText,
          },
        });

        if (question.options.length > 0) {
          await tx.questionOption.createMany({
            data: question.options.map((option) => ({
              questionId: createdQuestion.id,
              text: option.text,
              isCorrect: option.isCorrect,
            })),
          });
        }
      }
    }

    return tx.deck.findUnique({
      where: { id: newDeck.id },
      include: {
        cards: true,
        questions: {
          include: {
            options: true,
          },
        },
      },
    });
  });

  if (!copiedDeck) {
    throw new Error('Failed to copy deck');
  }

  return copiedDeck;
}
