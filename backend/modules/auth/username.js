'use strict';

// Egridna: usernames for signing in instead of an email.
// Rules: 3 to 20 letters and digits (a-z, 0-9), starting with a letter.
// Case does not matter: they are stored lowercased, so "Hoang" and "hoang"
// are the same name.
const USERNAME_PATTERN = /^[a-z][a-z0-9]{2,19}$/;

// Names that could pass for the site or its staff.
const RESERVED = new Set([
    'admin',
    'administrator',
    'root',
    'system',
    'support',
    'help',
    'helpdesk',
    'moderator',
    'mod',
    'staff',
    'owner',
    'egridna',
    'tududi',
    'official',
    'security',
    'billing',
    'contact',
    'info',
    'noreply',
    'null',
    'undefined',
    'api',
    'login',
    'register',
    'signup',
    'signin',
    'account',
    'settings',
    'profile',
]);

const normalizeUsername = (value) =>
    typeof value === 'string' ? value.trim().toLowerCase() : '';

// The reason a username cannot be used, or null when it is fine. Taken
// names are checked by the caller, which has the database.
function usernameProblem(value) {
    const name = normalizeUsername(value);
    if (name.length < 3) return 'Username must be at least 3 characters.';
    if (name.length > 20) return 'Username can be at most 20 characters.';
    if (!/^[a-z]/.test(name)) return 'Username must start with a letter.';
    if (!USERNAME_PATTERN.test(name)) {
        return 'Username can only use letters (a-z) and numbers.';
    }
    if (RESERVED.has(name)) return 'This username is not available.';
    return null;
}

// "hoang12" -> a username lookup; anything with "@" is an email.
const isEmailIdentifier = (value) =>
    typeof value === 'string' && value.includes('@');

module.exports = {
    normalizeUsername,
    usernameProblem,
    isEmailIdentifier,
    USERNAME_PATTERN,
};
