import { QuestionType } from '@prisma/client';
import prisma from '../prisma/client';
import { assertDeckCanView, assertDeckOwner } from './access.service';

type QuestionInput = {
  title: string;
  prompt: string;
  type: QuestionType;
  answerText?: string;
  options?: { text: string; isCorrect: boolean }[];
};

export async function createQuestion(userId: number, deckId: number, data: QuestionInput) {
  await assertDeckOwner(userId, deckId);

  const question = await prisma.$transaction(async (tx) => {
    const created = await tx.question.create({
      data: {
        deckId,
        title: data.title,
        prompt: data.prompt,
        type: data.type,
        answerText: data.answerText,
      },
    });

    if (data.options?.length) {
      await tx.questionOption.createMany({
        data: data.options.map((opt) => ({
          questionId: created.id,
          text: opt.text,
          isCorrect: opt.isCorrect,
        })),
      });
    }

    return tx.question.findUnique({
      where: { id: created.id },
      include: { options: { orderBy: { id: 'asc' } } },
    });
  });

  return question;
}

export async function listQuestions(userId: number, deckId: number, shareCode?: string) {
  const deck = await assertDeckCanView(userId, deckId, shareCode);

  const questions = await prisma.question.findMany({
    where: { deckId },
    include: {
      options: {
        orderBy: { id: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (deck.ownerId === userId) {
    return questions;
  }

  // For non-owner with shareCode: hide correctness flags
  return questions.map((q) => ({
    ...q,
    options: q.options.map((opt) => ({
      id: opt.id,
      questionId: opt.questionId,
      text: opt.text,
      // isCorrect intentionally omitted
    })),
  }));
}

export async function updateQuestion(
  userId: number,
  questionId: number,
  data: Partial<QuestionInput>
) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: { deck: true },
  });

  if (!question) {
    throw new Error('Question not found');
  }

  if (question.deck.ownerId !== userId) {
    throw new Error('Forbidden');
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.question.update({
      where: { id: questionId },
      data: {
        title: data.title ?? undefined,
        prompt: data.prompt ?? undefined,
        type: data.type ?? undefined,
        answerText: data.answerText ?? undefined,
      },
    });

    if (data.options) {
      await tx.questionOption.deleteMany({ where: { questionId } });
      if (data.options.length > 0) {
        await tx.questionOption.createMany({
          data: data.options.map((opt) => ({
            questionId,
            text: opt.text,
            isCorrect: opt.isCorrect,
          })),
        });
      }
    }

    return tx.question.findUnique({
      where: { id: questionId },
      include: { options: { orderBy: { id: 'asc' } } },
    });
  });

  return updated;
}

export async function deleteQuestion(userId: number, questionId: number) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: { deck: true },
  });

  if (!question) {
    throw new Error('Question not found');
  }

  if (question.deck.ownerId !== userId) {
    throw new Error('Forbidden');
  }

  await prisma.$transaction(async (tx) => {
    await tx.testAnswer.deleteMany({ where: { questionId } });
    await tx.questionOption.deleteMany({ where: { questionId } });
    await tx.question.delete({ where: { id: questionId } });
  });
}
