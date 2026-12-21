'use strict';

// Egridna: the chat with AI that adds and changes tasks, projects, notes and
// habits through the MCP tools. See service.js.
const routes = require('./routes');
const chatService = require('./service');

module.exports = { routes, chatService };
