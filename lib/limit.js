'use strict';
/* Rate limits kept in the shared store, so every server instance counts together. */
const { RoomError } = require('./rooms');

const LIMITS = {                       // [attempts, window in seconds]
  register: [5, 3600],                 // new accounts per address
  create: [20, 3600],                  // new rooms per address
  join: [60, 600],                     // joins per address (slows room code guessing)
  login: [8, 600],                     // attempts per username from one address
  loginAddress: [30, 600],             // attempts from one address across usernames
};

/** The caller's address as set by the host (Vercel), or null when unknown (tests, direct calls). */
const clientIp = (headers = {}) => headers['x-real-ip'] || String(headers['x-forwarded-for'] || '').split(',')[0].trim() || null;

async function limit(store, rule, who) {
  const [max, window] = LIMITS[rule];
  if (await store.hit(`rl:${rule}:${who}`, window) > max) throw new RoomError('Too many attempts. Try again later.', 429);
}

module.exports = { LIMITS, clientIp, limit };
