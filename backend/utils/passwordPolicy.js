/**
 * Password rules shared by registration, password reset and password change.
 * Returns an error message, or null when the password is acceptable.
 * (Existing accounts with older, shorter passwords can still log in; the
 * rule applies whenever a password is set.)
 */
const MIN_LENGTH = 8;
const MAX_LENGTH = 128; // bcrypt only uses the first 72 bytes; this blocks absurd payloads

const validatePassword = (password) => {
  if (typeof password !== 'string' || password.length < MIN_LENGTH) {
    return `Password must be at least ${MIN_LENGTH} characters`;
  }
  if (password.length > MAX_LENGTH) {
    return `Password must be at most ${MAX_LENGTH} characters`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must contain at least one letter and one number';
  }
  return null;
};

module.exports = { validatePassword, MIN_LENGTH };
