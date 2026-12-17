// Express 4 does not catch errors thrown inside async handlers; this forwards them to the error middleware.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// An error that carries an HTTP status, so controllers can write: throw new HttpError(409, 'Already exists')
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
