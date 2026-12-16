'use strict';

// Egridna: coins earned on task completion, and a shop of rewards the user
// sets for themselves.
const hooks = require('./hooks');
const routes = require('./routes');
const coins = require('./coins');
const rewardsService = require('./service');

hooks.register();

module.exports = { routes, coins, rewardsService };
