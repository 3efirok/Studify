import { Prisma, StudySessionType } from '@prisma/client';
import prisma from '../prisma/client';
import { assertDeckCanView } from './access.service';

async function getSessionForUser(sessionId: number, userId: number) {
  const session = await prisma.studySession.findUnique({ where: { id: sessionId } });
  if (!session || session.userId !== userId) {
    throw new Error('Session not found');
  }
  return session;
}

type QuestionOption = { id: number; questionId: number; text: string; isCorrect: boolean };
type QuestionWithOptions = { options: QuestionOption[] };

function maskQuestionOptions<T extends QuestionWithOptions>(
  question: T,
  isOwner: boolean
): T | (Omit<T, 'options'> & { options: Array<Pick<QuestionOption, 'id' | 'questionId' | 'text'>> }) {
  if (isOwner) return question;
  const { options, ...rest } = question;
  return {
    ...(rest as Omit<T, 'options'>),
    options: options.map((opt) => ({
      id: opt.id,
      questionId: opt.questionId,
      text: opt.text,
    })),
  };
}

async function getNextCard(
  deckId: number,
  sessionId: number,
  userId: number,
  onlyUnknown: boolean
) {
  return prisma.card.findFirst({
    where: {
      deckId,
      answers: { none: { sessionId } },
      ...(onlyUnknown
        ? {
            OR: [
              { progresses: { none: { userId } } },
              { progresses: { some: { userId, known: false } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'asc' },
  });
}

async function getNextQuestion(deckId: number, sessionId: number) {
  return prisma.question.findFirst({
    where: {
      deckId,
      testAnswers: { none: { sessionId } },
    },
    include: {
      options: {
        orderBy: { id: 'asc' },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

async function getNextPendingFlashQuestion(sessionId: number) {
  return prisma.sessionFlashQuestion.findFirst({
    where: { sessionId, flashAnswers: { none: { sessionId } } },
    orderBy: { order: 'asc' },
  });
}

function shuffleArray<T>(arr: T[]) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function ensureStringArray(jsonValue: Prisma.JsonValue): string[] {
  if (Array.isArray(jsonValue)) {
    const strs = jsonValue.map((v) => String(v));
    return strs;
  }
  return [];
}

export async function startSession(
  userId: number,
  deckId: number,
  mode: StudySessionType,
  shareCode?: string,
  onlyUnknown?: boolean,
  optionsCount?: number
) {
  const deck = await assertDeckCanView(userId, deckId, shareCode);

  if (mode === StudySessionType.CARD) {
    const onlyUnknownFlag = Boolean(onlyUnknown);
    const session = await prisma.studySession.create({
      data: {
        userId,
        deckId,
        mode,
        totalCards: onlyUnknownFlag ? -1 : undefined, // use -1 flag to indicate onlyUnknown
      },
    });

    const nextCard = await getNextCard(deckId, session.id, userId, onlyUnknownFlag);

    if (!nextCard) {
      throw new Error(onlyUnknown ? 'No unknown cards' : 'Deck has no cards');
    }

    return { session, nextCard };
  }

  if (mode === StudySessionType.TEST) {
    const session = await prisma.studySession.create({
      data: {
        userId,
        deckId,
        mode,
      },
    });

    const question = await getNextQuestion(deckId, session.id);

    if (!question) {
      throw new Error('Deck has no questions');
    }

    const nextQuestion = maskQuestionOptions(question, deck.ownerId === userId);

    return {
      session,
      nextQuestion,
    };
  }

  if (mode === StudySessionType.TEST_FLASH) {
    const cards = await prisma.card.findMany({
      where: { deckId },
      orderBy: { createdAt: 'asc' },
    });

    if (cards.length < 2) {
      throw new Error('Need at least 2 cards');
    }

    const oc = optionsCount ?? 4;
    const optionsTotal = Math.max(2, Math.min(8, oc));

    const shuffledCards = shuffleArray(cards);

    const session = await prisma.$transaction(async (tx) => {
      const createdSession = await tx.studySession.create({
        data: {
          userId,
          deckId,
          mode,
        },
      });

      const flashData = shuffledCards.map((card, index) => {
        const otherAnswers = cards
          .filter((c) => c.id !== card.id)
          .map((c) => c.answer);
        const uniqueDistractors = Array.from(new Set(otherAnswers));
        const distractors = shuffleArray(uniqueDistractors).slice(0, optionsTotal - 1);
        const options = shuffleArray([card.answer, ...distractors]);
        const correctIndex = options.findIndex((opt) => opt === card.answer);

        return {
          sessionId: createdSession.id,
          cardId: card.id,
          prompt: card.question,
          options: options as Prisma.JsonValue,
          correctIndex,
          order: index,
        };
      });

      if (flashData.length > 0) {
        await tx.sessionFlashQuestion.createMany({
          data: flashData,
        });
      }

      return createdSession;
    });

    const nextFlash = await getNextPendingFlashQuestion(session.id);
    if (!nextFlash) {
      throw new Error('Deck has no cards');
    }

    return {
      session,
      nextQuestion: {
        kind: 'FLASH',
        cardId: nextFlash.cardId,
        prompt: nextFlash.prompt,
        options: ensureStringArray(nextFlash.options),
      },
    };
  }

  throw new Error('Unsupported session mode');
}

export async function recordAnswer(
  userId: number,
  sessionId: number,
  cardId: number,
  isCorrect: boolean
) {
  const session = await getSessionForUser(sessionId, userId);

  if (session.finishedAt) {
    throw new Error('Session already finished');
  }

  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card || card.deckId !== session.deckId) {
    throw new Error('Card not found');
  }

  const answer = await prisma.studyAnswer.create({
    data: {
      sessionId,
      cardId,
      isCorrect,
    },
  });

  const [totalCards, correctCount] = await prisma.$transaction([
    prisma.studyAnswer.count({ where: { sessionId } }),
    prisma.studyAnswer.count({ where: { sessionId, isCorrect: true } }),
  ]);

  return {
    answer,
    stats: {
      totalCards,
      correctCount,
    },
  };
}

export async function markCardProgress(
  userId: number,
  sessionId: number,
  cardId: number,
  known: boolean
) {
  const session = await getSessionForUser(sessionId, userId);

  if (session.mode !== StudySessionType.CARD) {
    throw new Error('Session is not CARD mode');
  }

  if (session.finishedAt) {
    throw new Error('Session already finished');
  }

  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card || card.deckId !== session.deckId) {
    throw new Error('Card not found');
  }

  const progress = await prisma.cardProgress.upsert({
    where: { userId_cardId: { userId, cardId } },
    update: { known },
    create: { userId, cardId, known },
  });

  const existingAnswer = await prisma.studyAnswer.findFirst({
    where: { sessionId, cardId },
  });

  if (existingAnswer) {
    await prisma.studyAnswer.update({
      where: { id: existingAnswer.id },
      data: { isCorrect: known },
    });
  } else {
    await prisma.studyAnswer.create({
      data: {
        sessionId,
        cardId,
        isCorrect: known,
      },
    });
  }

  const onlyUnknown = session.totalCards === -1;
  const nextCard = await getNextCard(session.deckId, sessionId, userId, onlyUnknown);

  return {
    progress,
    nextCard,
    finished: !nextCard,
  };
}

export async function finishSession(userId: number, sessionId: number) {
  const session = await getSessionForUser(sessionId, userId);

  if (session.finishedAt) {
    throw new Error('Session already finished');
  }

  const [totalCards, correctCount] = await prisma.$transaction([
    prisma.studyAnswer.count({ where: { sessionId } }),
    prisma.studyAnswer.count({ where: { sessionId, isCorrect: true } }),
  ]);

  const finishedAt = new Date();

  const sessionWithAnswers = await prisma.studySession.update({
    where: { id: sessionId },
    data: {
      totalCards,
      correctCount,
      finishedAt,
    },
    include: {
      answers: {
        include: { card: true },
        orderBy: { answeredAt: 'asc' },
      },
    },
  });

  return sessionWithAnswers;
}

export async function getSession(userId: number, sessionId: number) {
  await getSessionForUser(sessionId, userId);

  const session = await prisma.studySession.findUnique({
    where: { id: sessionId },
    include: {
      deck: { select: { id: true, title: true } },
      answers: {
        include: {
          card: {
            select: {
              id: true,
              question: true,
              answer: true,
            },
          },
        },
        orderBy: { answeredAt: 'asc' },
      },
    },
  });

  if (!session) {
    throw new Error('Session not found');
  }

  return session;
}

export async function listSessions(userId: number, deckId?: number) {
  const sessions = await prisma.studySession.findMany({
    where: {
      userId,
      deckId,
    },
    include: {
      deck: { select: { id: true, title: true } },
    },
    orderBy: { startedAt: 'desc' },
  });

  return sessions;
}

type TestAnswerPayload = {
  questionId: number;
  selectedOptionId?: number;
  selectedOptionIds?: number[];
  answerText?: string;
};

export async function submitTestAnswer(
  userId: number,
  sessionId: number,
  payload: TestAnswerPayload
) {
  const session = await getSessionForUser(sessionId, userId);

  if (session.mode !== StudySessionType.TEST) {
    throw new Error('Session is not TEST mode');
  }

  if (session.finishedAt) {
    throw new Error('Session already finished');
  }

  const question = await prisma.question.findUnique({
    where: { id: payload.questionId },
    include: { options: true },
  });

  if (!question || question.deckId !== session.deckId) {
    throw new Error('Question not found');
  }

  const expectedQuestion = await getNextQuestion(session.deckId, sessionId);
  if (!expectedQuestion) {
    throw new Error('Session already finished');
  }
  if (expectedQuestion.id !== payload.questionId) {
    throw new Error('Question is not the current step');
  }

  let isCorrect = false;
  let selectedOptionIds: number[] | null = null;
  let answerText: string | null = null;

  if (question.type === 'TEST_SINGLE') {
    if (!Number.isFinite(payload.selectedOptionId)) {
      throw new Error('selectedOptionId is required');
    }
    const selected = payload.selectedOptionId as number;
    const option = question.options.find((o) => o.id === selected);
    if (!option) {
      throw new Error('Option not found');
    }
    const correctOption = question.options.find((o) => o.isCorrect);
    isCorrect = !!correctOption && correctOption.id === selected;
    selectedOptionIds = [selected];
  } else if (question.type === 'TEST_MULTI') {
    if (!payload.selectedOptionIds || !Array.isArray(payload.selectedOptionIds)) {
      throw new Error('selectedOptionIds is required');
    }
    const normalized = payload.selectedOptionIds.map((v) => Number(v)).filter((v) => Number.isFinite(v));
    if (normalized.length !== payload.selectedOptionIds.length) {
      throw new Error('selectedOptionIds must be numbers');
    }
    const allOptionIds = question.options.map((o) => o.id);
    const invalid = normalized.some((id) => !allOptionIds.includes(id));
    if (invalid) {
      throw new Error('Option not found');
    }
    const correctIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);
    const uniqProvided = Array.from(new Set(normalized)).sort((a, b) => a - b);
    const uniqCorrect = Array.from(new Set(correctIds)).sort((a, b) => a - b);
    isCorrect = uniqProvided.length === uniqCorrect.length && uniqProvided.every((id, idx) => id === uniqCorrect[idx]);
    selectedOptionIds = uniqProvided;
  } else if (question.type === 'TEXT') {
    if (typeof payload.answerText !== 'string') {
      throw new Error('answerText is required');
    }
    const provided = payload.answerText.trim().toLowerCase();
    const expected = (question.answerText ?? '').trim().toLowerCase();
    isCorrect = expected.length > 0 && provided === expected;
    answerText = payload.answerText;
  } else {
    throw new Error('Unsupported question type');
  }

  const answer = await prisma.testAnswer.create({
    data: {
      sessionId,
      questionId: payload.questionId,
      selectedOptionIds: (selectedOptionIds ?? undefined) as Prisma.JsonValue | undefined,
      answerText: answerText ?? undefined,
      isCorrect,
    },
  });

  const [totalAnswered, correctCount, totalQuestions, nextQuestionRaw, deckOwner] =
    await prisma.$transaction([
      prisma.testAnswer.count({ where: { sessionId } }),
      prisma.testAnswer.count({ where: { sessionId, isCorrect: true } }),
      prisma.question.count({ where: { deckId: session.deckId } }),
      getNextQuestion(session.deckId, sessionId),
      prisma.deck.findUnique({ where: { id: session.deckId }, select: { ownerId: true } }),
    ]);

  const progressPercent =
    totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0;

  const isOwner = deckOwner ? deckOwner.ownerId === session.userId : false;
  const nextQuestion = nextQuestionRaw
    ? maskQuestionOptions(nextQuestionRaw, isOwner)
    : undefined;

  return {
    answer,
    nextQuestion,
    finished: !nextQuestion,
    stats: {
      totalAnswered,
      correctCount,
      progressPercent,
    },
  };
}

type FlashAnswerPayload = {
  cardId: number;
  selectedIndex?: number;
  selectedOptionText?: string;
};

export async function submitFlashTestAnswer(
  userId: number,
  sessionId: number,
  payload: FlashAnswerPayload
) {
  const session = await getSessionForUser(sessionId, userId);

  if (session.mode !== StudySessionType.TEST_FLASH) {
    throw new Error('Session is not TEST_FLASH mode');
  }

  if (session.finishedAt) {
    throw new Error('Session already finished');
  }

  const expected = await getNextPendingFlashQuestion(sessionId);
  if (!expected) {
    throw new Error('Session already finished');
  }

  if (expected.cardId !== payload.cardId) {
    throw new Error('Question is not the current step');
  }

  const flashQuestion = await prisma.sessionFlashQuestion.findUnique({
    where: {
      sessionId_cardId: {
        sessionId,
        cardId: payload.cardId,
      },
    },
  });

  if (!flashQuestion) {
    throw new Error('Question not found');
  }

  const options = ensureStringArray(flashQuestion.options);

  let selectedIndex: number | undefined;
  if (Number.isFinite(payload.selectedIndex)) {
    selectedIndex = Number(payload.selectedIndex);
  } else if (payload.selectedOptionText !== undefined) {
    selectedIndex = options.findIndex((opt) => opt === payload.selectedOptionText);
  }

  if (!Number.isFinite(selectedIndex) || selectedIndex === -1) {
    throw new Error('Selected option not valid');
  }

  const isCorrect = selectedIndex === flashQuestion.correctIndex;

  const existing = await prisma.flashTestAnswer.findUnique({
    where: { sessionId_cardId: { sessionId, cardId: payload.cardId } },
  });

  if (existing) {
    throw new Error('Question already answered');
  }

  await prisma.flashTestAnswer.create({
    data: {
      sessionId,
      cardId: payload.cardId,
      selectedIndex,
      isCorrect,
    },
  });

  const [totalAnswered, correctCount, totalQuestions, nextPending] = await prisma.$transaction([
    prisma.flashTestAnswer.count({ where: { sessionId } }),
    prisma.flashTestAnswer.count({ where: { sessionId, isCorrect: true } }),
    prisma.sessionFlashQuestion.count({ where: { sessionId } }),
    getNextPendingFlashQuestion(sessionId),
  ]);

  const progressPercent =
    totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0;

  let finished = false;
  let nextQuestion: { kind: 'FLASH'; cardId: number; prompt: string; options: string[] } | undefined;

  if (nextPending) {
    nextQuestion = {
      kind: 'FLASH' as const,
      cardId: nextPending.cardId,
      prompt: nextPending.prompt,
      options: ensureStringArray(nextPending.options),
    };
  } else {
    finished = true;
    const finishedAt = new Date();
    await prisma.studySession.update({
      where: { id: sessionId },
      data: {
        finishedAt,
        totalCards: totalQuestions,
        correctCount,
      },
    });
  }

  return {
    answered: {
      cardId: payload.cardId,
      isCorrect,
    },
    nextQuestion,
    finished,
    stats: {
      totalAnswered,
      correctCount,
      progressPercent,
    },
  };
}

export async function getTestResult(userId: number, sessionId: number) {
  const session = await getSessionForUser(sessionId, userId);

  if (session.mode === StudySessionType.TEST) {
    const result = await prisma.studySession.findUnique({
      where: { id: sessionId },
      include: {
        testAnswers: {
          include: {
            question: {
              include: {
                options: true,
              },
            },
          },
          orderBy: { answeredAt: 'asc' },
        },
      },
    });

    if (!result) {
      throw new Error('Session not found');
    }

    const totalAnswered = result.testAnswers.length;
    const correctCount = result.testAnswers.filter((a) => a.isCorrect).length;
    const totalQuestions = await prisma.question.count({ where: { deckId: session.deckId } });
    const progressPercent =
      totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0;

    return {
      mode: session.mode,
      session: result,
      stats: {
        totalAnswered,
        correctCount,
        progressPercent,
      },
    };
  }

  if (session.mode === StudySessionType.TEST_FLASH) {
    const [questions, answers] = await Promise.all([
      prisma.sessionFlashQuestion.findMany({
        where: { sessionId },
        orderBy: { order: 'asc' },
      }),
      prisma.flashTestAnswer.findMany({
        where: { sessionId },
      }),
    ]);

    const answerMap = new Map(answers.map((a) => [a.cardId, a]));
    const items = questions.map((q) => {
      const opts = ensureStringArray(q.options);
      const answer = answerMap.get(q.cardId);
      const correctOption = q.correctIndex >= 0 && q.correctIndex < opts.length ? opts[q.correctIndex] : null;
      const selectedOption =
        answer && answer.selectedIndex >= 0 && answer.selectedIndex < opts.length
          ? opts[answer.selectedIndex]
          : null;
      return {
        cardId: q.cardId,
        prompt: q.prompt,
        options: opts,
        correctOption,
        selectedOption,
        isCorrect: answer?.isCorrect ?? false,
      };
    });

    const totalAnswered = answers.length;
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const totalQuestions = questions.length;
    const progressPercent =
      totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0;

    const deck = await prisma.deck.findUnique({
      where: { id: session.deckId },
      select: { id: true, title: true },
    });

    return {
      mode: session.mode,
      deck,
      stats: {
        totalAnswered,
        correctCount,
        progressPercent,
      },
      items,
    };
  }

  throw new Error('Session is not TEST mode');
}
