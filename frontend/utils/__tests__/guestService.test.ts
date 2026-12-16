// Egridna: the avatar ring colour.
import { avatarRingClass } from '../guestService';

describe('avatarRingClass', () => {
    it('is red for a guest', () => {
        expect(avatarRingClass({ is_guest: true, email_verified: false })).toBe(
            'border-red-500'
        );
    });

    it('is yellow for an account whose email is not verified', () => {
        expect(
            avatarRingClass({ is_guest: false, email_verified: false })
        ).toBe('border-yellow-400');
    });

    it('is green for a verified account, and when nothing is known', () => {
        expect(avatarRingClass({ email_verified: true })).toBe(
            'border-green-500'
        );
        expect(avatarRingClass(undefined)).toBe('border-green-500');
    });
});
