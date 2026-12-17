'use strict';

// Egridna: guest mode. "Try without an account" on the sign-in page opens a
// temporary account of the visitor's own, seeded with sample content. It has
// no password and no real email, so it lives only in that browser's
// session. After 24 hours without use it is deleted. The visitor can keep it
// by adding an email and password: it then becomes an ordinary, unverified
// account and the verification email goes out.

const crypto = require('crypto');
const { Op } = require('sequelize');
const { logError, logInfo } = require('../../services/logService');
const { withJobLock } = require('../../services/jobLock');
const { ValidationError, ForbiddenError } = require('../../shared/errors');
const { seedGuestData } = require('./seed');

const IDLE_LIMIT_MS = 24 * 60 * 60 * 1000;
// A guest's activity is written at most this often, not on every request.
const TOUCH_EVERY_MS = 5 * 60 * 1000;
const GUEST_EMAIL_DOMAIN = 'guest.egridna.invalid';

const isGuestEnabled = () => process.env.TUDUDI_GUEST_ENABLED !== 'false';

// Caps how many guest accounts can exist at once, so a script cannot fill
// the database. Old ones are cleared every hour.
const maxGuests = () => {
    const n = parseInt(process.env.TUDUDI_GUEST_MAX || '200', 10);
    return Number.isFinite(n) && n > 0 ? n : 200;
};

const isGuestEmail = (email) =>
    typeof email === 'string' && email.endsWith(`@${GUEST_EMAIL_DOMAIN}`);

const pickLanguage = (language) => (language === 'en' ? 'en' : 'vi');

async function createGuest({ language } = {}) {
    if (!isGuestEnabled()) {
        throw new ForbiddenError('Guest mode is turned off.');
    }
    const models = require('../../models');
    const { User, Role } = models;

    const count = await User.count({ where: { is_guest: true } });
    if (count >= maxGuests()) {
        throw new ForbiddenError(
            'Too many people are trying Egridna right now. Please try again later.'
        );
    }

    const lang = pickLanguage(language);
    const user = await User.create({
        email: `guest-${crypto.randomBytes(8).toString('hex')}@${GUEST_EMAIL_DOMAIN}`,
        name: lang === 'vi' ? 'Khách' : 'Guest',
        is_guest: true,
        guest_last_active_at: new Date(),
        email_verified: false,
        language: lang,
        // Straight into Today, never the welcome screen.
        onboarded_at: new Date(),
        onboarding_starter: 'empty',
    });

    // Never an admin, whatever the first-user rule would say.
    const [role] = await Role.findOrCreate({
        where: { user_id: user.id },
        defaults: { user_id: user.id, is_admin: false },
    });
    if (role.is_admin) await role.update({ is_admin: false });

    try {
        await seedGuestData(user.id, models, lang);
    } catch (error) {
        logError('Could not seed the guest account:', error);
    }
    return user;
}

// Turns the guest into an ordinary account that keeps everything it made.
async function convertGuest(userId, { email, password } = {}) {
    const { User } = require('../../models');
    const {
        validateEmail,
        validatePassword,
        MIN_LENGTH_POLICY_MESSAGE,
    } = require('../users/userService');
    const registration = require('../auth/registrationService');

    const user = await User.findByPk(userId);
    if (!user || !user.is_guest) {
        throw new ForbiddenError('Only a guest account can do this.');
    }

    const cleanEmail = String(email || '')
        .trim()
        .toLowerCase();
    if (!validateEmail(cleanEmail) || isGuestEmail(cleanEmail)) {
        throw new ValidationError('Please enter a valid email.', 'email');
    }
    if (!validatePassword(password || '')) {
        throw new ValidationError(MIN_LENGTH_POLICY_MESSAGE, 'password');
    }
    const domainProblem = await registration.checkSignupEmailDomain(cleanEmail);
    if (domainProblem) throw new ValidationError(domainProblem, 'email');

    const taken = await User.findOne({
        where: { email: cleanEmail },
        attributes: ['id'],
    });
    if (taken || (await registration.isTakenMailbox(cleanEmail))) {
        const error = new ValidationError(
            'This email already has an account. Sign in with it instead.',
            'email'
        );
        // Egridna: the guest dialog offers its Sign in tab for this one.
        error.email_taken = true;
        throw error;
    }

    const token = registration.generateVerificationToken();
    const { getConfig } = require('../../config/config');
    const expires = new Date(
        Date.now() +
            getConfig().registrationConfig.tokenExpiryHours * 60 * 60 * 1000
    );
    await user.update({
        email: cleanEmail,
        password,
        is_guest: false,
        guest_last_active_at: null,
        name: user.name === 'Khách' || user.name === 'Guest' ? null : user.name,
        email_verified: false,
        email_verification_token: token,
        email_verification_token_expires_at: expires,
    });

    let emailSent = false;
    try {
        const result = await registration.sendVerificationEmail(user, token);
        emailSent = !!result?.success;
    } catch (error) {
        logError('Could not send the verification email:', error);
    }
    logInfo(`Guest account ${user.id} became an account`);
    return { user, emailSent };
}

// Called for every signed-in request; writes only for guests, and only
// when the last write is older than TOUCH_EVERY_MS.
async function touchGuest(user) {
    if (!user?.is_guest) return;
    const last = user.guest_last_active_at
        ? new Date(user.guest_last_active_at).getTime()
        : 0;
    if (Date.now() - last < TOUCH_EVERY_MS) return;
    const { User } = require('../../models');
    await User.update(
        { guest_last_active_at: new Date() },
        { where: { id: user.id } }
    );
}

// Deletes guests idle for more than 24 hours, with all their data.
async function cleanupIdleGuests({ now = new Date() } = {}) {
    const outcome = await withJobLock('guest-cleanup', async () => {
        const { User } = require('../../models');
        const {
            eraseUserAccount,
        } = require('../../services/accountErasureService');
        const cutoff = new Date(now.getTime() - IDLE_LIMIT_MS);
        const idle = await User.findAll({
            where: {
                is_guest: true,
                [Op.or]: [
                    { guest_last_active_at: { [Op.lt]: cutoff } },
                    {
                        guest_last_active_at: null,
                        created_at: { [Op.lt]: cutoff },
                    },
                ],
            },
            attributes: ['id'],
            raw: true,
        });
        let removed = 0;
        for (const { id } of idle) {
            try {
                await eraseUserAccount(id);
                removed += 1;
            } catch (error) {
                logError(`Could not delete guest account ${id}:`, error);
            }
        }
        if (removed) logInfo(`Deleted ${removed} idle guest accounts`);
        return removed;
    });
    return outcome.ran ? outcome.result : 0;
}

module.exports = {
    IDLE_LIMIT_MS,
    isGuestEnabled,
    isGuestEmail,
    createGuest,
    convertGuest,
    touchGuest,
    cleanupIdleGuests,
};
