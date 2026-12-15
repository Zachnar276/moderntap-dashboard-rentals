// Owner portfolios: every home one owner group rents through Twiddy, shown together on /homes/SLUG
// so a guest at one house can find (and book) the others.
// Nothing here is secret: it is the same public information as each home's Twiddy listing.
// Photos (img/homes/PROPERTY_ID.webp) were taken independently for the owners, who allow their use here.
// Owners' names never appear on guest pages; a portfolio has a guest-facing collection name instead.
//
// Rewards: homes with `reward` set show a returning-guest discount. Until the owners set the real
// numbers and Twiddy sets up the codes, percent and code stay as visible placeholders.
window.MT_PORTFOLIOS = {
  'beach-clubs': {
    name: 'The Beach Club Collection',          // working name: confirm with the owners
    namePlaceholder: true,
    intro: 'Oceanfront and soundfront homes in Duck and Corolla, all from the same owners and all booked through Twiddy.',
    rewards: {
      title: 'Returning-guest rewards',
      text: 'Stayed with us before, or staying now? Save on spring, fall and winter weeks at any home marked Rewards.',
      fine: 'Off-season and shoulder-season weeks only. Not for peak summer weeks. Larger homes save a smaller percentage.',
      placeholder: true,                        // real percentages and codes come after the owners and Twiddy agree
    },
    twiddy: 'https://www.twiddy.com',
    homes: [
      { id: 'sts-001', code: 'EC3',   name: 'Sound to Sea Beach Club',        area: 'Corolla', spot: 'Oceanfront', beds: 16, sleeps: 40, url: '/outer-banks/corolla/pine-island-club/rentals/sound-to-sea-beach-club/',   reward: { percent: '[X%]', code: '[CODE]' } },
      { id: 'pib-001', code: 'ER009', name: 'Pine Island Beach Club',         area: 'Corolla', spot: 'Oceanfront', beds: 12, sleeps: 33, url: '/outer-banks/corolla/pine-island-reserve/rentals/pine-island-beach-club/' },
      { id: 'frw-001', code: 'E095',  name: 'Front Row',                      area: 'Corolla', spot: 'Oceanfront', beds: 9,  sleeps: 23, url: '/outer-banks/corolla/pine-island/rentals/front-row/' },
      { id: 'ocd-001', code: 'B107',  name: 'The Ocean Club of Duck',         area: 'Duck',    spot: 'Oceanfront', beds: 8,  sleeps: 22, url: '/outer-banks/duck/tuckahoe/rentals/the-ocean-club-of-duck/',          reward: { percent: '[X%]', code: '[CODE]' } },
      { id: 'ocf-001', code: 'BFS61', name: 'The Ocean Club at Four Seasons', area: 'Duck',    spot: 'Oceanfront', beds: 8,  sleeps: 28, url: '/outer-banks/duck/four-seasons/rentals/the-ocean-club-at-four-seasons/', reward: { percent: '[X%]', code: '[CODE]' } },
      { id: 'rcb-001', code: 'BFS68', name: 'Royal Caribbean II-Four Season', area: 'Duck',    spot: 'Oceanfront', beds: 8,  sleeps: 27, url: '/outer-banks/duck/four-seasons/rentals/royal-caribbean-iifour-season/' },
      { id: 'rbh-001', code: 'BFS67', name: 'Royal Bahamian',                 area: 'Duck',    spot: 'Oceanfront', beds: 8,  sleeps: 26, url: '/outer-banks/duck/four-seasons/rentals/royal-bahamian/' },
      { id: 'ssc-001', code: 'B174',  name: 'The Salt & Sound Club of Duck',  area: 'Duck',    spot: 'Soundfront', beds: 7,  sleeps: 20, url: '/outer-banks/duck/osprey-ridge/rentals/the-salt-sound-club-of-duck/',   reward: { percent: '[X%]', code: '[CODE]' } },
      // Just bought; not listed on Twiddy yet. Fill in id, area, beds, sleeps and url once it is.
      { id: '', code: 'YA200', name: 'Of Sound Mind', area: '', spot: '', beds: null, sleeps: null, url: '', comingSoon: true, reward: { percent: '[X%]', code: '[CODE]' } },
    ],
  },
};

// Which portfolio a house belongs to (used by the guest page to link "More homes from the same owners").
window.MT_PORTFOLIO_FOR = function (propertyId) {
  var all = window.MT_PORTFOLIOS;
  for (var slug in all) {
    if (all[slug].homes.some(function (h) { return h.id && h.id === propertyId; })) return slug;
  }
  return null;
};
