/* Game rules used by both the page and the server. Change a rule here and both follow. */
(function (root) {
  const CLUBS = ['Real Madrid', 'Barcelona', 'Man City', 'Liverpool', 'Arsenal', 'Bayern', 'PSG', 'Inter', 'Juventus', 'Chelsea', 'Man United', 'Atlético', 'AC Milan', 'Dortmund'];
  const NATIONS = ['Brazil', 'Argentina', 'France', 'England', 'Spain', 'Portugal', 'Germany', 'Netherlands', 'Italy', 'Belgium', 'Croatia', 'Morocco'];
  // row order: attack first, goalkeeper last
  const FORM = {
    '4-3-3': [['LW', 'ST', 'RW'], ['CM', 'CM', 'CM'], ['LB', 'CB', 'CB', 'RB'], ['GK']],
    '4-4-2': [['ST', 'ST'], ['LM', 'CM', 'CM', 'RM'], ['LB', 'CB', 'CB', 'RB'], ['GK']],
    '4-2-3-1': [['ST'], ['LW', 'CAM', 'RW'], ['CDM', 'CDM'], ['LB', 'CB', 'CB', 'RB'], ['GK']],
    '4-1-4-1': [['ST'], ['LM', 'CM', 'CM', 'RM'], ['CDM'], ['LB', 'CB', 'CB', 'RB'], ['GK']],
    '4-1-2-3': [['LW', 'ST', 'RW'], ['CM', 'CM'], ['CDM'], ['LB', 'CB', 'CB', 'RB'], ['GK']],
    '4-2-4': [['LW', 'ST', 'ST', 'RW'], ['CM', 'CM'], ['LB', 'CB', 'CB', 'RB'], ['GK']],
    '3-5-2': [['ST', 'ST'], ['CAM'], ['LWB', 'CM', 'CM', 'RWB'], ['CB', 'CB', 'CB'], ['GK']],
    '3-4-3': [['LW', 'ST', 'RW'], ['LM', 'CM', 'CM', 'RM'], ['CB', 'CB', 'CB'], ['GK']],
    '5-3-2': [['ST', 'ST'], ['CM', 'CM', 'CM'], ['LWB', 'CB', 'CB', 'CB', 'RWB'], ['GK']],
  };
  const SKIPPED = 'Skipped', MIN_PRICE = 3, BUDGETS = [0, 80, 100, 140], ERAS = ['current', 'legends', 'both'];

  /** Same player however accents and capitals are typed. */
  const nameKey = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const priceOf = (prices, name) => (Object.hasOwn(prices, nameKey(name)) ? prices[nameKey(name)] : MIN_PRICE);
  const moneyLeft = (prices, budget, squad) => budget - squad.reduce((sum, v) => sum + (v && v !== SKIPPED ? priceOf(prices, v) : 0), 0);
  /** What may be spent on one pick: what is left, keeping the minimum price back for every other empty spot. */
  const maxSpend = (prices, budget, squad) => moneyLeft(prices, budget, squad) - MIN_PRICE * (squad.filter((v) => !v).length - 1);
  /** The players offered for a team: current squad, legends or both, without repeats. */
  function squadList(current, legends, era, kind, team) {
    const now = era === 'legends' ? [] : (current[kind] || {})[team] || [];
    const past = era === 'current' || !era ? [] : (legends[kind] || {})[team] || [];
    const have = new Set(now.map((x) => nameKey(x[0])));
    return now.concat(past.filter((x) => !have.has(nameKey(x[0]))));
  }
  /** Must a pick come from the list? Not if the list is short or has nobody left who can be picked. */
  const listBinds = (list, taken, affordable) => list.length >= 11 && list.some((x) => !taken.has(nameKey(x[0])) && affordable(x[0]));

  const RULES = { CLUBS, NATIONS, FORM, SKIPPED, MIN_PRICE, BUDGETS, ERAS, nameKey, priceOf, moneyLeft, maxSpend, squadList, listBinds };
  if (typeof module === 'object' && module.exports) module.exports = RULES; else root.RULES = RULES;
})(this);
