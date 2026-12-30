// Who came, who has not come for two weeks, and one weekly challenge the whole
// group fills together. Nicknames only, on this device only. Every function takes
// a state and returns a new one; load() and save() are the only ones that touch
// storage. The challenges (content/group/challenges.json) come in via setChallenges().
((root) => {
  const STORAGE_KEY = 'trainerhub_group_v1';
  const MAX_MEMBERS = 40;
  const MAX_NICKNAME = 20;
  const RATE_DAYS = 28;
  const LEVELS = ['beginner', 'advanced'];
  const DAY_MS = 86400000;

  let challenges = [];
  let strings = {};

  function setChallenges(data) {
    const list = Array.isArray(data?.challenges) ? data.challenges : [];
    const valid = (c) => c?.id && c.name_he && c.unit_he && LEVELS.every((level) => c.per_person?.[level] > 0);
    if (!list.length || !list.every(valid) || typeof data.strings_he?.share_text !== 'string') return false;
    challenges = list;
    strings = data.strings_he;
    return true;
  }

  function emptyState() {
    return { next: 1, members: [], sessions: [], challenge: null };
  }

  // As in group-scoreboard.js, and phone numbers written with gaps (050-123-4567) go too.
  function cleanNickname(value) {
    const text = String(value == null ? '' : value)
      .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '')
      .replace(/[+(]*\d(?:[\s().־–-]*\d){6,}/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return Array.from(text).slice(0, MAX_NICKNAME).join('').trim();
  }

  // Days since 1970 for a real YYYY-MM-DD date, else null.
  function dayNumber(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const time = Date.parse(iso + 'T00:00:00Z');
    if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== iso) return null;
    return time / DAY_MS;
  }

  // Never hand a used id to a new member, also when the counter itself was damaged.
  function nextMemberNumber(counter, members, sessions) {
    const limit = 999_999_999;
    const used = new Set([...members.map((m) => m.id), ...sessions.flatMap((s) => s.present)]);
    let next = Number.isSafeInteger(counter) && counter > 0 && counter <= limit ? counter : 1;
    for (const id of used) next = Math.max(next, Number(id.slice(1)) + 1);
    if (next > limit) {
      next = 1;
      while (used.has('m' + next)) next++;
    }
    return next;
  }

  function addMember(state, nickname) {
    const name = cleanNickname(nickname);
    if (!name || state.members.length >= MAX_MEMBERS) return state;
    const members = [...state.members, { id: 'm' + state.next, name }];
    return { ...state, members, next: nextMemberNumber(state.next + 1, members, state.sessions) };
  }

  // Past sessions keep their head count; the id is never given to anyone else.
  function removeMember(state, id) {
    return { ...state, members: state.members.filter((member) => member.id !== id) };
  }

  // One session per date. Marking the date again replaces it, and marking nobody clears it.
  function markPresent(state, dateISO, memberIds) {
    if (dayNumber(dateISO) == null) return state;
    const here = new Set(memberIds || []);
    const present = state.members.map((member) => member.id).filter((id) => here.has(id));
    const sessions = state.sessions.filter((session) => session.date !== dateISO);
    if (present.length) sessions.push({ date: dateISO, present });
    sessions.sort((a, b) => a.date.localeCompare(b.date));
    return { ...state, sessions };
  }

  function sessionsBetween(state, firstDay, lastDay) {
    return state.sessions.filter((session) => {
      const day = dayNumber(session.date);
      return day >= firstDay && day <= lastDay;
    });
  }

  function rate(state, memberId, todayISO) {
    const today = dayNumber(todayISO);
    if (today == null) return null;
    const held = sessionsBetween(state, today - RATE_DAYS + 1, today);
    if (!held.length) return null;
    const came = held.filter((session) => session.present.includes(memberId)).length;
    return Math.round((came / held.length) * 100);
  }

  // Came before, and the last time was `days` days ago or more.
  function missing(state, todayISO, days = 14) {
    const today = dayNumber(todayISO);
    if (today == null) return [];
    const until = sessionsBetween(state, -Infinity, today);
    return state.members.filter((member) => {
      const last = until.findLast((session) => session.present.includes(member.id));
      return Boolean(last) && today - dayNumber(last.date) >= days;
    });
  }

  function weekSessions(state, weekStartISO) {
    const first = dayNumber(weekStartISO);
    return first == null ? [] : sessionsBetween(state, first, first + 6);
  }

  function averagePresent(sessions) {
    if (!sessions.length) return 0;
    return sessions.reduce((sum, session) => sum + session.present.length, 0) / sessions.length;
  }

  // Starting the challenge that already runs keeps what the group has done.
  function startChallenge(state, challengeId, level, weekStartISO) {
    const known = challenges.some((c) => c.id === challengeId) && LEVELS.includes(level);
    if (!known || dayNumber(weekStartISO) == null) return state;
    const now = state.challenge;
    if (now && now.id === challengeId && now.level === level && now.weekStart === weekStartISO) return state;
    return { ...state, challenge: { id: challengeId, level, weekStart: weekStartISO, done: 0 } };
  }

  // A negative amount corrects a typing mistake; the total never goes below zero.
  function addProgress(state, amount) {
    const add = Number(amount);
    if (!state.challenge || !Number.isFinite(add)) return state;
    const done = Math.max(0, Math.round((state.challenge.done + add) * 10) / 10);
    return { ...state, challenge: { ...state.challenge, done } };
  }

  // Beginners and advanced count different things in the hanging week.
  function unitFor(challenge, level) {
    const units = challenge.unit_he.split(' או ');
    return units[LEVELS.indexOf(level)] || units[0];
  }

  function challengeStatus(state) {
    const running = state.challenge;
    const challenge = running && challenges.find((c) => c.id === running.id);
    if (!challenge) return null;
    const people = Math.max(
      averagePresent(weekSessions(state, running.weekStart)),
      Math.ceil(state.members.length / 2),
      1
    );
    const target = Math.round(challenge.per_person[running.level] * people);
    return {
      done: running.done,
      target,
      unit_he: unitFor(challenge, running.level),
      complete: running.done >= target
    };
  }

  // Counts only: this text leaves the device, so no nickname goes in.
  function weekSummary(state, weekStartISO) {
    const sessions = weekSessions(state, weekStartISO);
    const status = state.challenge?.weekStart === weekStartISO ? challengeStatus(state) : null;
    const text = String(strings.share_text || '');
    const values = {
      sessions: sessions.length,
      avg: Math.round(averagePresent(sessions) * 10) / 10,
      challenge: status && challenges.find((c) => c.id === state.challenge.id).name_he,
      done: status?.done,
      target: status?.target,
      unit: status?.unit_he
    };
    return (status ? text : text.split(', אתגר')[0])
      .replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''))
      .replace(/(^|\s)1 אימונים/, '$1אימון אחד');
  }

  function readMembers(raw) {
    const seen = new Set();
    const members = [];
    for (const item of Array.isArray(raw) ? raw : []) {
      const name = cleanNickname(item?.name);
      if (!name || !/^m[1-9]\d{0,8}$/.test(item.id) || seen.has(item.id) || members.length >= MAX_MEMBERS) continue;
      seen.add(item.id);
      members.push({ id: item.id, name });
    }
    return members;
  }

  function readSessions(raw) {
    const byDate = new Map();
    for (const item of Array.isArray(raw) ? raw : []) {
      if (dayNumber(item?.date) == null || !Array.isArray(item.present)) continue;
      const present = [...new Set(item.present.filter((id) => /^m[1-9]\d{0,8}$/.test(id)))];
      if (present.length) byDate.set(item.date, { date: item.date, present });
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }

  function readChallenge(raw) {
    if (!raw || typeof raw.id !== 'string' || !LEVELS.includes(raw.level) || dayNumber(raw.weekStart) == null)
      return null;
    const done = Number.isFinite(raw.done) && raw.done > 0 ? raw.done : 0;
    return { id: raw.id, level: raw.level, weekStart: raw.weekStart, done };
  }

  function load(storage) {
    let raw = null;
    try {
      raw = JSON.parse((storage || localStorage).getItem(STORAGE_KEY));
    } catch (_) {}
    if (!raw || typeof raw !== 'object') return emptyState();
    const members = readMembers(raw.members);
    const sessions = readSessions(raw.sessions);
    const next = nextMemberNumber(raw.next, members, sessions);
    return { next, members, sessions, challenge: readChallenge(raw.challenge) };
  }

  function save(state, storage) {
    try {
      (storage || localStorage).setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      return false;
    }
  }

  const api = {
    STORAGE_KEY,
    MAX_MEMBERS,
    setChallenges,
    emptyState,
    addMember,
    removeMember,
    markPresent,
    rate,
    missing,
    startChallenge,
    addProgress,
    challengeStatus,
    weekSummary,
    load,
    save
  };
  root.THGroupAttendance = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
