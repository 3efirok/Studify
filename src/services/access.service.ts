import prisma from '../prisma/client';

export async function assertDeckOwner(userId: number, deckId: number) {
  const deck = await prisma.deck.findUnique({ where: { id: deckId } });
  if (!deck) {
    throw new Error('Deck not found');
  }
  if (deck.ownerId !== userId) {
    throw new Error('Forbidden');
  }
  return deck;
}

export async function assertDeckCanView(userId: number, deckId: number, shareCode?: string) {
  const deck = await prisma.deck.findUnique({ where: { id: deckId } });

  if (!deck) {
    throw new Error('Deck not found');
  }

  if (deck.ownerId === userId) {
    return deck;
  }

  if (deck.shareCode && shareCode && deck.shareCode === shareCode) {
    return deck;
  }

  throw new Error('Deck not found');
}
