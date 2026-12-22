export class EmailAlreadyInUseError extends Error {
  constructor() {
    super('Email is already in use');
  }
}

export class UserAlreadyInTripError extends Error {
  constructor() {
    super('User is already a participant in this trip');
  }
}

export class DestinationAlreadyInTripError extends Error {
  constructor() {
    super('Destination is already part of this trip');
  }
}

export class DestinationInUseError extends Error {
  constructor() {
    super('Destination is used by a trip and cannot be deleted');
  }
}

export class InviteAlreadyPendingError extends Error {
  constructor() {
    super('This email already has a pending invite to this trip');
  }
}

export class TooManyPendingInvitesError extends Error {
  constructor() {
    super('This trip has too many pending invites');
  }
}
