export class UserNotFoundError extends Error {
  constructor() {
    super('User not found');
  }
}

export class TripNotFoundError extends Error {
  constructor() {
    super('Trip not found');
  }
}

export class BookingNotFoundError extends Error {
  constructor() {
    super('Booking not found');
  }
}

export class ExpenseNotFoundError extends Error {
  constructor() {
    super('Expense not found');
  }
}

export class ItineraryItemNotFoundError extends Error {
  constructor() {
    super('Itinerary item not found');
  }
}

export class DestinationNotFoundError extends Error {
  constructor() {
    super('Destination not found');
  }
}

export class TripDestinationNotFoundError extends Error {
  constructor() {
    super('Destination is not part of this trip');
  }
}

export class InviteNotFoundError extends Error {
  constructor() {
    super('Invite not found or expired');
  }
}

export class InvalidInviteCodeError extends Error {
  constructor() {
    super('Invalid invite code');
  }
}

export class ParticipantNotFoundError extends Error {
  constructor() {
    super('User is not a participant of this trip');
  }
}
