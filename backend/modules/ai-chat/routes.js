'use strict';

const express = require('express');
const router = express.Router();
const controller = require('./controller');
const { requireFeature } = require('../../middleware/entitlements');

// Egridna: the chat with AI (frontend/components/AI/AIChatPanel.tsx).
router.get('/ai-chat/status', requireFeature('ai'), controller.status);
router.post('/ai-chat', requireFeature('ai'), controller.chat);
router.post('/ai-chat/confirm', requireFeature('ai'), controller.confirm);

module.exports = router;
