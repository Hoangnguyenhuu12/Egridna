// Egridna: after the welcome page, Today points at the first thing to press
// until something has been done once.
const KEY = 'egridnaStartHint';

export const showStartHint = () => localStorage.setItem(KEY, '1');
export const clearStartHint = () => localStorage.removeItem(KEY);
export const hasStartHint = () => localStorage.getItem(KEY) === '1';
