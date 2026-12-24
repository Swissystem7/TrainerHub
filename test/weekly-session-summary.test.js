const test = require('node:test');
const assert = require('node:assert/strict');

const { weeklySessionSummary } = require('../js/weekly-session-summary.js');

test('groups completed sessions by ISO week and computes totals and averages', () => {
  const sessions = [
    { date: '2026-03-02', durationMinutes: 45 }, // Mon W10
    { date: '2026-03-04', durationMinutes: 30 }, // Wed W10
    { date: '2026-03-06', durationMinutes: 60 }, // Fri W10
    { date: '2026-03-10', durationMinutes: 50 } // Tue W11
  ];

  assert.deepEqual(weeklySessionSummary(sessions), [
    { week: '2026-W10', sessions: 3, totalMinutes: 135, avgMinutes: 45 },
    { week: '2026-W11', sessions: 1, totalMinutes: 50, avgMinutes: 50 }
  ]);
});

test('assigns dates across year boundaries to the correct ISO week-year', () => {
  const sessions = [
    { date: '2025-12-29', durationMinutes: 30 }, // Mon -> 2026-W01
    { date: '2026-01-01', durationMinutes: 40 }, // Thu -> 2026-W01
    { date: '2026-12-31', durationMinutes: 35 }, // Thu -> 2026-W53
    { date: '2027-01-01', durationMinutes: 25 }, // Fri -> 2026-W53
    { date: '2027-01-03', durationMinutes: 30 }, // Sun -> 2026-W53
    { date: '2027-01-04', durationMinutes: 45 } // Mon -> 2027-W01
  ];

  assert.deepEqual(weeklySessionSummary(sessions), [
    { week: '2026-W01', sessions: 2, totalMinutes: 70, avgMinutes: 35 },
    { week: '2026-W53', sessions: 3, totalMinutes: 90, avgMinutes: 30 },
    { week: '2027-W01', sessions: 1, totalMinutes: 45, avgMinutes: 45 }
  ]);
});

test('splits Sunday and the following Monday into consecutive ISO weeks', () => {
  const sessions = [
    { date: '2026-12-27', durationMinutes: 40 }, // Sunday -> 2026-W52
    { date: '2026-12-28', durationMinutes: 50 } // Monday -> 2026-W53
  ];

  assert.deepEqual(weeklySessionSummary(sessions), [
    { week: '2026-W52', sessions: 1, totalMinutes: 40, avgMinutes: 40 },
    { week: '2026-W53', sessions: 1, totalMinutes: 50, avgMinutes: 50 }
  ]);
});

test('ignores sessions with invalid or unparsable dates', () => {
  const sessions = [
    { date: '2026-02-29', durationMinutes: 30 }, // 2026 is not a leap year
    { date: '2026-02-30', durationMinutes: 30 }, // impossible calendar day
    { date: '2026-13-01', durationMinutes: 30 }, // invalid month
    { date: '2026-00-10', durationMinutes: 30 }, // invalid month 0
    { date: '2026/03/02', durationMinutes: 30 }, // wrong format
    { date: '2026-3-2', durationMinutes: 30 }, // missing zero padding
    { date: '2026-03-02T10:00:00Z', durationMinutes: 30 }, // timestamp, not YYYY-MM-DD
    { date: 'not-a-date', durationMinutes: 30 },
    { date: '', durationMinutes: 30 },
    { date: null, durationMinutes: 30 },
    { date: 20260302, durationMinutes: 30 },
    { date: '2026-03-02', durationMinutes: 45 } // valid
  ];

  assert.deepEqual(weeklySessionSummary(sessions), [
    { week: '2026-W10', sessions: 1, totalMinutes: 45, avgMinutes: 45 }
  ]);
});

test('ignores sessions with zero, negative, NaN, infinite, or non-number durations', () => {
  const sessions = [
    null,
    undefined,
    'bad',
    { date: '2026-03-02', durationMinutes: 0 },
    { date: '2026-03-02', durationMinutes: -15 },
    { date: '2026-03-02', durationMinutes: Number.NaN },
    { date: '2026-03-02', durationMinutes: Number.POSITIVE_INFINITY },
    { date: '2026-03-02', durationMinutes: Number.NEGATIVE_INFINITY },
    { date: '2026-03-02', durationMinutes: '45' },
    { date: '2026-03-02', durationMinutes: null },
    { date: '2026-03-02' },
    { date: '2026-03-03', durationMinutes: 25 }
  ];

  assert.deepEqual(weeklySessionSummary(sessions), [
    { week: '2026-W10', sessions: 1, totalMinutes: 25, avgMinutes: 25 }
  ]);
});

test('returns an empty array for non-array inputs and empty arrays', () => {
  assert.deepEqual(weeklySessionSummary(null), []);
  assert.deepEqual(weeklySessionSummary(undefined), []);
  assert.deepEqual(weeklySessionSummary('2026-03-02'), []);
  assert.deepEqual(weeklySessionSummary(42), []);
  assert.deepEqual(weeklySessionSummary({ date: '2026-03-02', durationMinutes: 30 }), []);
  assert.deepEqual(weeklySessionSummary([]), []);
});

test('returns weeks sorted in ascending chronological order regardless of input order', () => {
  const sessions = [
    { date: '2026-12-21', durationMinutes: 30 }, // 2026-W52
    { date: '2025-01-08', durationMinutes: 40 }, // 2025-W02
    { date: '2026-01-12', durationMinutes: 50 }, // 2026-W03
    { date: '2025-06-04', durationMinutes: 20 } // 2025-W23
  ];

  const summary = weeklySessionSummary(sessions);
  assert.deepEqual(
    summary.map((row) => row.week),
    ['2025-W02', '2025-W23', '2026-W03', '2026-W52']
  );
});

test('rounds totalMinutes and avgMinutes to 1 decimal place', () => {
  const sessions = [
    { date: '2026-04-06', durationMinutes: 10.14 }, // W15
    { date: '2026-04-07', durationMinutes: 10.14 }, // W15
    { date: '2026-04-08', durationMinutes: 10.14 }, // W15 -> sum 30.42 -> 30.4, avg 30.4/3 = 10.1333 -> 10.1
    { date: '2026-04-13', durationMinutes: 10 }, // W16
    { date: '2026-04-14', durationMinutes: 10 }, // W16
    { date: '2026-04-15', durationMinutes: 20 } // W16 -> sum 40, avg 40/3 = 13.3333 -> 13.3
  ];

  assert.deepEqual(weeklySessionSummary(sessions), [
    { week: '2026-W15', sessions: 3, totalMinutes: 30.4, avgMinutes: 10.1 },
    { week: '2026-W16', sessions: 3, totalMinutes: 40, avgMinutes: 13.3 }
  ]);
});

test('does not mutate the input array or its session objects', () => {
  const sessions = [
    { date: '2026-05-15', durationMinutes: 40 },
    { date: '2026-05-04', durationMinutes: 30 },
    { date: 'invalid', durationMinutes: -5 }
  ];
  const snapshot = JSON.parse(JSON.stringify(sessions));

  const result = weeklySessionSummary(sessions);

  assert.deepEqual(sessions, snapshot);
  assert.equal(result.length, 2);
});
