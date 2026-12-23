// An error we expect (bad input, missing record) and want to show the client.
// Anything else that reaches the error handler is hidden behind a generic 500.
export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
