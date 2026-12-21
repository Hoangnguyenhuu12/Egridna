'use strict';

const rewardsService = require('./service');

const handle = (fn) => async (req, res, next) => {
    try {
        await fn(req, res);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    wallet: handle(async (req, res) => {
        res.json(
            await rewardsService.getWallet(
                req.currentUser.id,
                req.currentUser.timezone
            )
        );
    }),

    claimGift: handle(async (req, res) => {
        res.json(
            await rewardsService.claimDailyGift(
                req.currentUser.id,
                req.currentUser.timezone
            )
        );
    }),

    recordVisit: handle(async (req, res) => {
        res.json(
            await rewardsService.recordVisit(
                req.currentUser.id,
                req.currentUser.timezone
            )
        );
    }),

    buyShield: handle(async (req, res) => {
        res.json(
            await rewardsService.buyShield(
                req.currentUser.id,
                req.currentUser.timezone
            )
        );
    }),

    history: handle(async (req, res) => {
        res.json({
            transactions: await rewardsService.getHistory(
                req.currentUser.id,
                req.query
            ),
        });
    }),

    list: handle(async (req, res) => {
        res.json({
            rewards: await rewardsService.list(req.currentUser.id, {
                includeArchived: req.query.archived === 'true',
            }),
        });
    }),

    create: handle(async (req, res) => {
        res.status(201).json({
            reward: await rewardsService.create(req.currentUser.id, req.body),
        });
    }),

    update: handle(async (req, res) => {
        res.json({
            reward: await rewardsService.update(
                req.currentUser.id,
                req.params.uid,
                req.body
            ),
        });
    }),

    remove: handle(async (req, res) => {
        res.json(
            await rewardsService.remove(req.currentUser.id, req.params.uid)
        );
    }),

    refund: handle(async (req, res) => {
        res.json(
            await rewardsService.refund(req.currentUser.id, req.params.uid)
        );
    }),

    undoEntry: handle(async (req, res) => {
        res.json(
            await rewardsService.undoEntry(req.currentUser.id, req.params.uid)
        );
    }),

    redeem: handle(async (req, res) => {
        res.json(
            await rewardsService.redeem(req.currentUser.id, req.params.uid)
        );
    }),
};
