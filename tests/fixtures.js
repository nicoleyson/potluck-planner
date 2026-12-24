// One made-up potluck, shared by the tests.
//   Nicole      started it, so she is the admin
//   Damian      a co-host, coming on his own
//   Fernando    coming with Dolly as "The Reyes family" (4 people)
//   Dolly       in Fernando's family
//   Constance   opened the link but hasn't replied
//   Jackie      can't come
//   Kristopher  coming on his own
//   Marianne    isn't on the site: a host added her by name
export const LINK = 'https://example.com/potluck/#pierogi-abc123defg';

export const people = {
  nicole: 'uid-nicole', damian: 'uid-damian', fernando: 'uid-fernando', dolly: 'uid-dolly',
  constance: 'uid-constance', jackie: 'uid-jackie', kristopher: 'uid-kristopher',
};

export function potluck() {
  return {
    meta: {
      name: 'Family Christmas Potluck',
      date: '2027-12-24',
      time: '17:00',
      place: "Marianne's house",
      theme: 'christmas',
      uid: people.nicole,
      createdAt: 1,
      cohosts: { [people.damian]: true },
      categories: {
        mains: { name: 'Mains', want: 3, order: 0 },
        sides: { name: 'Sides', want: 2, order: 1 },
        desserts: { name: 'Desserts', want: 2, order: 2 },
        supplies: { name: 'Supplies', want: 0, order: 3 },
      },
    },
    members: {
      [people.nicole]: { name: 'Nicole', rsvp: 'yes' },
      [people.damian]: { name: 'Damian', rsvp: 'yes' },
      [people.fernando]: { name: 'Fernando', rsvp: 'yes', group: 'reyes' },
      [people.dolly]: { name: 'Dolly', rsvp: 'yes', group: 'reyes' },
      [people.constance]: { name: 'Constance' },
      [people.jackie]: { name: 'Jackie', rsvp: 'no' },
      [people.kristopher]: { name: 'Kristopher', rsvp: 'yes' },
    },
    groups: {
      reyes: { name: 'The Reyes family', size: 4, uid: people.fernando },
    },
    guests: {
      g1: { name: 'Marianne', size: 1, by: people.nicole },
    },
    dishes: {
      d1: { dish: 'Roast ham', cat: 'mains', uid: people.nicole, name: 'Nicole', ts: 1 },
      d2: { dish: 'Lumpia', cat: 'mains', uid: people.fernando, name: 'Fernando', ts: 2 },
      d3: { dish: 'Garlic rice', cat: 'sides', uid: people.dolly, name: 'Dolly', ts: 3 },
      d4: { dish: 'Leche flan', cat: 'desserts', uid: '', name: 'Marianne', by: people.nicole, ts: 4 },
      d5: { dish: 'Paper plates', cat: 'supplies', uid: '', name: '', by: people.nicole, ts: 5 },
      d6: { dish: 'Bag of ice', cat: 'supplies', uid: '', name: '', by: people.damian, ts: 6 },
      d7: { dish: 'Pancit', cat: 'mains', uid: people.kristopher, name: 'Kristopher', ts: 7 },
    },
  };
}
