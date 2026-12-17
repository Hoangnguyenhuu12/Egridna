'use strict';

const express = require('express');
const router = express.Router();
const authController = require('./controller');
const {
    authLimiter,
    signInLinkLimiter,
    authEmailLimiter,
    loginLimiter,
    loginEmailLimiter,
    signupLimiter,
    signInPageLimiter,
} = require('../../middleware/rateLimiter');
const { csrfMiddleware } = require('../../middleware/csrf');
const { requireCaptcha } = require('../../middleware/captcha');
const { rejectHoneypot } = require('../../middleware/honeypot');

router.get('/version', authController.getVersion);
router.get('/config', authController.getPublicConfig);
router.get('/registration-status', authController.getRegistrationStatus);
router.get(
    '/password-auth-status',
    signInPageLimiter,
    authController.getPasswordAuthStatus
);
router.get('/csrf-token', csrfMiddleware, authController.getCsrfToken);
router.post(
    '/register',
    authLimiter,
    signupLimiter,
    rejectHoneypot,
    requireCaptcha,
    authController.register
);
router.get('/verify-email', authLimiter, authController.verifyEmail);
router.post(
    '/resend-verification',
    authLimiter,
    authEmailLimiter,
    requireCaptcha,
    authController.resendVerification
);
router.get('/current_user', authController.getCurrentUser);
// Egridna: the captcha guards sign-in too (admin accounts included); it is
// a no-op until TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY are set.
router.post(
    '/login',
    loginLimiter,
    loginEmailLimiter,
    rejectHoneypot,
    requireCaptcha,
    authController.login
);
router.post(
    '/forgot-password',
    authLimiter,
    authEmailLimiter,
    requireCaptcha,
    authController.forgotPassword
);
router.post('/reset-password', authLimiter, authController.resetPassword);
// Sign-in links for members without an email. The token travels in the body,
// not the URL, so it does not end up in access logs. Opening the link only
// shows a page: signing in is a POST, so link previews cannot use it up.
router.post(
    '/sign-in-link/peek',
    signInLinkLimiter,
    authController.peekSignInLink
);
router.post(
    '/sign-in-link/redeem',
    signInLinkLimiter,
    authController.redeemSignInLink
);
router.get('/logout', authController.logout);

module.exports = router;
