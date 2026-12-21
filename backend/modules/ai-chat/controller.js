'use strict';

const { getAuthenticatedUserId } = require('../../utils/request-utils');
const chatService = require('./service');

module.exports = {
    async chat(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            if (!userId) return res.status(401).json({ error: 'Unauthorized' });
            res.json(await chatService.chat(userId, req.body?.messages));
        } catch (error) {
            next(error);
        }
    },

    async status(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            if (!userId) return res.status(401).json({ error: 'Unauthorized' });
            res.json(await chatService.status(userId));
        } catch (error) {
            next(error);
        }
    },

    async confirm(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            if (!userId) return res.status(401).json({ error: 'Unauthorized' });
            res.json(
                await chatService.confirmAction(
                    userId,
                    req.body?.tool,
                    req.body?.args
                )
            );
        } catch (error) {
            next(error);
        }
    },
};
