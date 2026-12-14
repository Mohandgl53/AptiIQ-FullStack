export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational: boolean = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, message);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed') {
    super(401, message);
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(403, message);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message);
  }
}

export class DatabaseError extends AppError {
  constructor(message: string) {
    super(500, message, false);
  }
}

/**
 * Raised when a Google sign-in (login intent) has no matching AptiIQ account.
 * The client must send the user to account creation instead of logging in.
 */
export class GoogleAccountNotFoundError extends AppError {
  code = 'GOOGLE_ACCOUNT_NOT_FOUND';

  constructor(message: string = 'No account found for this Google account. Please create an account first.') {
    super(404, message);
    Object.setPrototypeOf(this, GoogleAccountNotFoundError.prototype);
  }
}
