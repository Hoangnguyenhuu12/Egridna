'use strict';

// Egridna: guest mode routes. Starting is public (rate limited like the
// other unauthenticated auth routes); converting needs the guest's session.

const express = require('express');
const router = express.Router();
const guestService = require('./service');
const authService = require('../auth/service');
const {
    authLimiter,
    signupLimiter,
    guestStartLimiter,
} = require('../../middleware/rateLimiter');
const { requireCaptcha } = require('../../middleware/captcha');
const { rejectHoneypot } = require('../../middleware/honeypot');
const { logError } = require('../../services/logService');

router.get('/guest/status', (req, res) => {
    res.json({ available: guestService.isGuestEnabled() });
});

router.post(
    '/guest/start',
    authLimiter,
    guestStartLimiter,
    rejectHoneypot,
    requireCaptcha,
    async (req, res, next) => {
        try {
            const user = await guestService.createGuest({
                language: req.body?.language,
            });
            // A fresh session, so whoever was signed in here is signed out.
            await new Promise((resolve, reject) =>
                req.session.regenerate((err) => (err ? reject(err) : resolve()))
            );
            req.session.userId = user.id;
            await new Promise((resolve, reject) =>
                req.session.save((err) => (err ? reject(err) : resolve()))
            );
            const result = await authService.buildLoginResult(user);
            res.status(201).json(result);
        } catch (error) {
            if (error.statusCode) return next(error);
            logError('Guest start failed:', error);
            res.status(500).json({ error: 'Could not open a guest account' });
        }
    }
);

// Converting creates a real account, so it gets the same guards as
// POST /register: the daily sign-up cap, the honeypot and the captcha.
router.post(
    '/guest/convert',
    authLimiter,
    signupLimiter,
    rejectHoneypot,
    requireCaptcha,
    async (req, res, next) => {
        try {
            const userId = req.session?.userId;
            if (!userId) {
                return res
                    .status(401)
                    .json({ error: 'Authentication required' });
            }
            const { user, emailSent } = await guestService.convertGuest(
                userId,
                {
                    email: req.body?.email,
                    password: req.body?.password,
                }
            );
            const result = await authService.buildLoginResult(user);
            res.json({ ...result, email_sent: emailSent });
        } catch (error) {
            if (error.email_taken) {
                return res
                    .status(400)
                    .json({ error: error.message, email_taken: true });
            }
            next(error);
        }
    }
);

module.exports = router;
