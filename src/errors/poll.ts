/** Poll errors carry their HTTP status and a stable code the app can branch on. */
export class PollError extends Error {
  constructor(message: string, public status: number, public code: string) {
    super(message);
  }
}

export class PollNotFoundError extends PollError {
  constructor() {
    super('Poll not found', 404, 'POLL_NOT_FOUND');
  }
}

export class PollForbiddenError extends PollError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403, 'POLL_FORBIDDEN');
  }
}

export class OpenPollExistsError extends PollError {
  constructor(public pollId: number) {
    super('This trip already has a vote in progress', 409, 'POLL_ALREADY_OPEN');
  }
}

export class PollNotVotableError extends PollError {
  constructor() {
    super('Voting is closed for this poll', 409, 'POLL_NOT_VOTABLE');
  }
}

export class PollRoundChangedError extends PollError {
  constructor(public round: number) {
    super('A new round started, vote again', 409, 'POLL_ROUND_CHANGED');
  }
}

export class PollNotTiedError extends PollError {
  constructor() {
    super('This poll is not waiting for the organiser', 409, 'POLL_NOT_TIED');
  }
}

export class PollAlreadyClosedError extends PollError {
  constructor() {
    super('This poll is already decided', 409, 'POLL_CLOSED');
  }
}

export class InvalidPollOptionError extends PollError {
  constructor(message = 'That option is not part of this round') {
    super(message, 400, 'POLL_INVALID_OPTION');
  }
}

export class PollDestinationsError extends PollError {
  constructor() {
    super('Pick at least two destinations of this trip', 400, 'POLL_INVALID_DESTINATIONS');
  }
}
