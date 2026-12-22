import { PollStatus, Prisma } from '@prisma/client';
import prisma from '../data/prismaClient';
import {
  InvalidPollOptionError,
  OpenPollExistsError,
  PollAlreadyClosedError,
  PollDestinationsError,
  PollForbiddenError,
  PollNotFoundError,
  PollNotTiedError,
  PollNotVotableError,
  PollRoundChangedError,
} from '../errors/poll';
import { Actor, PollChangeKind, publish } from '../realtime/hub';

/**
 * Group votes between a trip's destinations (Notion "Democratic Decision —
 * Voting Flow", first-demo scope): single choice, resolves when every current
 * participant has voted (or the creator / owner closes it), a tie gets one
 * runoff with only the tied options, and a tie after that is the owner's call.
 *
 * Results (counts and who voted what) are only shown to someone who has voted
 * in the current round, or once voting is over, so nobody just follows the crowd.
 */

const memberSelect = { id: true, name: true, lastName: true } as const;
const destinationSelect = { id: true, city: true, country: true, countryCode: true } as const;
const VOTING: PollStatus[] = ['OPEN', 'RUNOFF'];
const UNDECIDED: PollStatus[] = ['OPEN', 'RUNOFF', 'TIED'];
export const MAX_OPTIONS = 12;

type Tx = Prisma.TransactionClient;

// --- Helpers -----------------------------------------------------------------

async function participantIds(db: Tx | typeof prisma, tripId: number) {
  const rows = await db.tripParticipant.findMany({ where: { tripId }, select: { userId: true } });
  return rows.map((r) => r.userId);
}

async function isOwner(db: Tx | typeof prisma, tripId: number, userId: number) {
  return !!(await db.tripParticipant.findFirst({ where: { tripId, userId, role: 'OWNER' }, select: { id: true } }));
}

async function assertMember(tripId: number, userId: number) {
  const member = await prisma.tripParticipant.findFirst({ where: { tripId, userId }, select: { id: true } });
  if (!member) throw new PollForbiddenError('You are not a participant of this trip');
}

async function actor(userId: number): Promise<Actor | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true } });
  return user;
}

/** Locks the poll row for the rest of the transaction, so votes and closes on it run one at a time. */
async function lockPoll(tx: Tx, pollId: number) {
  await tx.$queryRaw`SELECT "id" FROM "Poll" WHERE "id" = ${pollId} FOR UPDATE`;
  const poll = await tx.poll.findUnique({ where: { id: pollId }, include: { options: true } });
  if (!poll) throw new PollNotFoundError();
  return poll;
}

/** Options competing in the poll's current round. */
function activeOptions<T extends { inRound: number }>(poll: { round: number; status: PollStatus }, options: T[]) {
  // In a TIED poll the finalists moved up one round; the owner picks among them.
  const round = poll.status === 'TIED' ? poll.round + 1 : poll.round;
  return options.filter((o) => o.inRound >= round);
}

type LockedPoll = Awaited<ReturnType<typeof lockPoll>>;

/**
 * Decides the poll if everyone has voted (or `force`): one leader wins, a tie in
 * round 1 opens a runoff, a tie in the runoff waits for the owner.
 * Returns what happened, or null if the poll is still waiting for votes.
 */
async function resolve(tx: Tx, poll: LockedPoll, force: boolean): Promise<PollChangeKind | null> {
  if (!VOTING.includes(poll.status)) return null;
  const members = await participantIds(tx, poll.tripId);
  const candidates = activeOptions(poll, poll.options);
  const votes = await tx.vote.findMany({
    where: { pollId: poll.id, round: poll.round, userId: { in: members } },
    select: { optionId: true, userId: true },
  });
  const everyoneVoted = members.length > 0 && members.every((id) => votes.some((v) => v.userId === id));
  if (!everyoneVoted && !force) return null;

  const counts = new Map(candidates.map((o) => [o.id, 0]));
  for (const v of votes) if (counts.has(v.optionId)) counts.set(v.optionId, counts.get(v.optionId)! + 1);
  const max = Math.max(...counts.values());
  const leaders = candidates.filter((o) => counts.get(o.id) === max);

  if (leaders.length === 1) {
    await tx.poll.update({
      where: { id: poll.id },
      data: { status: 'CLOSED', winningOptionId: leaders[0].id, decidedBy: 'GROUP', closedAt: new Date() },
    });
    return 'decided';
  }

  await tx.pollOption.updateMany({
    where: { id: { in: leaders.map((o) => o.id) } },
    data: { inRound: poll.round + 1 },
  });
  if (poll.round === 1) {
    await tx.poll.update({ where: { id: poll.id }, data: { status: 'RUNOFF', round: 2 } });
    return 'runoff';
  }
  await tx.poll.update({ where: { id: poll.id }, data: { status: 'TIED' } });
  return 'tied';
}

// --- Reading -----------------------------------------------------------------

const pollInclude = {
  createdBy: { select: memberSelect },
  options: {
    include: { destination: { select: destinationSelect }, proposedBy: { select: memberSelect } },
    orderBy: { id: 'asc' },
  },
} as const;

type PollWithOptions = Prisma.PollGetPayload<{ include: typeof pollInclude }>;

async function present(poll: PollWithOptions, userId: number) {
  const [members, owner] = await Promise.all([
    prisma.tripParticipant.findMany({ where: { tripId: poll.tripId }, select: { userId: true, role: true } }),
    isOwner(prisma, poll.tripId, userId),
  ]);
  const memberIds = members.map((m) => m.userId);
  // TIED and CLOSED polls show the tallies of their last voting round.
  const votes = await prisma.vote.findMany({
    where: { pollId: poll.id, round: poll.round, userId: { in: memberIds } },
    select: { optionId: true, user: { select: memberSelect } },
    orderBy: { createdAt: 'asc' },
  });

  const myVote = votes.find((v) => v.user.id === userId);
  const resultsVisible = !VOTING.includes(poll.status) || !!myVote;
  const competing = new Set(activeOptions(poll, poll.options).map((o) => o.id));
  const inRoundNow = new Set(poll.options.filter((o) => o.inRound >= poll.round).map((o) => o.id));

  return {
    id: poll.id,
    tripId: poll.tripId,
    title: poll.title,
    status: poll.status,
    round: poll.round,
    createdAt: poll.createdAt,
    closedAt: poll.closedAt,
    decidedBy: poll.decidedBy,
    createdBy: poll.createdBy,
    winningOptionId: poll.winningOptionId,
    myVoteOptionId: myVote?.optionId ?? null,
    resultsVisible,
    canManage: owner || poll.createdById === userId,
    isOrganizer: owner,
    progress: {
      voted: votes.length,
      total: memberIds.length,
      // Who has voted (not for what) is always visible, so the group can nudge.
      voterIds: votes.map((v) => v.user.id),
    },
    options: poll.options.map((o) => {
      const voters = votes.filter((v) => v.optionId === o.id).map((v) => v.user);
      return {
        id: o.id,
        destination: o.destination,
        proposedBy: o.proposedBy,
        /** Still in the race (current round, or the owner's choices when TIED). */
        active: competing.has(o.id),
        /** Took part in the round whose tallies are shown. */
        inRound: inRoundNow.has(o.id),
        ...(resultsVisible ? { votes: voters.length, voters } : {}),
      };
    }),
  };
}

export async function getPoll(pollId: number, userId: number) {
  const poll = await prisma.poll.findUnique({ where: { id: pollId }, include: pollInclude });
  if (!poll) throw new PollNotFoundError();
  await assertMember(poll.tripId, userId);
  return present(poll, userId);
}

/** Every poll of a trip, newest first, with enough to draw the list. */
export async function listTripPolls(tripId: number, userId: number) {
  const [polls, memberIds] = await Promise.all([
    prisma.poll.findMany({
      where: { tripId },
      orderBy: { createdAt: 'desc' },
      include: {
        winningOption: { select: { destination: { select: destinationSelect } } },
        _count: { select: { options: true } },
      },
    }),
    participantIds(prisma, tripId),
  ]);
  const votes = await prisma.vote.findMany({
    where: { pollId: { in: polls.map((p) => p.id) }, userId: { in: memberIds } },
    select: { pollId: true, userId: true, round: true },
  });
  return polls.map((p) => {
    const roundVotes = votes.filter((v) => v.pollId === p.id && v.round === p.round);
    return {
      id: p.id,
      title: p.title,
      status: p.status,
      round: p.round,
      createdAt: p.createdAt,
      closedAt: p.closedAt,
      decidedBy: p.decidedBy,
      optionCount: p._count.options,
      winner: p.winningOption?.destination ?? null,
      progress: { voted: roundVotes.length, total: memberIds.length },
      iVoted: roundVotes.some((v) => v.userId === userId),
    };
  });
}

// --- Writing -----------------------------------------------------------------

export async function createPoll(tripId: number, userId: number, title: string, destinationIds: number[]) {
  const ids = [...new Set(destinationIds)];
  if (ids.length < 2 || ids.length > MAX_OPTIONS) throw new PollDestinationsError();

  const poll = await prisma.$transaction(async (tx) => {
    // One undecided poll per trip: lock the trip so two members can't both start one.
    await tx.$queryRaw`SELECT "id" FROM "Trip" WHERE "id" = ${tripId} FOR UPDATE`;
    const open = await tx.poll.findFirst({ where: { tripId, status: { in: UNDECIDED } }, select: { id: true } });
    if (open) throw new OpenPollExistsError(open.id);

    const inTrip = await tx.tripDestination.findMany({
      where: { tripId, destinationId: { in: ids } },
      select: { destinationId: true, addedById: true },
    });
    if (inTrip.length !== ids.length) throw new PollDestinationsError();

    return tx.poll.create({
      data: {
        tripId,
        title,
        createdById: userId,
        options: {
          create: inTrip.map((d) => ({ destinationId: d.destinationId, proposedById: d.addedById })),
        },
      },
      include: pollInclude,
    });
  });

  publish(tripId, { type: 'poll', event: 'created', pollId: poll.id, actor: await actor(userId) });
  return present(poll, userId);
}

export async function vote(pollId: number, userId: number, optionId: number, round: number) {
  const { tripId, kind } = await prisma.$transaction(async (tx) => {
    const poll = await lockPoll(tx, pollId);
    const member = await tx.tripParticipant.findFirst({ where: { tripId: poll.tripId, userId }, select: { id: true } });
    if (!member) throw new PollForbiddenError('You are not a participant of this trip');
    if (!VOTING.includes(poll.status)) throw new PollNotVotableError();
    if (round !== poll.round) throw new PollRoundChangedError(poll.round);
    if (!activeOptions(poll, poll.options).some((o) => o.id === optionId)) throw new InvalidPollOptionError();

    await tx.vote.upsert({
      where: { pollId_userId_round: { pollId, userId, round: poll.round } },
      update: { optionId, createdAt: new Date() },
      create: { pollId, userId, optionId, round: poll.round },
    });
    return { tripId: poll.tripId, kind: (await resolve(tx, poll, false)) ?? ('vote' as const) };
  });

  publish(tripId, { type: 'poll', event: 'changed', pollId, actor: await actor(userId), kind });
  return getPoll(pollId, userId);
}

/** The creator or the owner ends voting now; the votes so far decide (or force a runoff). */
export async function closePoll(pollId: number, userId: number) {
  const { tripId, kind } = await prisma.$transaction(async (tx) => {
    const poll = await lockPoll(tx, pollId);
    await assertCanManage(tx, poll, userId);
    if (poll.status === 'CLOSED') throw new PollAlreadyClosedError();
    if (poll.status === 'TIED') throw new PollNotVotableError();
    return { tripId: poll.tripId, kind: (await resolve(tx, poll, true))! };
  });

  publish(tripId, { type: 'poll', event: 'changed', pollId, actor: await actor(userId), kind });
  return getPoll(pollId, userId);
}

/** Still tied after the runoff: the trip owner picks one of the finalists. */
export async function decidePoll(pollId: number, userId: number, optionId: number) {
  const tripId = await prisma.$transaction(async (tx) => {
    const poll = await lockPoll(tx, pollId);
    if (!(await isOwner(tx, poll.tripId, userId))) {
      throw new PollForbiddenError('Only the trip organiser can break the tie');
    }
    if (poll.status !== 'TIED') throw new PollNotTiedError();
    if (!activeOptions(poll, poll.options).some((o) => o.id === optionId)) {
      throw new InvalidPollOptionError('Pick one of the tied options');
    }
    await tx.poll.update({
      where: { id: pollId },
      data: { status: 'CLOSED', winningOptionId: optionId, decidedBy: 'ORGANIZER', closedAt: new Date() },
    });
    return poll.tripId;
  });

  publish(tripId, { type: 'poll', event: 'changed', pollId, actor: await actor(userId), kind: 'decided' });
  return getPoll(pollId, userId);
}

/** Cancels an undecided poll. Decided ones stay as the trip's record. */
export async function deletePoll(pollId: number, userId: number) {
  const tripId = await prisma.$transaction(async (tx) => {
    const poll = await lockPoll(tx, pollId);
    await assertCanManage(tx, poll, userId);
    if (poll.status === 'CLOSED') throw new PollAlreadyClosedError();
    await tx.poll.delete({ where: { id: pollId } });
    return poll.tripId;
  });
  publish(tripId, { type: 'poll', event: 'deleted', pollId, actor: await actor(userId) });
}

async function assertCanManage(tx: Tx, poll: LockedPoll, userId: number) {
  const member = await tx.tripParticipant.findFirst({
    where: { tripId: poll.tripId, userId },
    select: { role: true },
  });
  if (!member) throw new PollForbiddenError('You are not a participant of this trip');
  if (member.role !== 'OWNER' && poll.createdById !== userId) {
    throw new PollForbiddenError('Only whoever started the vote or the trip organiser can do this');
  }
}

/**
 * Someone left the trip (or deleted their account): their votes in undecided
 * polls stop counting, and a poll that was only waiting for them can resolve.
 */
export async function onParticipantLeft(tripId: number, userId: number | null) {
  const polls = await prisma.poll.findMany({
    where: { tripId, status: { in: VOTING } },
    select: { id: true },
  });
  for (const { id } of polls) {
    const kind = await prisma.$transaction(async (tx) => {
      const poll = await lockPoll(tx, id);
      if (userId !== null) await tx.vote.deleteMany({ where: { pollId: id, userId, round: poll.round } });
      return resolve(tx, poll, false);
    });
    publish(tripId, { type: 'poll', event: 'changed', pollId: id, actor: null, kind: kind ?? 'vote' });
  }
}
