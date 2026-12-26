'use strict';
/* The clubs and countries that are on the wheel by default. Names only: squad suggestions
   live in public/players.json, and any typed name is still accepted. */
const { CLUBS, NATIONS } = require('../public/js/rules.js'); // one list, shared with the page
const all = { clubs: CLUBS, nations: NATIONS };

module.exports = { all, getAll: () => all };
