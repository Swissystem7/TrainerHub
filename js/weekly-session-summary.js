'use strict';

/**
 * TrainerHub — pure ISO weekly workout session summary helper.
 * Pure and deterministic: no clock, DOM, storage, or network access.
 */

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86400000;

function parseUtcDate(value) {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }

  return date;
}

function toIsoWeekKey(utcDate) {
  const d = new Date(0);
  d.setUTCFullYear(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), utcDate.getUTCDate());
  d.setUTCHours(0, 0, 0, 0);

  // ISO week starts on Monday (1) and ends on Sunday (7).
  const dayNum = d.getUTCDay() || 7;
  // Shift to the Thursday of the same ISO week to determine the ISO week-year.
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);

  const isoYear = d.getUTCFullYear();
  const yearStart = new Date(0);
  yearStart.setUTCFullYear(isoYear, 0, 1);
  yearStart.setUTCHours(0, 0, 0, 0);

  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / MS_PER_DAY + 1) / 7);
  return `${String(isoYear).padStart(4, '0')}-W${String(weekNo).padStart(2, '0')}`;
}

function roundToOneDecimal(value) {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

/**
 * Summarize completed workout sessions grouped by ISO week.
 *
 * @param {Array<{date: string, durationMinutes: number}>} sessions
 * @returns {Array<{week: string, sessions: number, totalMinutes: number, avgMinutes: number}>}
 */
function weeklySessionSummary(sessions) {
  if (!Array.isArray(sessions)) return [];

  const buckets = Object.create(null);

  for (let i = 0; i < sessions.length; i++) {
    const session = sessions[i];
    if (!session || typeof session !== 'object') continue;

    const duration = session.durationMinutes;
    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
      continue;
    }

    const utcDate = parseUtcDate(session.date);
    if (!utcDate) continue;

    const weekKey = toIsoWeekKey(utcDate);
    if (!buckets[weekKey]) {
      buckets[weekKey] = { sessions: 0, total: 0 };
    }
    buckets[weekKey].sessions += 1;
    buckets[weekKey].total += duration;
  }

  const weeks = Object.keys(buckets).sort();
  const result = [];

  for (let j = 0; j < weeks.length; j++) {
    const week = weeks[j];
    const bucket = buckets[week];
    const totalMinutes = roundToOneDecimal(bucket.total);
    const avgMinutes = roundToOneDecimal(totalMinutes / bucket.sessions);
    result.push({
      week,
      sessions: bucket.sessions,
      totalMinutes,
      avgMinutes
    });
  }

  return result;
}

module.exports = {
  weeklySessionSummary
};
