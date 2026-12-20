/**
 * Generates a unique, unambiguous password set per visitor/browser session
 * so every new visitor receives different completion codes.
 */

const USER_CODES_KEY = 'pywhile_user_codes_v1';

// Exclude easily confused characters: O, 0, I, 1, L
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const DIGITS = '23456789';

function randomInt(max: number): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }
  return Math.floor(Math.random() * max);
}

function makeCode(): string {
  let letters = '';
  let digits = '';
  for (let i = 0; i < 3; i++) {
    letters += LETTERS[randomInt(LETTERS.length)];
    digits += DIGITS[randomInt(DIGITS.length)];
  }
  return `${letters}-${digits}`;
}

export function generateUniqueUserCodes(scenarioIds: number[]): Record<number, string> {
  const used = new Set<string>();
  const map: Record<number, string> = {};
  for (const id of scenarioIds) {
    let code = makeCode();
    while (used.has(code)) {
      code = makeCode();
    }
    used.add(code);
    map[id] = code;
  }
  return map;
}

export function loadOrCreateUserCodes(scenarioIds: number[]): Record<number, string> {
  try {
    const saved = localStorage.getItem(USER_CODES_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Record<string, unknown>;
      const valid = scenarioIds.every(
        (id) => typeof parsed[String(id)] === 'string' && /^[A-Z]{3}-\d{3}$/.test(parsed[String(id)] as string)
      );
      if (valid) {
        const result: Record<number, string> = {};
        for (const id of scenarioIds) {
          result[id] = parsed[String(id)] as string;
        }
        return result;
      }
    }
  } catch {
    // Ignore storage read errors and generate a fresh set
  }

  const fresh = generateUniqueUserCodes(scenarioIds);
  saveUserCodes(fresh);
  return fresh;
}

export function saveUserCodes(codes: Record<number, string>): void {
  try {
    localStorage.setItem(USER_CODES_KEY, JSON.stringify(codes));
  } catch {
    // Ignore storage write errors
  }
}
