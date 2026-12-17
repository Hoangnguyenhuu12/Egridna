'use strict';

// Egridna: a hidden "website" field on the sign-up and sign-in forms.
// People never see it, so it stays empty; simple bots fill in every field.
// Works even where no captcha keys are configured.
const HONEYPOT_FIELD = 'website';

function rejectHoneypot(req, res, next) {
    const value = req.body && req.body[HONEYPOT_FIELD];
    if (typeof value === 'string' && value.trim() !== '') {
        return res.status(400).json({
            error: 'Please complete the verification and try again.',
            code: 'CAPTCHA_FAILED',
        });
    }
    next();
}

module.exports = { rejectHoneypot, HONEYPOT_FIELD };
