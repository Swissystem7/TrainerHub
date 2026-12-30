// The screen of "הקבוצה שלי" (group.html). The rules live in js/group-attendance.js; this file
// only draws the state and saves it after every change.
(() => {
  const GROUP = window.THGroupAttendance;
  const $ = (id) => document.getElementById(id);
  let state = GROUP.load();
  let challenges = [];
  let choosing = false; // the pick form is open although a challenge runs
  let removing = null; // the member whose "remove" was pressed once

  function isoOf(date) {
    const two = (n) => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + two(date.getMonth() + 1) + '-' + two(date.getDate());
  }
  const today = () => isoOf(new Date());
  // The week starts on Sunday.
  function weekStart() {
    const now = new Date();
    return isoOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()));
  }

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (key === 'onclick') node.addEventListener('click', value);
      else node.setAttribute(key, value);
    }
    node.append(...children);
    return node;
  }

  function change(next) {
    state = next;
    const kept = GROUP.save(state);
    $('addNote').textContent = kept ? '' : 'הדפדפן לא מאפשר לשמור, אז הרשימה תחזיק רק עד שהדף ייסגר.';
    draw();
  }

  const sessionDate = () => $('sessionDate').value || today();
  const presentOn = (date) => state.sessions.find((session) => session.date === date)?.present || [];

  function drawToday() {
    const date = sessionDate();
    const here = presentOn(date);
    const isToday = date === today();
    const focused = document.activeElement?.dataset?.member;
    $('todayTitle').textContent = isToday ? 'מי הגיע היום?' : 'מי הגיע באימון הזה?';
    $('todayHint').hidden = !state.members.length;
    $('people').replaceChildren(
      ...state.members.map((member) => {
        const on = here.includes(member.id);
        return el(
          'button',
          {
            type: 'button',
            class: 'person',
            'aria-pressed': String(on),
            'data-member': member.id,
            onclick: () => {
              const now = presentOn(date);
              change(GROUP.markPresent(state, date, on ? now.filter((id) => id !== member.id) : [...now, member.id]));
            }
          },
          el('span', {}, member.name),
          el('span', { class: 'mark', 'aria-hidden': 'true' }, '✓')
        );
      })
    );
    if (focused) $('people').querySelector('[data-member="' + focused + '"]')?.focus();
    const n = state.members.filter((member) => here.includes(member.id)).length;
    $('presentCount').textContent = !state.members.length
      ? 'עוד אין חניכים ברשימה. מוסיפים כינוי ראשון כאן למטה.'
      : (n === 1 ? 'אחד הגיע' : n + ' הגיעו') + ' מתוך ' + state.members.length;
    const away = GROUP.missing(state, today());
    $('away').hidden = !away.length;
    $('away').textContent = 'לא הגיעו כבר שבועיים: ' + away.map((member) => member.name).join(', ') + '. שווה לשאול מה שלומם.';
  }

  function drawMembers() {
    $('membersSection').hidden = !state.members.length;
    $('members').replaceChildren(
      ...state.members.map((member) => {
        const percent = GROUP.rate(state, member.id, today());
        const sure = removing === member.id;
        return el(
          'li',
          {},
          el(
            'div',
            {},
            el('b', {}, member.name),
            el('small', {}, percent == null ? 'עוד לא היה אימון' : 'הגיע/ה ל־' + percent + '% מהאימונים')
          ),
          el(
            'button',
            {
              type: 'button',
              class: 'ghost',
              'aria-label': (sure ? 'כן, להסיר את ' : 'הסרת ') + member.name,
              onclick: () => {
                removing = sure ? null : member.id;
                if (sure) change(GROUP.removeMember(state, member.id));
                else draw();
              }
            },
            sure ? 'כן, להסיר' : 'הסרה'
          )
        );
      })
    );
  }

  function drawChallenge() {
    const running = state.challenge;
    const info = running && challenges.find((c) => c.id === running.id);
    const status = info ? GROUP.challengeStatus(state) : null;
    const old = Boolean(status) && running.weekStart !== weekStart();
    const pick = !status || old || choosing;
    $('challengeNow').hidden = !status;
    $('challengeForm').hidden = !pick;
    $('changeChallenge').hidden = pick;
    $('progressForm').hidden = old;
    if (!status) return;
    const percent = Math.min(100, Math.round((status.done / status.target) * 100));
    $('challengeName').textContent = info.name_he + (old ? ' (השבוע שעבר)' : '');
    $('challengeBar').setAttribute('aria-valuenow', String(percent));
    $('challengeBar').firstElementChild.style.width = percent + '%';
    $('challengeStatus').textContent =
      status.done.toLocaleString('he-IL') +
      ' מתוך ' +
      status.target.toLocaleString('he-IL') +
      ' ' +
      status.unit_he +
      (status.complete ? '. הקבוצה השלימה את האתגר! 🎉' : '');
    $('challengeCounts').textContent = 'מה נספר: ' + info.counts_he + '.';
  }

  function drawSummary() {
    const week = weekStart();
    const any = state.sessions.some((session) => session.date >= week) || state.challenge?.weekStart === week;
    $('shareSection').hidden = !any || !challenges.length;
    $('summary').textContent = any ? GROUP.weekSummary(state, week) : '';
  }

  function draw() {
    drawToday();
    drawMembers();
    drawChallenge();
    drawSummary();
  }

  $('sessionDate').value = today();
  $('sessionDate').max = today();
  $('sessionDate').addEventListener('change', draw);

  $('addForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const field = $('nickname');
    const next = GROUP.addMember(state, field.value);
    if (next === state) {
      $('addNote').textContent =
        state.members.length >= GROUP.MAX_MEMBERS
          ? 'הרשימה מלאה: עד ' + GROUP.MAX_MEMBERS + ' חניכים.'
          : 'צריך כינוי. מספר טלפון ומייל לא נשמרים.';
    } else {
      field.value = '';
      change(next);
    }
    field.focus();
  });

  $('challengeForm').addEventListener('submit', (event) => {
    event.preventDefault();
    choosing = false;
    const level = document.querySelector('input[name="level"]:checked').value;
    change(GROUP.startChallenge(state, $('challengePick').value, level, weekStart()));
  });
  $('changeChallenge').addEventListener('click', () => {
    choosing = true;
    draw();
    $('challengePick').focus();
  });
  $('progressForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const field = $('amount');
    if (field.value !== '') change(GROUP.addProgress(state, field.value));
    field.value = '';
  });

  $('shareWa').addEventListener('click', () => {
    window.open('https://wa.me/?text=' + encodeURIComponent($('summary').textContent), '_blank', 'noopener');
  });
  $('copySummary').addEventListener('click', () => {
    const button = $('copySummary');
    window.TH.copyOrShow($('summary').textContent, button, () => {
      button.textContent = 'הועתק';
      setTimeout(() => {
        button.textContent = 'העתקת הסיכום';
      }, 1600);
    });
  });

  draw();
  fetch('content/group/challenges.json')
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null)
    .then((data) => {
      if (!GROUP.setChallenges(data)) {
        $('challengeForm').hidden = true;
        $('challengeHint').textContent = 'האתגרים לא נטענו. אפשר לסמן נוכחות, ולנסות שוב כשיש אינטרנט.';
        return;
      }
      challenges = data.challenges;
      $('challengePick').replaceChildren(...challenges.map((c) => el('option', { value: c.id }, c.name_he)));
      draw();
    });
})();
