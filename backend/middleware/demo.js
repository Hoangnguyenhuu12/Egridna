'use strict';

const demoService = require('../modules/demo/service');
const { ForbiddenError } = require('../shared/errors');

// The demo account is shared and public, so it must not be able to lock the
// next visitor out or delete itself: no password change, no email change,
// no account deletion, no API tokens. Everything else in the app it may do
// freely, because the reset clears up after it.
const blockDemoUser = async (req, res, next) => {
    try {
        const userId = req.currentUser?.id || req.session?.userId;
        if (await demoService.isDemoUser(userId)) {
            throw new ForbiddenError(
                'The demo account cannot change this. Create your own account to try it.'
            );
        }
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = { blockDemoUser };

// Egridna: guest accounts (modules/guest) try the app without signing up.
// They have no password to change and no email to keep tokens or second
// factors under, so the same doors stay closed; adding an email and password
// through POST /api/guest/convert opens them.
const blockGuestUser = async (req, res, next) => {
    try {
        let isGuest = req.currentUser?.is_guest;
        if (isGuest === undefined && req.session?.userId) {
            const { User } = require('../models');
            const user = await User.findByPk(req.session.userId, {
                attributes: ['is_guest'],
            });
            isGuest = !!user?.is_guest;
        }
        if (isGuest) {
            throw new ForbiddenError(
                'Create an account to use this. Your guest data comes with you.'
            );
        }
        next();
    } catch (error) {
        next(error);
    }
};

module.exports.blockGuestUser = blockGuestUser;
