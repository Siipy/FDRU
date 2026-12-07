// The 27 EU member states that get a landing page at /countries/<slug>/.
// [ISO code, address slug, English name, language of the page (a code from LANGS in build-i18n.mjs),
//  seats in the European Parliament, 2024–2029 term (they add up to 720)]
// Belgium's page is in Dutch and Luxembourg's in French; Ireland's is in English. To change a
// country's language, change the third column and run `node tools/build-countries.mjs`.
export const COUNTRIES = [
  ['AT', 'austria',     'Austria',     'de', 20],
  ['BE', 'belgium',     'Belgium',     'nl', 22],
  ['BG', 'bulgaria',    'Bulgaria',    'bg', 17],
  ['HR', 'croatia',     'Croatia',     'hr', 12],
  ['CY', 'cyprus',      'Cyprus',      'el', 6],
  ['CZ', 'czechia',     'Czechia',     'cs', 21],
  ['DK', 'denmark',     'Denmark',     'da', 15],
  ['EE', 'estonia',     'Estonia',     'et', 7],
  ['FI', 'finland',     'Finland',     'fi', 15],
  ['FR', 'france',      'France',      'fr', 81],
  ['DE', 'germany',     'Germany',     'de', 96],
  ['GR', 'greece',      'Greece',      'el', 21],
  ['HU', 'hungary',     'Hungary',     'hu', 21],
  ['IE', 'ireland',     'Ireland',     'en', 14],
  ['IT', 'italy',       'Italy',       'it', 76],
  ['LV', 'latvia',      'Latvia',      'lv', 9],
  ['LT', 'lithuania',   'Lithuania',   'lt', 11],
  ['LU', 'luxembourg',  'Luxembourg',  'fr', 6],
  ['MT', 'malta',       'Malta',       'mt', 6],
  ['NL', 'netherlands', 'Netherlands', 'nl', 31],
  ['PL', 'poland',      'Poland',      'pl', 53],
  ['PT', 'portugal',    'Portugal',    'pt', 21],
  ['RO', 'romania',     'Romania',     'ro', 33],
  ['SK', 'slovakia',    'Slovakia',    'sk', 15],
  ['SI', 'slovenia',    'Slovenia',    'sl', 9],
  ['ES', 'spain',       'Spain',       'es', 61],
  ['SE', 'sweden',      'Sweden',      'sv', 21],
];
// For the sitemap (tools/build-i18n.mjs reads this).
export const COUNTRY_PATHS = ['/countries/', ...COUNTRIES.map(c => `/countries/${c[1]}/`)];
