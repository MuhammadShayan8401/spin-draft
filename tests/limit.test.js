'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { MemoryStore, RedisStore } = require('../lib/store');
const { RoomManager } = require('../lib/rooms');
const { AccountManager } = require('../lib/accounts');
const { handle, handleAccount } = require('../lib/api');
const { getAll } = require('../lib/teams');

function setup() {
  let now = 1000;
  const store = new MemoryStore(() => now), mgr = new RoomManager(getAll, store, () => now);
  return { store, mgr, acc: new AccountManager(store, mgr, () => now), wait: (s) => { now += s; } };
}
const from = (ip) => ({ 'x-forwarded-for': `${ip}, 10.0.0.1` });

test('room creation is limited per address and opens again later', async () => {
  const { mgr, wait } = setup();
  const make = (ip) => handle(mgr, 'POST', [], {}, { name: 'A' }, from(ip));
  for (let i = 0; i < 20; i++) assert.equal((await make('1.1.1.1'))[0], 201);
  assert.equal((await make('1.1.1.1'))[0], 429);
  assert.equal((await make('2.2.2.2'))[0], 201);
  wait(3601);
  assert.equal((await make('1.1.1.1'))[0], 201);
});

test('sign-ups are limited per address', async () => {
  const { acc } = setup();
  const join = (n) => handleAccount(acc, 'POST', ['register'], { username: `user_${n}`, password: 'password123' }, from('3.3.3.3'));
  for (let i = 0; i < 5; i++) assert.equal((await join(i))[0], 201);
  assert.equal((await join(9))[0], 429);
});

test('wrong passwords from one address do not lock the owner out elsewhere', async () => {
  const { acc } = setup();
  await acc.register('victim', 'password123');
  for (let i = 0; i < 8; i++) await assert.rejects(() => acc.login('victim', 'nope-nope', 'attacker'), /Wrong/);
  await assert.rejects(() => acc.login('victim', 'password123', 'attacker'), /Too many/);
  assert.ok((await acc.login('victim', 'password123', 'home')).token);
});

test('RedisStore counts with an expiry set once', async () => {
  const sent = [];
  const store = new RedisStore('https://x', 't', async (_, o) => { sent.push(JSON.parse(o.body)); return { ok: true, json: async () => ({ result: 3 }) }; });
  assert.equal(await store.hit('rl:x', 60), 3);
  assert.deepEqual(sent, [['SET', 'kv:rl:x', '0', 'NX', 'EX', '60'], ['INCR', 'kv:rl:x']]);
});
