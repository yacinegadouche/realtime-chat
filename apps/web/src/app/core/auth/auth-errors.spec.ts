import { authErrorMessage } from './auth-errors';

function namedError(name: string): Error {
  const error = new Error('provider message');
  error.name = name;
  return error;
}

describe('authErrorMessage', () => {
  it('explains known provider errors', () => {
    expect(authErrorMessage(namedError('UsernameExistsException'))).toBe(
      'This username is already taken.',
    );
  });

  it('gives the same message for an unknown user and a wrong password', () => {
    expect(authErrorMessage(namedError('UserNotFoundException'))).toBe(
      authErrorMessage(namedError('NotAuthorizedException')),
    );
  });

  it.each([namedError('SomethingUnexpected'), 'not an error', undefined])(
    'falls back to a generic message for %s',
    (error) => {
      expect(authErrorMessage(error)).toBe('Something went wrong. Please try again.');
    },
  );
});
