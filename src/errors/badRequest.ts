export class CannotRemoveOwnerError extends Error {
  constructor() {
    super('The trip owner cannot leave or be removed');
  }
}
