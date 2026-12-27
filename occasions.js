/* Everything you may want to change lives here: the occasions, their words, and the places. */

/* star: the colour of the stars, as red, green, blue from 0 to 1. Leave it out for many colours.
   tune: 28 notes, in semitones from F. One note plays for each star you catch, and the last one at dawn. */
const AULD_LANG_SYNE = [-5, 0, 0, 0, 4, 2, 0, 2, 4, 0, 0, 4, 7, 9, 9, 7, 4, 4, 0, 2, 0, 2, 4, 0, -3, -3, -5, 0];
const LITTLE_TUNE = [0, 2, 4, 7, 9, 7, 4, 2, 0, 4, 7, 9, 12, 9, 7, 4, 2, 4, 7, 9, 7, 4, 2, -3, 0, 2, 4, 0];

window.OCCASIONS = {
  newyear: {
    label: 'New Year',
    greet: 'Happy New Year',
    wish: 'Wishing you a year worth staying up for.',
    star: [1, 0.8, 0.46],
    tune: AULD_LANG_SYNE,
    countdown: true,
  },
  birthday: { label: 'Birthday', greet: 'Happy birthday', wish: 'The whole sky turned up for you.', star: [1, 0.62, 0.74], tune: LITTLE_TUNE },
  diwali: {
    label: 'Diwali',
    greet: 'Happy Diwali',
    wish: 'May your home be full of light and the people you love.',
    star: [1, 0.62, 0.26],
    tune: LITTLE_TUNE,
  },
  holi: { label: 'Holi', greet: 'Happy Holi', wish: 'Wishing you a bright and colourful year.', tune: LITTLE_TUNE },
  eid: { label: 'Eid', greet: 'Eid Mubarak', wish: 'Wishing you and your family peace and joy.', star: [0.62, 1, 0.8], tune: LITTLE_TUNE },
  christmas: {
    label: 'Christmas',
    greet: 'Merry Christmas',
    wish: 'Wishing you a day full of light and good company.',
    star: [1, 0.86, 0.6],
    tune: LITTLE_TUNE,
  },
  thanks: { label: 'Thank you', greet: 'Thank you', wish: 'You made a difference, and I noticed.', star: [0.6, 0.86, 1], tune: LITTLE_TUNE },
  hello: {
    label: 'Just because',
    greet: 'Thinking of you',
    wish: 'No reason. I just wanted you to look up.',
    star: [0.82, 0.7, 1],
    tune: LITTLE_TUNE,
  },
};

/* Where the sun comes up at the end: latitude, longitude. */
window.PLACES = {
  australia: ['Australia', -33, 144],
  newzealand: ['New Zealand', -40, 175],
  india: ['India', 20, 78],
  srilanka: ['Sri Lanka', 7, 81],
  pakistan: ['Pakistan', 30, 70],
  bangladesh: ['Bangladesh', 23, 90],
  nepal: ['Nepal', 28, 84],
  singapore: ['Singapore and Malaysia', 3, 103],
  indonesia: ['Indonesia', -6, 110],
  philippines: ['Philippines', 13, 122],
  china: ['China', 32, 112],
  japan: ['Japan', 36, 138],
  korea: ['Korea', 36, 128],
  gulf: ['The Gulf', 25, 53],
  turkey: ['Türkiye', 39, 33],
  europe: ['Europe', 48, 10],
  uk: ['UK and Ireland', 53, -3],
  nigeria: ['West Africa', 8, 5],
  kenya: ['East Africa', -1, 37],
  southafrica: ['South Africa', -28, 27],
  useast: ['US, east', 38, -79],
  uscentral: ['US, central', 37, -95],
  uswest: ['US, west', 37, -120],
  canada: ['Canada', 46, -78],
  mexico: ['Mexico', 20, -100],
  brazil: ['Brazil', -18, -46],
  argentina: ['Argentina', -34, -62],
};
