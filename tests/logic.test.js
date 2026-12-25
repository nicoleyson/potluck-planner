import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';
import { potluck, people, LINK } from './fixtures.js';

describe('lists and plurals', () => {
  test('one name stands alone', () => assert.equal(L.listText(['Nicole']), 'Nicole'));
  test('two names are joined with "and"', () => assert.equal(L.listText(['Nicole', 'Damian']), 'Nicole and Damian'));
  test('three names use commas, then "and"', () =>
    assert.equal(L.listText(['Nicole', 'Damian', 'Fernando']), 'Nicole, Damian and Fernando'));
  test('nothing gives an empty string', () => assert.equal(L.listText([]), ''));
  test('plural adds an s', () => assert.equal(L.plural(2, 'guest'), '2 guests'));
  test('plural leaves one alone', () => assert.equal(L.plural(1, 'guest'), '1 guest'));
  test('plural takes an irregular word', () => assert.equal(L.plural(3, 'dish', 'dishes'), '3 dishes'));
  test('plural of zero', () => assert.equal(L.plural(0, 'dish', 'dishes'), '0 dishes'));
});

describe('who runs the potluck', () => {
  test('the person who started it hosts by default', () => {
    const { meta, members } = potluck();
    assert.equal(L.hostUid(meta), people.nicole);
    assert.equal(L.hostName(meta, members), 'Nicole');
    assert.equal(L.roleOf(meta, people.nicole), 'Host');
  });

  test('a co-host is labelled as one', () => {
    const { meta } = potluck();
    assert.equal(L.roleOf(meta, people.damian), 'Co-host');
  });

  test('an ordinary guest has no label', () => {
    const { meta } = potluck();
    assert.equal(L.roleOf(meta, people.kristopher), '');
  });

  test('picking Fernando makes him the host and Nicole the admin', () => {
    const { meta, members } = potluck();
    meta.host = people.fernando;
    meta.cohosts[people.fernando] = true;
    assert.equal(L.hostUid(meta), people.fernando);
    assert.equal(L.hostName(meta, members), 'Fernando');
    assert.equal(L.roleOf(meta, people.fernando), 'Host');
    assert.equal(L.roleOf(meta, people.nicole), 'Admin');
    assert.equal(L.roleOf(meta, people.damian), 'Co-host');
  });

  test('a host typed by name needs no account', () => {
    const { meta, members } = potluck();
    meta.hostName = 'Marianne';
    assert.equal(L.hostUid(meta), '');
    assert.equal(L.hostName(meta, members), 'Marianne');
    assert.equal(L.roleOf(meta, people.nicole), 'Admin');
  });

  test('a typed name wins over a picked person', () => {
    const { meta, members } = potluck();
    meta.host = people.fernando;
    meta.hostName = 'Marianne';
    assert.equal(L.hostName(meta, members), 'Marianne');
    assert.notEqual(L.roleOf(meta, people.fernando), 'Host');
  });

  test('a picked host who has left the list has no name to show', () => {
    const { meta, members } = potluck();
    meta.host = 'uid-gone';
    assert.equal(L.hostName(meta, members), '');
  });

  test('the admin and co-hosts can run it; guests cannot', () => {
    const { meta } = potluck();
    assert.equal(L.canRun(meta, people.nicole), true);
    assert.equal(L.canRun(meta, people.damian), true);
    assert.equal(L.canRun(meta, people.constance), false);
    assert.equal(L.canRun(meta, ''), false);
  });

  test('a co-host flag that is not exactly true gives no power', () => {
    const { meta } = potluck();
    meta.cohosts[people.jackie] = 'yes';
    assert.equal(L.canRun(meta, people.jackie), false);
  });

  test('nothing breaks before the potluck has loaded', () => {
    assert.equal(L.hostUid(undefined), '');
    assert.equal(L.hostName(null), '');
    assert.equal(L.roleOf(undefined, people.nicole), '');
    assert.equal(L.canRun(null, people.nicole), false);
  });
});

describe('categories and dishes', () => {
  test('categories come back in the order the host set', () => {
    const { meta } = potluck();
    meta.categories.desserts.order = -1;
    assert.deepEqual(L.categories(meta).map((c) => c.name), ['Desserts', 'Mains', 'Sides', 'Supplies']);
  });

  test('a potluck with no categories has none', () => assert.deepEqual(L.categories({}), []));

  test('a request is a dish with nobody on it', () => {
    assert.equal(L.isRequest({ uid: '', name: '' }), true);
    assert.equal(L.isRequest({ uid: '', name: 'Marianne' }), false);
    assert.equal(L.isRequest({ uid: people.nicole, name: 'Nicole' }), false);
  });

  test('games, music and supplies are not food', () => {
    for (const name of ['Entertainment', 'Games', 'Board games and music', 'Activities', 'Supplies', 'Plates and cups', 'Decorations']) {
      assert.equal(L.isFood({ name }), false, name);
    }
  });
  test('everything else is food', () => {
    for (const name of ['Mains', 'Sides', 'Desserts', 'Drinks', 'Appetizers', 'Fungi dishes', 'Other']) {
      assert.equal(L.isFood({ name }), true, name);
    }
    assert.equal(L.isFood(undefined), true);
  });
  test('a games section with no target stays out of the dish count', () => {
    const p = potluck();
    p.meta.categories.fun = { name: 'Entertainment', want: 0, order: 9 };
    const before = L.dishTotals(L.dishesByCategory(potluck().meta, potluck().dishes));
    assert.deepEqual(L.dishTotals(L.dishesByCategory(p.meta, p.dishes)), before);
    p.dishes.g1 = { dish: 'Steam Deck', cat: 'fun', uid: people.damian, name: 'Damian', ts: 9 };
    const after = L.dishTotals(L.dishesByCategory(p.meta, p.dishes));
    assert.equal(after.needed, before.needed);
    assert.equal(after.total, before.total);
  });

  test('the button only says "dish" for food', () => {
    assert.equal(L.saveLabel({ who: 'me', food: true }), 'Add my dish');
    assert.equal(L.saveLabel({ who: 'me', food: false }), 'Add it');
    assert.equal(L.saveLabel({ who: 'uid:uid-damian', food: true }), 'Assign dish');
    assert.equal(L.saveLabel({ who: 'other', food: false }), 'Assign it');
    assert.equal(L.saveLabel({ who: 'open', food: false }), 'Add to the list');
    assert.equal(L.saveLabel({ editing: true, who: 'me', food: false }), 'Save changes');
    assert.equal(L.saveLabel(), 'Add my dish');
  });
  test('the note after saving only says "dish" for food', () => {
    assert.equal(L.savedText({ who: 'me', food: true }), 'Dish added');
    assert.equal(L.savedText({ who: 'me', food: false }), 'Added');
    assert.equal(L.savedText({ who: 'other', food: true }), 'Dish assigned');
    assert.equal(L.savedText({ who: 'other', food: false }), 'Assigned');
    assert.equal(L.savedText({ who: 'open', food: true }), 'Added to the list');
    assert.equal(L.savedText({ editing: true, food: false }), 'Changes saved');
  });

  test('a section set to no limit has no number to reach', () => {
    assert.equal(L.cleanWant(4, true), 0);
    assert.equal(L.cleanWant('', true), 0);
    assert.equal(L.cleanWant('3'), 3);
    assert.equal(L.cleanWant(''), 0);
    assert.equal(L.cleanWant('lots'), 0);
    assert.equal(L.cleanWant(-2), 0);
    assert.equal(L.cleanWant(99), 30);
  });
  test('a food section with no limit is never short, but its dishes still count', () => {
    const p = potluck();
    const before = L.dishTotals(L.dishesByCategory(p.meta, p.dishes));
    p.meta.categories.drinks = { name: 'Drinks', want: 0, order: 8 };
    const empty = L.dishesByCategory(p.meta, p.dishes).find((g) => g.id === 'drinks');
    assert.equal(empty.open, 0);
    assert.deepEqual(L.dishTotals(L.dishesByCategory(p.meta, p.dishes)), before);
    p.dishes.x1 = { dish: 'Eggnog', cat: 'drinks', uid: people.damian, name: 'Damian', ts: 9 };
    p.dishes.x2 = { dish: 'Soda', cat: 'drinks', uid: people.nicole, name: 'Nicole', ts: 10 };
    const after = L.dishTotals(L.dishesByCategory(p.meta, p.dishes));
    assert.equal(after.needed, before.needed);
    assert.equal(after.total, before.total + 2);
  });

  test('each category knows what is taken, open and asked for', () => {
    const { meta, dishes } = potluck();
    const by = Object.fromEntries(L.dishesByCategory(meta, dishes).map((g) => [g.id, g]));
    assert.deepEqual([by.mains.taken, by.mains.open, by.mains.requests], [3, 0, 0]);
    assert.deepEqual([by.sides.taken, by.sides.open, by.sides.requests], [1, 1, 0]);
    assert.deepEqual([by.desserts.taken, by.desserts.open, by.desserts.requests], [1, 1, 0]);
    assert.deepEqual([by.supplies.taken, by.supplies.open, by.supplies.requests], [0, 0, 2]);
  });

  test('a dish assigned by name counts as taken', () => {
    const { meta, dishes } = potluck();
    const desserts = L.dishesByCategory(meta, dishes).find((g) => g.id === 'desserts');
    assert.equal(desserts.dishes[0].name, 'Marianne');
    assert.equal(desserts.taken, 1);
  });

  test('dishes are listed oldest first', () => {
    const { meta, dishes } = potluck();
    const mains = L.dishesByCategory(meta, dishes).find((g) => g.id === 'mains');
    assert.deepEqual(mains.dishes.map((d) => d.dish), ['Roast ham', 'Lumpia', 'Pancit']);
  });

  test('a dish in a deleted category shows under "Other"', () => {
    const { meta, dishes } = potluck();
    delete meta.categories.sides;
    const other = L.dishesByCategory(meta, dishes).at(-1);
    assert.equal(other.name, 'Other');
    assert.deepEqual(other.dishes.map((d) => d.dish), ['Garlic rice']);
  });

  test('more dishes than asked for never gives negative open spots', () => {
    const { meta, dishes } = potluck();
    meta.categories.mains.want = 1;
    const mains = L.dishesByCategory(meta, dishes).find((g) => g.id === 'mains');
    assert.equal(mains.open, 0);
  });

  test('totals count wanted dishes and what is still missing', () => {
    const { meta, dishes } = potluck();
    assert.deepEqual(L.dishTotals(L.dishesByCategory(meta, dishes)), { total: 9, needed: 4 });
  });

  test('the summary says how many are still needed', () => {
    const { meta, dishes } = potluck();
    assert.equal(L.summaryText(L.dishesByCategory(meta, dishes)), '4 of 9 dishes still needed.');
  });

  test('the summary handles exactly one missing dish', () => {
    const { meta } = potluck();
    meta.categories = { mains: { name: 'Mains', want: 2, order: 0 } };
    const dishes = { d1: { dish: 'Roast ham', cat: 'mains', uid: people.nicole, name: 'Nicole' } };
    assert.equal(L.summaryText(L.dishesByCategory(meta, dishes)), '1 of 2 dishes still needed.');
  });

  test('the summary celebrates when everything is covered', () => {
    const { meta } = potluck();
    meta.categories = { mains: { name: 'Mains', want: 1, order: 0 } };
    const dishes = { d1: { dish: 'Roast ham', cat: 'mains', uid: people.nicole, name: 'Nicole' } };
    assert.equal(L.summaryText(L.dishesByCategory(meta, dishes)), 'Every dish is covered. Extras are still welcome.');
  });

  test('the summary is empty when nothing is wanted or listed', () => {
    assert.equal(L.summaryText(L.dishesByCategory({ categories: { a: { name: 'Mains', want: 0, order: 0 } } }, {})), '');
  });

  test("a person's dishes are found by their account", () => {
    const { dishes } = potluck();
    assert.deepEqual(L.dishesOf(dishes, [people.nicole]), ['Roast ham']);
    assert.deepEqual(L.dishesOf(dishes, [people.constance]), []);
  });

  test("a family's dishes combine everyone in it", () => {
    const { dishes } = potluck();
    assert.deepEqual(L.dishesOf(dishes, [people.fernando, people.dolly]), ['Lumpia', 'Garlic rice']);
  });

  test('dishes put down by name are found by that name', () => {
    const { dishes } = potluck();
    assert.deepEqual(L.dishesForName(dishes, 'Marianne'), ['Leche flan']);
  });

  test('matching a name ignores capitals and stray spaces', () => {
    const { dishes } = potluck();
    assert.deepEqual(L.dishesForName(dishes, '  marianne '), ['Leche flan']);
  });

  test("a name never picks up a signed-in person's dishes or open requests", () => {
    const { dishes } = potluck();
    assert.deepEqual(L.dishesForName(dishes, 'Nicole'), []);
    assert.deepEqual(L.dishesForName(dishes, ''), []);
  });
});

describe("who's coming", () => {
  test('the head count adds solo guests, family sizes and people added by name', () => {
    // Nicole, Damian, Kristopher (3) + the Ysons (4) + Marianne (1)
    assert.equal(L.whoIsComing(potluck()).headcount, 8);
  });

  test('someone who only opened the link is not counted', () => {
    const who = L.whoIsComing(potluck());
    assert.deepEqual(who.noReply.map((p) => p.name), ['Constance']);
    assert.equal(who.solo.some((p) => p.name === 'Constance'), false);
  });

  test("someone who can't come is listed apart and not counted", () => {
    const who = L.whoIsComing(potluck());
    assert.deepEqual(who.cantCome.map((p) => p.name), ['Jackie']);
  });

  test('solo guests are in alphabetical order', () => {
    assert.deepEqual(L.whoIsComing(potluck()).solo.map((p) => p.name), ['Damian', 'Kristopher', 'Nicole']);
  });

  test('a family is one row with its members', () => {
    const [ysons] = L.whoIsComing(potluck()).families;
    assert.equal(ysons.name, 'The Ysons');
    assert.equal(ysons.count, 4);
    assert.deepEqual(ysons.people.map((p) => p.name), ['Dolly', 'Fernando']);
  });

  test('a family counts its members when more of them are coming than its size says', () => {
    const p = potluck();
    p.groups.ysons.size = 1;
    assert.equal(L.whoIsComing(p).families[0].count, 2);
  });

  test('a family with nobody coming is not counted', () => {
    const p = potluck();
    p.members[people.fernando].rsvp = 'no';
    p.members[people.dolly].rsvp = '';
    const who = L.whoIsComing(p);
    assert.equal(who.families.length, 0);
    assert.equal(who.headcount, 4);
  });

  test('a family still counts in full when one member drops out', () => {
    const p = potluck();
    p.members[people.dolly].rsvp = 'no';
    const who = L.whoIsComing(p);
    assert.equal(who.families[0].count, 4);
    assert.deepEqual(who.families[0].people.map((x) => x.name), ['Fernando']);
  });

  test("a family's dishes include a member who hasn't replied", () => {
    const p = potluck();
    p.members[people.dolly].rsvp = '';
    const [ysons] = L.whoIsComing(p).families;
    assert.deepEqual(L.dishesOf(p.dishes, ysons.uids), ['Lumpia', 'Garlic rice']);
  });

  test('someone whose group was deleted counts on their own', () => {
    const p = potluck();
    delete p.groups.ysons;
    const who = L.whoIsComing(p);
    assert.equal(who.families.length, 0);
    assert.equal(who.headcount, 6);
  });

  test('a person added by name counts as coming', () => {
    const who = L.whoIsComing(potluck());
    assert.deepEqual(who.added, [{ id: 'g1', name: 'Marianne', count: 1 }]);
  });

  test('a couple added by name counts as two', () => {
    const p = potluck();
    p.guests.g2 = { name: 'Constance and Jackie Sr.', size: 2, by: people.nicole };
    assert.equal(L.whoIsComing(p).headcount, 10);
  });

  test('a bad size on an added person falls back to one, and is capped at thirty', () => {
    const p = potluck();
    p.guests.g1.size = 'lots';
    p.guests.g2 = { name: 'Kristopher\'s team', size: 500, by: people.nicole };
    const who = L.whoIsComing(p);
    assert.deepEqual(who.added.map((g) => g.count), [30, 1]);
  });

  test('a member with no name shows as "Guest"', () => {
    const p = potluck();
    delete p.members[people.kristopher].name;
    assert.ok(L.whoIsComing(p).solo.some((x) => x.name === 'Guest'));
  });

  test('an empty potluck has nobody', () => {
    const who = L.whoIsComing({});
    assert.equal(who.headcount, 0);
    assert.deepEqual([who.solo, who.families, who.added, who.noReply, who.cantCome], [[], [], [], [], []]);
    assert.equal(L.whoIsComing().headcount, 0);
  });

  test('the head count reads naturally', () => {
    assert.equal(L.headcountText(0), 'Nobody yet');
    assert.equal(L.headcountText(1), '1 person');
    assert.equal(L.headcountText(8), '8 people');
  });
});

describe('dates', () => {
  const ev = { date: '2027-12-24', time: '17:00' };

  test('the date and time are written out', () =>
    assert.equal(L.whenText(ev, 'en-US').replace(/\s/g, ' '), 'Friday, December 24 at 5:00 PM'));
  test('a date with no time is just the day', () =>
    assert.equal(L.whenText({ date: '2027-12-24' }, 'en-US'), 'Friday, December 24'));
  test('no date gives nothing', () => {
    assert.equal(L.whenText({}, 'en-US'), '');
    assert.equal(L.whenText(undefined), '');
  });

  test('the countdown says "Today" on the day', () =>
    assert.equal(L.countdownText(ev, new Date(2027, 11, 24, 9)), 'Today'));
  test('the countdown says "Today" even late that night', () =>
    assert.equal(L.countdownText(ev, new Date(2027, 11, 24, 23, 59)), 'Today'));
  test('the countdown says "Tomorrow" the day before', () =>
    assert.equal(L.countdownText(ev, new Date(2027, 11, 23, 22)), 'Tomorrow'));
  test('the countdown counts days', () =>
    assert.equal(L.countdownText(ev, new Date(2027, 11, 14)), 'In 10 days'));
  test('the countdown crosses a year end', () =>
    assert.equal(L.countdownText({ date: '2028-01-02' }, new Date(2027, 11, 30)), 'In 3 days'));
  test('the countdown disappears once the day has passed', () =>
    assert.equal(L.countdownText(ev, new Date(2027, 11, 25)), ''));
  test('no date means no countdown', () => assert.equal(L.countdownText({}, new Date()), ''));
});

describe('closing a potluck after its day', () => {
  const ev = { date: '2027-12-24', uid: 'nicole' };
  const members = { nicole: { name: 'Nicole' }, damian: { name: 'Damian' } };

  test('it is open before the day', () => assert.equal(L.isOver(ev, new Date(2027, 11, 20)), false));
  test('it is open all day on the day', () =>
    assert.equal(L.isOver(ev, new Date(2027, 11, 24, 23, 59, 59)), false));
  test('it is over at midnight', () => assert.equal(L.isOver(ev, new Date(2027, 11, 25, 0, 0)), true));
  test('it is over a year later', () => assert.equal(L.isOver(ev, new Date(2028, 11, 24)), true));
  test('a day at the end of a month ends properly', () => {
    assert.equal(L.isOver({ date: '2027-12-31' }, new Date(2027, 11, 31, 20)), false);
    assert.equal(L.isOver({ date: '2027-12-31' }, new Date(2028, 0, 1)), true);
  });
  test('a potluck with no date never ends', () => {
    assert.equal(L.isOver({}, new Date(2099, 0, 1)), false);
    assert.equal(L.isOver({ date: '' }, new Date(2099, 0, 1)), false);
    assert.equal(L.isOver(null, new Date(2099, 0, 1)), false);
  });
  test('a date that makes no sense never ends', () =>
    assert.equal(L.isOver({ date: 'soon' }, new Date(2099, 0, 1)), false));

  const after = new Date(2027, 11, 26);
  test('anyone can join before it ends', () =>
    assert.equal(L.canJoin(ev, members, 'constance', new Date(2027, 11, 24, 18)), true));
  test('someone new cannot join after it ends', () =>
    assert.equal(L.canJoin(ev, members, 'constance', after), false));
  test('someone already on the list can still open it', () =>
    assert.equal(L.canJoin(ev, members, 'damian', after), true));
  test('the admin can always open it, even if their entry is gone', () =>
    assert.equal(L.canJoin(ev, {}, 'nicole', after), true));
  test('someone new can join a potluck with no date at any time', () =>
    assert.equal(L.canJoin({ uid: 'nicole' }, members, 'constance', after), true));
  test('an empty list of people lets nobody new in after it ends', () =>
    assert.equal(L.canJoin(ev, undefined, 'jackie', after), false));
});

describe('the invitation', () => {
  const invite = (change = () => {}) => {
    const p = potluck();
    change(p);
    return L.inviteText({ ...p, link: LINK, locale: 'en-US' }).replace(/[\u202f\u00a0]/g, ' ');
  };

  test('it has the name, when, where, host and link', () => {
    assert.equal(invite(), [
      "You're invited to Family Christmas Potluck!",
      "Friday, December 24 at 5:00 PM, Marianne's house",
      'Hosted by Nicole',
      '',
      "Tap the link to say you're coming and pick what to bring:",
      LINK,
    ].join('\n'));
  });

  test('it names a host who was typed in', () =>
    assert.match(invite((p) => { p.meta.hostName = 'Marianne'; }), /^Hosted by Marianne$/m));

  test('it names a host who was picked', () =>
    assert.match(invite((p) => { p.meta.host = people.fernando; }), /^Hosted by Fernando$/m));

  test('it leaves out a missing place', () =>
    assert.match(invite((p) => { delete p.meta.place; }), /^Friday, December 24 at 5:00 PM$/m));

  test('it leaves out the when-and-where line if there is neither', () => {
    const text = invite((p) => { delete p.meta.place; delete p.meta.date; delete p.meta.time; });
    assert.equal(text.split('\n')[1], 'Hosted by Nicole');
  });

  test('it always ends with the link', () => assert.ok(invite().endsWith(LINK)));
  test('it never has two blank lines in a row', () => assert.doesNotMatch(invite(), /\n\n\n/));
});

describe('the reminder', () => {
  const remind = (change = () => {}, now = new Date(2027, 11, 14)) => {
    const p = potluck();
    change(p);
    return L.reminderText({ ...p, link: LINK, locale: 'en-US', now }).replace(/[\u202f\u00a0]/g, ' ');
  };

  test('it lists what is missing and who has not replied', () => {
    assert.equal(remind(), [
      'Family Christmas Potluck is on Friday, December 24 at 5:00 PM.',
      'Still needed: 1 more for Sides; 1 more for Desserts; Paper plates, Bag of ice.',
      "Haven't heard from: Constance.",
      '',
      "Tap the link to say you're coming and pick what to bring:",
      LINK,
    ].join('\n'));
  });

  test('it never chases someone who said they cannot come', () =>
    assert.doesNotMatch(remind(), /Jackie/));

  test('it never chases someone a host added by name', () =>
    assert.doesNotMatch(remind(), /Haven't heard from:.*Marianne/));

  test('it lists several people who have not replied', () => {
    const text = remind((p) => { delete p.members[people.damian].rsvp; delete p.members[people.kristopher].rsvp; });
    assert.match(text, /Haven't heard from: Constance, Damian and Kristopher\./);
  });

  test('it drops the no-reply line when everyone has answered', () =>
    assert.doesNotMatch(remind((p) => { p.members[people.constance].rsvp = 'yes'; }), /Haven't heard/));

  test('it says so when every dish is covered', () => {
    const text = remind((p) => {
      p.meta.categories = { mains: { name: 'Mains', want: 1, order: 0 } };
      p.dishes = { d1: { dish: 'Roast ham', cat: 'mains', uid: people.nicole, name: 'Nicole' } };
    });
    assert.match(text, /Every dish is covered\. Extras are still welcome\./);
    assert.doesNotMatch(text, /Still needed/);
  });

  test('it says "today" on the day', () =>
    assert.match(remind(undefined, new Date(2027, 11, 24, 8)), /^Family Christmas Potluck is today!/));
  test('it says "tomorrow" the day before', () =>
    assert.match(remind(undefined, new Date(2027, 11, 23)), /^Family Christmas Potluck is tomorrow!/));
  test('it still reads well with no date', () =>
    assert.match(remind((p) => { delete p.meta.date; }), /^A reminder about Family Christmas Potluck\./));
  test('it ends with the link', () => assert.ok(remind().endsWith(LINK)));
});

describe('what is still needed', () => {
  test('a category with open spots and requests lists both', () => {
    const p = potluck();
    p.meta.categories.supplies.want = 3;
    const needed = L.stillNeeded(L.dishesByCategory(p.meta, p.dishes));
    assert.ok(needed.includes('1 more for Supplies, Paper plates, Bag of ice'));
  });

  test('full categories are left out', () => {
    const p = potluck();
    const needed = L.stillNeeded(L.dishesByCategory(p.meta, p.dishes));
    assert.equal(needed.some((line) => line.includes('Mains')), false);
  });

  test('nothing missing gives an empty list', () => {
    const meta = { categories: { mains: { name: 'Mains', want: 0, order: 0 } } };
    assert.deepEqual(L.stillNeeded(L.dishesByCategory(meta, {})), []);
  });
});

describe('small checks', () => {
  test("an email becomes a database key by swapping dots for commas", () =>
    assert.equal(L.hostsKey('Dolly.Yson@Example.com'), 'dolly,yson@example,com'));
  test('a missing email gives an empty key', () => assert.equal(L.hostsKey(undefined), ''));

  test('a typed name is trimmed and tidied', () => assert.equal(L.cleanName('  Constance   Yson '), 'Constance Yson'));
  test('a typed name is cut to the limit', () => assert.equal(L.cleanName('Kristopher'.repeat(10)).length, 40));
  test('a longer limit can be asked for', () => assert.equal(L.cleanName('x'.repeat(100), 60).length, 60));
  test('only spaces is no name', () => assert.equal(L.cleanName('   '), ''));

  test('a party size is a whole number from 1 to 30', () => {
    assert.equal(L.cleanSize('4'), 4);
    assert.equal(L.cleanSize(2.6), 3);
    assert.equal(L.cleanSize(0), 1);
    assert.equal(L.cleanSize(-3), 1);
    assert.equal(L.cleanSize('many'), 1);
    assert.equal(L.cleanSize(99), 30);
  });
});
