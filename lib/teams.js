'use strict';
/* The clubs and countries that are on the wheel by default. Names only: squad suggestions
   live in public/players.json, and any typed name is still accepted. */
const all = {
  clubs: ['Real Madrid', 'Barcelona', 'Man City', 'Liverpool', 'Arsenal', 'Bayern', 'PSG', 'Inter', 'Juventus', 'Chelsea', 'Man United', 'Atlético', 'AC Milan', 'Dortmund'],
  nations: ['Brazil', 'Argentina', 'France', 'England', 'Spain', 'Portugal', 'Germany', 'Netherlands', 'Italy', 'Belgium', 'Croatia', 'Morocco'],
};

module.exports = { all, getAll: () => all };
