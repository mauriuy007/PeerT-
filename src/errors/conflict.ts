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
