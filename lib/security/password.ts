/**
 * Password rules (Section 8A): minimum 8 characters with letters AND numbers,
 * common/weak passwords blocked, plus a 0–4 strength score for the UI meter.
 */

const MIN_LENGTH = 8;

/** Top common passwords blocked outright (extendable list). */
const COMMON_PASSWORDS = new Set(
  [
    "password",
    "password1",
    "password123",
    "12345678",
    "123456789",
    "1234567890",
    "qwerty123",
    "letmein1",
    "welcome1",
    "admin123",
    "iloveyou",
    "abc12345",
    "passw0rd",
    "football",
    "baseball",
    "sunshine",
    "princess",
    "qwertyui",
    "trustno1",
    "superman",
    "master123",
    "monkey123",
    "shadow123",
    "michael1",
    "login123",
    "starwars",
    "whatever",
    "freedom1",
    "batman123",
    "test1234",
    "demo1234",
    "changeme",
    "secret12",
    "welcome123",
    "p@ssw0rd",
    "password12",
    "qazwsxedc",
  ].map((p) => p.toLowerCase()),
);

export interface PasswordCheck {
  valid: boolean;
  errors: string[];
  /** 0 (very weak) … 4 (strong) — drives the strength meter. */
  strength: 0 | 1 | 2 | 3 | 4;
}

export function checkPassword(password: string): PasswordCheck {
  const errors: string[] = [];
  const pw = password ?? "";

  if (pw.length < MIN_LENGTH) {
    errors.push(`Use at least ${MIN_LENGTH} characters.`);
  }
  if (!/[A-Za-z]/.test(pw)) {
    errors.push("Include at least one letter.");
  }
  if (!/[0-9]/.test(pw)) {
    errors.push("Include at least one number.");
  }
  if (COMMON_PASSWORDS.has(pw.toLowerCase())) {
    errors.push("This password is too common — choose something less guessable.");
  }
  if (/^(.)\1+$/.test(pw)) {
    errors.push("Avoid repeated characters.");
  }

  return { valid: errors.length === 0, errors, strength: passwordStrength(pw) };
}

export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  const pw = password ?? "";
  if (pw.length === 0) return 0;

  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Za-z]/.test(pw) && /[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (COMMON_PASSWORDS.has(pw.toLowerCase())) return 0;

  return Math.min(4, score) as 0 | 1 | 2 | 3 | 4;
}

export const PASSWORD_RULES: { label: string; test: (pw: string) => boolean }[] = [
  { label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { label: "Contains a letter", test: (pw) => /[A-Za-z]/.test(pw) },
  { label: "Contains a number", test: (pw) => /[0-9]/.test(pw) },
  { label: "Not a common password", test: (pw) => !COMMON_PASSWORDS.has(pw.toLowerCase()) },
];
