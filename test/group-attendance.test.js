const test = require('node:test');
const assert = require('node:assert/strict');
const group = require('../js/group-attendance.js');
const data = require('../content/group/challenges.json');

const roster = (...names) => names.reduce(group.addMember, group.emptyState());
const names = (members) => members.map((member) => member.name);
const box = (value) => {
  const store = new Map(value == null ? [] : [[group.STORAGE_KEY, value]]);
  return { getItem: (key) => store.get(key) ?? null, setItem: (key, v) => store.set(key, String(v)) };
};

test.beforeEach(() => assert.equal(group.setChallenges(data), true));

test('a nickname keeps no phone number and no email, and is 20 characters at most', () => {
  for (const phone of [
    '0501234567',
    '050-1234567',
    '050-123-4567',
    '+972 50 123 4567',
    '972501234567',
    '(050) 123.4567'
  ]) {
    assert.deepEqual(names(roster('דני ' + phone).members), ['דני'], phone);
    assert.deepEqual(roster(phone).members, [], phone);
  }
  assert.deepEqual(names(roster('נועה noa.k@example.co.il').members), ['נועה']);
  assert.deepEqual(names(roster('  בר   7 ').members), ['בר 7']);
  assert.equal(roster('א'.repeat(50)).members[0].name.length, 20);
  for (const nothing of ['', '  ', null, undefined]) assert.deepEqual(roster(nothing).members, []);
});

test('a group has 40 members at most, and an id is never used twice', () => {
  let state = roster(...Array.from({ length: 45 }, (_, i) => 'חניך ' + i));
  assert.equal(state.members.length, 40);
  assert.equal(state.members[39].id, 'm40');
  state = group.removeMember(state, 'm40');
  state = group.addMember(state, 'חדש');
  assert.equal(state.members[39].id, 'm41');
});

test('marking the same date again replaces it, and the state given in is not changed', () => {
  const state = roster('דני', 'נועה', 'בר');
  const first = group.markPresent(state, '2026-12-20', ['m1', 'm2', 'm2', 'm9']);
  assert.deepEqual(first.sessions, [{ date: '2026-12-20', present: ['m1', 'm2'] }]);
  const again = group.markPresent(first, '2026-12-20', ['m3']);
  assert.deepEqual(again.sessions, [{ date: '2026-12-20', present: ['m3'] }]);
  assert.deepEqual(group.markPresent(again, '2026-12-20', []).sessions, []);
  assert.deepEqual(state.sessions, []);
  for (const bad of ['2026-02-30', '20.12.2026', '', null]) assert.equal(group.markPresent(state, bad, ['m1']), state);
});

test('the rate covers the last 28 days, today included', () => {
  let state = roster('דני', 'נועה');
  assert.equal(group.rate(state, 'm1', '2026-12-28'), null);
  state = group.markPresent(state, '2026-11-30', ['m2']); // 28 days ago: out
  assert.equal(group.rate(state, 'm2', '2026-12-28'), null);
  state = group.markPresent(state, '2026-12-01', ['m1']); // 27 days ago: in
  state = group.markPresent(state, '2026-12-14', ['m1', 'm2']);
  state = group.markPresent(state, '2026-12-28', ['m1']);
  state = group.markPresent(state, '2026-12-29', ['m2']); // tomorrow
  assert.equal(group.rate(state, 'm1', '2026-12-28'), 100);
  assert.equal(group.rate(state, 'm2', '2026-12-28'), 33);
});

test('missing: exactly 14 days since the last time counts, 13 does not, never came does not', () => {
  let state = roster('ארבעה עשר', 'שלושה עשר', 'לא הגיע מעולם');
  state = group.markPresent(state, '2026-12-14', ['m1']);
  state = group.markPresent(state, '2026-12-15', ['m2']);
  assert.deepEqual(names(group.missing(state, '2026-12-28')), ['ארבעה עשר']);
  assert.deepEqual(names(group.missing(state, '2026-12-27')), []);
  assert.deepEqual(names(group.missing(state, '2026-12-22', 7)), ['ארבעה עשר', 'שלושה עשר']);
  state = group.markPresent(state, '2026-12-28', ['m1']);
  assert.deepEqual(names(group.missing(state, '2026-12-28')), []);
});

test('the target is per person times who came that week, and at least half the group', () => {
  let state = roster('א', 'ב', 'ג', 'ד', 'ה');
  state = group.startChallenge(state, 'push-week', 'beginner', '2026-12-20');
  // Day one: nobody came yet, half of 5 rounded up is 3.
  assert.deepEqual(group.challengeStatus(state), { done: 0, target: 180, unit_he: 'חזרות', complete: false });
  state = group.markPresent(state, '2026-12-19', ['m1', 'm2', 'm3', 'm4', 'm5']); // the week before
  state = group.markPresent(state, '2026-12-21', ['m1']);
  assert.equal(group.challengeStatus(state).target, 180);
  state = group.markPresent(state, '2026-12-21', ['m1', 'm2', 'm3', 'm4', 'm5']);
  state = group.markPresent(state, '2026-12-26', ['m1', 'm2', 'm3', 'm4']); // last day of the week
  state = group.markPresent(state, '2026-12-27', ['m1']); // the week after
  assert.equal(group.challengeStatus(state).target, 270); // 60 × 4.5
  assert.equal(group.challengeStatus(group.startChallenge(state, 'push-week', 'advanced', '2026-12-20')).target, 675);
  const empty = group.startChallenge(group.emptyState(), 'push-week', 'beginner', '2026-12-20');
  assert.deepEqual([group.challengeStatus(empty).target, group.challengeStatus(empty).complete], [60, false]);
});

test('progress adds up to a finished challenge, and a repeated start does not lose it', () => {
  let state = group.startChallenge(roster('א', 'ב'), 'km-week', 'beginner', '2026-12-20'); // 3 km × 1
  state = group.addProgress(state, 0.1);
  state = group.addProgress(state, '0.2');
  assert.equal(group.challengeStatus(state).done, 0.3);
  for (const bad of ['abc', Number.NaN, Infinity, undefined]) assert.equal(group.addProgress(state, bad), state);
  assert.equal(group.startChallenge(state, 'km-week', 'beginner', '2026-12-20'), state);
  assert.equal(group.challengeStatus(group.addProgress(state, 2.7)).complete, true);
  assert.equal(group.challengeStatus(group.addProgress(state, -5)).done, 0);
  assert.equal(group.challengeStatus(group.startChallenge(state, 'km-week', 'beginner', '2026-12-27')).done, 0);
  assert.equal(group.startChallenge(state, 'no-such-week', 'beginner', '2026-12-20'), state);
  assert.equal(group.startChallenge(state, 'km-week', 'intermediate', '2026-12-20'), state);
  assert.equal(group.challengeStatus(group.emptyState()), null);
});

test('in the hanging week each level counts its own unit', () => {
  const unit = (level) =>
    group.challengeStatus(group.startChallenge(roster('א'), 'hang-week', level, '2026-12-20')).unit_he;
  assert.equal(unit('beginner'), 'שניות תלייה');
  assert.equal(unit('advanced'), 'עליות');
});

test('the weekly summary has counts and no nicknames', () => {
  let state = roster('דניאלה', 'נועם', 'ברק');
  state = group.markPresent(state, '2026-12-20', ['m1', 'm2', 'm3']);
  assert.equal(group.weekSummary(state, '2026-12-20'), 'סיכום שבוע: אימון אחד, ממוצע 3 חניכים');
  state = group.markPresent(state, '2026-12-22', ['m1', 'm2']);
  state = group.addProgress(group.startChallenge(state, 'squat-week', 'beginner', '2026-12-20'), 90);
  const text = group.weekSummary(state, '2026-12-20');
  assert.equal(text, 'סיכום שבוע: 2 אימונים, ממוצע 2.5 חניכים, אתגר שבוע סקוואטים: 90/250 חזרות');
  for (const member of state.members) assert.ok(!text.includes(member.name));
  assert.equal(group.weekSummary(state, '2026-12-27'), 'סיכום שבוע: 0 אימונים, ממוצע 0 חניכים');
});

test('new members survive the ID limit without reusing past attendance IDs', () => {
  for (const next of [1_000_000_000, 999_999_999, 999_999_998]) {
    for (const reload of [true, false]) {
      const sessions = [{ date: '2026-01-01', present: ['m1'] }];
      const storage = box(JSON.stringify({ next, sessions }));
      let state = group.load(storage);
      const added = ['Noa', 'Dan', 'Tal'];
      for (const name of added) {
        state = group.addMember(state, name);
        assert.equal(group.save(state, storage), true);
        if (reload) state = group.load(storage);
      }
      const { members } = group.load(storage);
      assert.deepEqual(names(members), added, `next=${next}, reload=${reload}`);
      assert.equal(new Set(['m1', ...members.map((m) => m.id)]).size, 4);
    }
  }
});

test('the group survives a reload, and damaged storage gives an empty group', () => {
  let state = group.markPresent(roster('דני', 'נועה'), '2026-12-20', ['m1']);
  state = group.addProgress(group.startChallenge(state, 'bear-week', 'advanced', '2026-12-20'), 50);
  const storage = box();
  assert.equal(group.save(state, storage), true);
  assert.deepEqual(group.load(storage), state);

  for (const bad of [null, '', '{', 'null', '7', '"x"', '[]', '{"members":5,"sessions":{},"challenge":"x"}'])
    assert.deepEqual(group.load(box(bad)), group.emptyState(), String(bad));
  const blocked = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('full');
    }
  };
  assert.deepEqual(group.load(blocked), group.emptyState());
  assert.equal(group.save(state, blocked), false);
});

test('a partly damaged group keeps what is good', () => {
  const raw = {
    next: 'x',
    members: [{ id: 'm3', name: 'דני 0501234567' }, { id: 'm3', name: 'כפול' }, { id: '<b>', name: 'רע' }, null],
    sessions: [{ date: '2026-13-01', present: ['m3'] }, { date: '2026-12-20', present: ['m3', 'm5', 7] }, null],
    challenge: { id: 'push-week', level: 'beginner', weekStart: '2026-12-20', done: 'many' }
  };
  assert.deepEqual(group.load(box(JSON.stringify(raw))), {
    next: 6,
    members: [{ id: 'm3', name: 'דני' }],
    sessions: [{ date: '2026-12-20', present: ['m3', 'm5'] }],
    challenge: { id: 'push-week', level: 'beginner', weekStart: '2026-12-20', done: 0 }
  });
});

test('incomplete challenge data is refused', () => {
  for (const bad of [null, {}, { challenges: [] }, { challenges: [{ id: 'x' }], strings_he: data.strings_he }])
    assert.equal(group.setChallenges(bad), false);
});
