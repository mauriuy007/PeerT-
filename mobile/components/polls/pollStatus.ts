import type { TFunction } from 'i18next';
import type { PollSummary } from '../../services/api';

/** One line under a poll's title: where it stands, from my point of view. */
export function pollStatusLine(t: TFunction, poll: Pick<PollSummary, 'status' | 'winner' | 'progress' | 'iVoted' | 'round'>): string {
  switch (poll.status) {
    case 'CLOSED':
      return poll.winner ? t('polls.winner', { city: poll.winner.city }) : t('polls.statusClosed');
    case 'TIED':
      return t('polls.statusTied');
    default: {
      const progress = t('polls.progress', { voted: poll.progress.voted, total: poll.progress.total });
      const me = poll.iVoted ? t('polls.youVoted') : t('polls.yourTurn');
      const round = poll.status === 'RUNOFF' ? `${t('polls.round2')} · ` : '';
      return `${round}${progress} · ${me}`;
    }
  }
}

export const isUndecided = (status: PollSummary['status']) => status !== 'CLOSED';
