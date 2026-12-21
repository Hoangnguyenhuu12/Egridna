'use strict';

const express = require('express');
const router = express.Router();
const controller = require('./controller');

router.get('/coins', controller.wallet);
router.get('/coins/history', controller.history);
router.post('/coins/gift', controller.claimGift);
router.post('/coins/visit', controller.recordVisit);
router.post('/coins/shield', controller.buyShield);
router.post('/coins/:uid/refund', controller.refund);
router.post('/coins/:uid/undo', controller.undoEntry);
router.get('/rewards', controller.list);
router.post('/rewards', controller.create);
router.patch('/rewards/:uid', controller.update);
router.delete('/rewards/:uid', controller.remove);
router.post('/rewards/:uid/redeem', controller.redeem);

module.exports = router;
