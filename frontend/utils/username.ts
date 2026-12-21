// Egridna: the same username rules as backend/modules/auth/username.js:
// 3 to 20 letters and digits, starting with a letter, case not counted.
// Returns a short key for the problem, or null when the name is fine.
export type UsernameProblem =
    'too_short' | 'too_long' | 'letter_first' | 'characters' | null;

export function usernameProblem(value: string): UsernameProblem {
    const name = value.trim().toLowerCase();
    if (name.length < 3) return 'too_short';
    if (name.length > 20) return 'too_long';
    if (!/^[a-z]/.test(name)) return 'letter_first';
    if (!/^[a-z][a-z0-9]{2,19}$/.test(name)) return 'characters';
    return null;
}
