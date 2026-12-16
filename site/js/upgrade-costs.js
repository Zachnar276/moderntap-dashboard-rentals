/* Upgrade advisor: rough cost hints per review theme (theme ids from the ScoutThemes tab).
 *
 * These are ballpark ranges for a large Outer Banks rental home, written by hand as a starting point for a
 * conversation. They are NOT quotes and use no owner data. Edit freely; get local quotes before deciding.
 *
 * SKIP: themes an owner can't buy (where the home is, Twiddy's service, or upkeep that is already expected).
 */
(function (root) {
  var SKIP = ['location', 'views', 'beach_walk', 'twiddy_service', 'value', 'coming_back', 'clean', 'repairs'];

  var COSTS = {
    space:              'Major project (addition), quote needed',
    bedroom_setup:      '$500–2,000 per room (bunks, layout)',
    beds:               '$800–2,500 per bed (mattress + frame)',
    bathrooms:          '$8,000–25,000 per bathroom remodel',
    pool:               'Major project, quote needed',
    kiddie_pool:        'Major project, quote needed',
    pool_heat:          '$4,000–8,000 (heater or heat pump)',
    child_safety:       '$100–500 (gates, outlet covers, locks)',
    hot_tub:            '$8,000–15,000',
    theater:            '$3,000–15,000',
    game_room:          '$1,500–8,000',
    yard:               '$500–5,000',
    outdoor_living:     '$2,000–10,000 (furniture, shade)',
    outdoor_showers:    '$1,500–5,000 each',
    grill:              '$500–3,000',
    kitchen:            '$100–400 (kitchen basics restock)',
    labels:             'Under $100',
    doubled_appliances: '$2,000–6,000',
    ice_makers:         '$1,500–3,000 each',
    dining:             '$1,500–6,000 (bigger table, seating)',
    elevator:           'Major project, quote needed',
    mobility:           '$500–5,000 (grab bars, ramps, rails)',
    decor:              '$1,000–10,000',
    owner_care:         'Little cost: a personal touch',
    welcome_gifts:      '$30–100 per stay',
    beach_gear:         '$300–800',
    house_games:        '$100–500',
    baby_gear:          '$300–1,000 (cribs, high chairs)',
    sound:              '$300–2,000 (speakers)',
    tv_wifi:            '$300–1,500 (mesh Wi-Fi, streaming)',
    climate:            '$200–1,000 for fans; HVAC work needs a quote',
    parking:            'Major project, quote needed',
    pets:               'Policy change with Twiddy; $200–1,000 for supplies',
    pests:              '$300–1,200 a year (pest service)',
    quiet:              '$200–2,000 (rugs, door and window seals)',
    checkin:            'Little or no cost (clearer arrival guide)'
  };

  function canBuy(id) { return SKIP.indexOf(id) < 0; }
  function hint(id) { return COSTS[id] || 'Quote needed'; }

  var api = { SKIP: SKIP, COSTS: COSTS, canBuy: canBuy, hint: hint };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MTUpgradeCosts = api;
})(this);
