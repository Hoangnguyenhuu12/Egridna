'use strict';

const { User, sequelize } = require('../../models');
const { isAdmin } = require('../../services/rolesService');
const { getWorkspaceUserIds } = require('../../services/workspaceMembers');
const { logError } = require('../../services/logService');
const { getConfig } = require('../../config/config');
const { isPasswordAuthEnabled } = require('../../config/authConfig');
const {
    isRegistrationEnabled,
    createUnverifiedUser,
    createUsernameUser,
    checkSignupEmailDomain,
    sendVerificationEmail,
    verifyUserEmail,
    resendVerificationEmail,
} = require('./registrationService');
const {
    requestPasswordReset,
    resetPasswordWithToken,
} = require('./passwordResetService');
const { MIN_LENGTH_POLICY_MESSAGE } = require('../users/userService');
const peopleService = require('../people/service');
const mfaService = require('../mfa/service');
const mfaSession = require('../mfa/session');
const {
    normalizeUsername,
    usernameProblem,
    isEmailIdentifier,
} = require('./username');

// Egridna: "email or username" from the sign-in and forgot-password forms.
async function findUserByIdentifier(identifier) {
    const value = identifier.trim().toLowerCase();
    if (!value) return null;
    return User.findOne({
        where: isEmailIdentifier(value)
            ? { email: value }
            : { username: normalizeUsername(value) },
    });
}

function fieldError(message, field, extra = {}) {
    const error = new ValidationError(message);
    error.field = field;
    Object.assign(error, extra);
    return error;
}
const packageJson = require('../../../package.json');
const { getRoleInfo } = require('../../services/rolesService');
const {
    ValidationError,
    NotFoundError,
    UnauthorizedError,
    ForbiddenError,
    ServiceUnavailableError,
} = require('../../shared/errors');

class AuthService {
    getVersion() {
        return { version: packageJson.version };
    }

    async getRegistrationStatus() {
        // True only while hosted Cloud is shut, so a self-hosted instance
        // with registration off keeps the generic "closed" message instead
        // of the Cloud-specific "opening soon" copy and its email capture.
        const { isEmailEnabled } = require('../../services/emailService');
        return {
            enabled: await isRegistrationEnabled(),
            email_enabled: isEmailEnabled(),
        };
    }

    // Egridna: a username is required, the email is optional. Without an
    // email the account signs in straight away (req starts the session);
    // with one it is verified by email as before.
    async register(email, password, language, username, req) {
        if (!isPasswordAuthEnabled()) {
            throw new ForbiddenError(
                'Password registration is disabled. Please use SSO to sign in.'
            );
        }

        if (!(await isRegistrationEnabled())) {
            throw new NotFoundError('Registration is not enabled');
        }

        if (typeof email !== 'string') email = '';
        email = email.trim();
        if (!password) {
            throw fieldError('Password is required', 'password');
        }
        const problem = usernameProblem(username);
        if (problem) throw fieldError(problem, 'username');
        username = normalizeUsername(username);
        if (await User.findOne({ where: { username } })) {
            throw fieldError('This username is already taken.', 'username', {
                username_taken: true,
            });
        }

        if (!email) {
            let user;
            try {
                user = await createUsernameUser(username, password, null, {
                    language,
                });
            } catch (error) {
                if (error.message === MIN_LENGTH_POLICY_MESSAGE) {
                    throw fieldError(error.message, 'password');
                }
                if (error.name === 'SequelizeUniqueConstraintError') {
                    throw fieldError(
                        'This username is already taken.',
                        'username',
                        { username_taken: true }
                    );
                }
                throw error;
            }
            try {
                await peopleService.createSelfPerson(user);
            } catch (err) {
                logError(err, 'Failed to create self-person for new user');
            }
            if (req) await mfaSession.signIn(req, user);
            return {
                message: 'Registration successful.',
                signed_in: true,
                ...(await this.buildLoginResult(user)),
            };
        }

        // Before the transaction opens: the domain check may wait on DNS,
        // and nothing should hold a database connection while it does.
        const rejection = await checkSignupEmailDomain(email);
        if (rejection) {
            throw fieldError(rejection, 'email');
        }

        const transaction = await sequelize.transaction();

        try {
            const { user, verificationToken } = await createUnverifiedUser(
                email,
                password,
                transaction,
                { language, username }
            );

            const emailResult = await sendVerificationEmail(
                user,
                verificationToken
            );

            // Without a verification email the account could never be
            // used, so the user row is not kept. Say why, and say it as a
            // temporary condition: the address itself is fine.
            if (!emailResult.success) {
                await transaction.rollback();
                logError(
                    new Error(emailResult.reason),
                    'Email sending failed during registration, rolling back user creation'
                );
                throw new ServiceUnavailableError(
                    'Registration is temporarily unavailable because verification emails cannot be sent. Please try again later.'
                );
            }

            await transaction.commit();

            try {
                await peopleService.createSelfPerson(user);
            } catch (err) {
                logError(err, 'Failed to create self-person for new user');
            }

            return {
                message:
                    'Registration successful. Please check your email to verify your account.',
            };
        } catch (error) {
            if (!transaction.finished) {
                await transaction.rollback();
            }

            // Egridna: the field tells the sign-up form where to show it.
            if (error.name === 'SequelizeUniqueConstraintError') {
                throw fieldError(
                    'This username is already taken.',
                    'username',
                    { username_taken: true }
                );
            }
            if (error.message === 'Email already registered') {
                const validation = new ValidationError(error.message);
                validation.field = 'email';
                validation.email_taken = true;
                throw validation;
            }
            if (
                error.message === 'Invalid email format' ||
                error.message === MIN_LENGTH_POLICY_MESSAGE
            ) {
                const validation = new ValidationError(error.message);
                validation.field =
                    error.message === MIN_LENGTH_POLICY_MESSAGE
                        ? 'password'
                        : 'email';
                throw validation;
            }
            throw error;
        }
    }

    // Same response whether the address is unknown, already verified, or
    // just got a new link.
    async resendVerification(email) {
        if (!isPasswordAuthEnabled()) {
            throw new ForbiddenError(
                'Password registration is disabled. Please use SSO to sign in.'
            );
        }
        if (!email || typeof email !== 'string') {
            throw new ValidationError('Email is required');
        }

        // Egridna: the sign-in field may hold a username.
        if (!isEmailIdentifier(email)) {
            const user = await findUserByIdentifier(email);
            if (user?.email) await resendVerificationEmail(user.email);
        } else {
            await resendVerificationEmail(email);
        }

        return {
            message:
                'If that address belongs to an unverified account, a new verification email has been sent.',
        };
    }

    async verifyEmail(token) {
        if (!token) {
            throw new ValidationError('Verification token is required');
        }

        try {
            await verifyUserEmail(token);
            const config = getConfig();
            return { redirect: `${config.frontendUrl}/login?verified=true` };
        } catch (error) {
            const config = getConfig();
            let errorParam = 'invalid';

            if (error.message === 'Email already verified') {
                errorParam = 'already_verified';
            } else if (error.message === 'Verification token has expired') {
                errorParam = 'expired';
            }

            logError('Email verification error:', error);
            return {
                redirect: `${config.frontendUrl}/login?verified=false&error=${errorParam}`,
            };
        }
    }

    async getCurrentUser(session) {
        if (session && session.userId) {
            const user = await User.findByPk(session.userId, {
                attributes: [
                    'uid',
                    'email',
                    'name',
                    'surname',
                    'language',
                    'appearance',
                    'timezone',
                    'avatar_image',
                    'features',
                    'ui_settings',
                    'sidebar_settings',
                    'onboarded_at',
                    'onboarding_starter',
                    'email_verified',
                    'is_guest',
                ],
            });
            if (user) {
                const admin = await isAdmin(user.uid);
                const hasCollaborators =
                    (await getWorkspaceUserIds(session.userId)).length > 0;
                let features = user.features;
                if (features && typeof features === 'string') {
                    try {
                        features = JSON.parse(features);
                    } catch {
                        features = {};
                    }
                }
                let uiSettings = user.ui_settings;
                if (uiSettings && typeof uiSettings === 'string') {
                    try {
                        uiSettings = JSON.parse(uiSettings);
                    } catch {
                        uiSettings = null;
                    }
                }
                let sidebarSettings = user.sidebar_settings;
                if (sidebarSettings && typeof sidebarSettings === 'string') {
                    try {
                        sidebarSettings = JSON.parse(sidebarSettings);
                    } catch {
                        sidebarSettings = null;
                    }
                }
                return {
                    user: {
                        uid: user.uid,
                        email: user.email,
                        name: user.name,
                        surname: user.surname,
                        language: user.language,
                        appearance: user.appearance,
                        timezone: user.timezone,
                        avatar_image: user.avatar_image,
                        features: features || {},
                        ui_settings: uiSettings || null,
                        sidebar_settings: sidebarSettings || null,
                        is_admin: admin,
                        // Hosted superadmin without 2FA: the admin panel is
                        // closed until it is on (modules/admin/mfaGate.js).
                        admin_mfa_required:
                            admin &&
                            getConfig().hosted?.enabled === true &&
                            !(await mfaService.isEnabled(session.userId)),
                        ...(await getRoleInfo(user.uid)),
                        has_collaborators: hasCollaborators,
                        onboarded_at: user.onboarded_at || null,
                        onboarding_starter: user.onboarding_starter || null,
                        // Egridna: drives the avatar ring colour.
                        email_verified: !!user.email_verified,
                        is_guest: !!user.is_guest,
                    },
                };
            }
        }

        // Half signed in (password or SSO done, code still to come): the
        // sign-in page picks up at the code prompt after a reload.
        if (mfaSession.getPendingLogin(session)) {
            return { user: null, mfa_pending: true };
        }

        return { user: null };
    }

    // Takes req, not req.session: a sign-in regenerates the session, which
    // puts a new object on req.session.
    async login(email, password, req) {
        if (!isPasswordAuthEnabled()) {
            throw new ForbiddenError(
                'Password login is disabled. Please use SSO to sign in.'
            );
        }

        // Non-string values (arrays, objects) would slip past the per-email
        // limiter, which only keys on string emails, and make bcrypt throw.
        if (
            !email ||
            !password ||
            typeof email !== 'string' ||
            typeof password !== 'string'
        ) {
            throw new ValidationError('Invalid login parameters.');
        }

        // Egridna: the field takes an email or a username. Both are stored
        // lowercased (see the User beforeValidate hook).
        const user = await findUserByIdentifier(email);
        if (!user) {
            // Egridna: say which field is wrong, like common sign-in forms.
            const error = new UnauthorizedError(
                isEmailIdentifier(email)
                    ? "The email address you entered isn't connected to an account."
                    : "The username you entered isn't connected to an account."
            );
            error.field = 'email';
            throw error;
        }

        if (!user.password_digest) {
            const oidcEnabled =
                (process.env.OIDC_ENABLED || '').toLowerCase() === 'true';
            if (oidcEnabled) {
                throw new UnauthorizedError(
                    'This account has no password set. Please sign in with your SSO provider, or contact an administrator to set a password.'
                );
            }
            throw new UnauthorizedError(
                'This account has no password set. Use "Forgot password" to create one.'
            );
        }

        const isValidPassword = await User.checkPassword(
            password,
            user.password_digest
        );
        if (!isValidPassword) {
            const error = new UnauthorizedError(
                "The password that you've entered is incorrect."
            );
            error.field = 'password';
            throw error;
        }

        // An account made with only a username has no email to verify.
        if (user.email && !user.email_verified) {
            const error = new ForbiddenError(
                'Please verify your email address before logging in.'
            );
            error.email_not_verified = true;
            throw error;
        }

        // With two-factor sign-in on, the password only gets the session as
        // far as the code prompt (POST /api/login/mfa).
        if (await mfaService.isEnabled(user.id)) {
            await mfaSession.startPendingLogin(req, user, {
                method: 'email_password',
            });
            return { mfa_required: true };
        }

        await mfaSession.signIn(req, user);

        return this.buildLoginResult(user);
    }

    // What the app receives after signing in, however the sign-in happened.
    async buildLoginResult(user) {
        const admin = await isAdmin(user.uid);
        return {
            user: {
                uid: user.uid,
                email: user.email,
                username: user.username || null,
                name: user.name,
                surname: user.surname,
                language: user.language,
                appearance: user.appearance,
                timezone: user.timezone,
                avatar_image: user.avatar_image,
                is_admin: admin,
                ...(await getRoleInfo(user.uid)),
                // Egridna: drives the avatar ring colour.
                email_verified: !!user.email_verified,
                is_guest: !!user.is_guest,
            },
        };
    }

    // Always answers the same way: whether an address has an account is not
    // something an unauthenticated caller gets to learn here.
    async forgotPassword(email) {
        if (!isPasswordAuthEnabled()) {
            throw new ForbiddenError(
                'Password login is disabled. Please use SSO to sign in.'
            );
        }
        if (!email || typeof email !== 'string') {
            throw new ValidationError('Email is required');
        }

        // Egridna: a username is looked up; the link still goes to the
        // account's email. An account without one is told to ask an admin,
        // as the owner chose (this says that the username exists).
        if (!isEmailIdentifier(email)) {
            const user = await findUserByIdentifier(email);
            if (user && !user.email) {
                throw fieldError(
                    'This account has no email address, so a reset link cannot be sent. Ask an admin to set a new password.',
                    'email',
                    { no_email: true }
                );
            }
            if (user) await requestPasswordReset(user.email);
            return {
                message:
                    'If an account exists for that username, a password reset link has been sent to its email.',
            };
        }

        await requestPasswordReset(email);

        return {
            message:
                'If an account exists for that email, a password reset link has been sent.',
        };
    }

    async resetPassword(token, password) {
        if (!isPasswordAuthEnabled()) {
            throw new ForbiddenError(
                'Password login is disabled. Please use SSO to sign in.'
            );
        }
        if (!token || typeof token !== 'string') {
            throw new ValidationError('Reset token is required');
        }

        const user = await resetPasswordWithToken(token, password);
        return { message: 'Password updated', email: user.email };
    }

    logout(session) {
        return new Promise((resolve, reject) => {
            session.destroy((err) => {
                if (err) {
                    logError('Logout error:', err);
                    reject(new Error('Could not log out'));
                } else {
                    resolve({ message: 'Logged out successfully' });
                }
            });
        });
    }
}

module.exports = new AuthService();
