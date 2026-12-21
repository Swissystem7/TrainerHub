((root, factory) => {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.THGymAvailability = factory();
  }
})(typeof self !== 'undefined' ? self : this, () => {
  const GEAR_ITEMS = [
    { id: 'bar', label: 'מוט מתח' },
    { id: 'band', label: 'גומיות' },
    { id: 'cones', label: 'קונוסים' },
    { id: 'ball', label: 'כדור' },
    { id: 'stairs', label: 'מדרגות' }
  ];

  const GEAR_ALIASES = {
    bar: 'bar',
    מתח: 'bar',
    'מוט מתח': 'bar',
    pullup_bar: 'bar',
    'pull-up-bar': 'bar',
    'pullup-bar': 'bar',
    band: 'band',
    bands: 'band',
    גומיות: 'band',
    גומייה: 'band',
    גומיה: 'band',
    cones: 'cones',
    cone: 'cones',
    קונוסים: 'cones',
    קונוס: 'cones',
    ball: 'ball',
    כדור: 'ball',
    basketball: 'basketball',
    כדורסל: 'basketball',
    football: 'football',
    כדורגל: 'football',
    'tennis-ball': 'tennis-ball',
    'כדור טניס': 'tennis-ball',
    stairs: 'stairs',
    מדרגות: 'stairs',
    ladder: 'ladder',
    סולם: 'ladder',
    wall: 'wall',
    קיר: 'wall',
    hoop: 'hoop',
    חישוק: 'hoop',
    none: 'none',
    'ללא ציוד': 'none',
    bodyweight: 'none'
  };

  function normalizeGear(item) {
    if (typeof item !== 'string') return '';
    const cleaned = item.trim().toLowerCase();
    if (!cleaned) return '';
    return GEAR_ALIASES[cleaned] || cleaned;
  }

  function toArray(val) {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string' && val.trim()) return [val.trim()];
    return [];
  }

  function normalizeCatalog(catalog) {
    if (!catalog) return [];
    if (Array.isArray(catalog)) {
      return catalog.filter((entry) => entry && typeof entry === 'object');
    }
    if (typeof catalog === 'object') {
      return Object.keys(catalog)
        .map((key) => {
          const val = catalog[key];
          if (!val || typeof val !== 'object') return null;
          return Object.assign({ id: key }, val);
        })
        .filter(Boolean);
    }
    return [];
  }

  function buildUnavailableSet(unavailableGearList) {
    const set = new Set();
    if (!unavailableGearList) return set;
    const list =
      unavailableGearList instanceof Set
        ? Array.from(unavailableGearList)
        : Array.isArray(unavailableGearList)
          ? unavailableGearList
          : [];
    for (let i = 0; i < list.length; i++) {
      const normalized = normalizeGear(list[i]);
      if (normalized && normalized !== 'none') {
        set.add(normalized);
      }
    }
    return set;
  }

  function findCatalogEntry(ex, catalogList) {
    if (!ex || typeof ex !== 'object' || !catalogList.length) return null;
    const exId = typeof ex.id === 'string' ? ex.id.trim() : '';
    const exName = typeof ex.name === 'string' ? ex.name.trim() : typeof ex.he === 'string' ? ex.he.trim() : '';

    for (let i = 0; i < catalogList.length; i++) {
      const entry = catalogList[i];
      if (exId && entry.id === exId) return entry;
    }
    if (exName) {
      const lower = exName.toLowerCase();
      for (let i = 0; i < catalogList.length; i++) {
        const entry = catalogList[i];
        const entryHe = typeof entry.he === 'string' ? entry.he.trim().toLowerCase() : '';
        const entryName = typeof entry.name === 'string' ? entry.name.trim().toLowerCase() : '';
        const entryId = typeof entry.id === 'string' ? entry.id.trim().toLowerCase() : '';
        if (entryHe === lower || entryName === lower || entryId === lower) return entry;
        if (Array.isArray(entry.aliases)) {
          for (let j = 0; j < entry.aliases.length; j++) {
            if (typeof entry.aliases[j] === 'string' && entry.aliases[j].trim().toLowerCase() === lower) {
              return entry;
            }
          }
        }
      }
    }
    return null;
  }

  function getExerciseEquipment(ex, entry) {
    const direct = toArray(ex?.equipment);
    if (direct.length) return direct.map(normalizeGear).filter(Boolean);
    const fromEntry = toArray(entry?.equipment);
    if (fromEntry.length) return fromEntry.map(normalizeGear).filter(Boolean);
    return [];
  }

  function getExerciseMuscles(ex, entry) {
    const direct = toArray(ex?.muscles || ex?.muscle);
    if (direct.length) {
      return direct.map((m) => String(m).trim().toLowerCase()).filter(Boolean);
    }
    const fromEntry = toArray(entry?.muscles || entry?.muscle);
    if (fromEntry.length) {
      return fromEntry.map((m) => String(m).trim().toLowerCase()).filter(Boolean);
    }
    return [];
  }

  function needsUnavailableGear(ex, entry, unavailableSet) {
    if (!unavailableSet || unavailableSet.size === 0) return false;
    const gear = getExerciseEquipment(ex, entry);
    for (let i = 0; i < gear.length; i++) {
      if (gear[i] !== 'none' && unavailableSet.has(gear[i])) {
        return true;
      }
    }
    return false;
  }

  function isSameExercise(ex, candidate) {
    if (!ex || !candidate) return false;
    if (ex.id && candidate.id && ex.id === candidate.id) return true;
    const exName = (ex.name || ex.he || '').trim().toLowerCase();
    const candName = (candidate.he || candidate.name || '').trim().toLowerCase();
    return Boolean(exName && candName && exName === candName);
  }

  function findSameMuscleAlternative(ex, entry, unavailableSet, catalogList, usedIds) {
    const targetMuscles = getExerciseMuscles(ex, entry);
    if (!targetMuscles.length) return null;

    let best = null;
    let bestScore = -1;

    for (let i = 0; i < catalogList.length; i++) {
      const cand = catalogList[i];
      if (!cand || cand.available === false) continue;
      if (isSameExercise(ex, cand)) continue;
      if (needsUnavailableGear(cand, cand, unavailableSet)) continue;

      const candMuscles = getExerciseMuscles(cand, cand);
      let shared = 0;
      for (let j = 0; j < targetMuscles.length; j++) {
        if (candMuscles.indexOf(targetMuscles[j]) !== -1) {
          shared += 1;
        }
      }
      if (shared === 0) continue;

      const candGear = getExerciseEquipment(cand, cand);
      const isBodyweight = !candGear.length || (candGear.length === 1 && candGear[0] === 'none');
      const notUsed = cand.id && usedIds.has(cand.id) ? 0 : 100;
      const score = notUsed + shared * 10 + (isBodyweight ? 5 : 0);

      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    return best;
  }

  function cloneExercise(ex) {
    if (!ex || typeof ex !== 'object') return ex;
    const copy = Object.assign({}, ex);
    if (Array.isArray(ex.equipment)) copy.equipment = ex.equipment.slice();
    if (Array.isArray(ex.muscles)) copy.muscles = ex.muscles.slice();
    return copy;
  }

  function cloneWorkout(workout) {
    const copy = Object.assign({}, workout);
    if (Array.isArray(workout.equipment)) {
      copy.equipment = workout.equipment.slice();
    }
    if (Array.isArray(workout.phases)) {
      copy.phases = workout.phases.map((phase) => {
        if (!phase || typeof phase !== 'object') return phase;
        const phaseCopy = Object.assign({}, phase);
        if (Array.isArray(phase.exercises)) {
          phaseCopy.exercises = phase.exercises.map(cloneExercise);
        }
        return phaseCopy;
      });
    }
    if (Array.isArray(workout.exercises)) {
      copy.exercises = workout.exercises.map(cloneExercise);
    }
    return copy;
  }

  function collectUsedIds(workout) {
    const used = new Set();
    if (Array.isArray(workout.phases)) {
      for (let i = 0; i < workout.phases.length; i++) {
        const exercises = workout.phases[i]?.exercises;
        if (!Array.isArray(exercises)) continue;
        for (let j = 0; j < exercises.length; j++) {
          if (exercises[j]?.id) used.add(exercises[j].id);
        }
      }
    }
    if (Array.isArray(workout.exercises)) {
      for (let i = 0; i < workout.exercises.length; i++) {
        if (workout.exercises[i]?.id) {
          used.add(workout.exercises[i].id);
        }
      }
    }
    return used;
  }

  function overrideUnavailableEquipment(workout, unavailableGearList, catalog) {
    if (!workout || typeof workout !== 'object') return null;

    const cloned = cloneWorkout(workout);
    const unavailableSet = buildUnavailableSet(unavailableGearList);
    if (unavailableSet.size === 0) {
      return cloned;
    }

    const catalogList = normalizeCatalog(catalog);
    if (catalogList.length === 0) {
      return cloned;
    }

    const usedIds = collectUsedIds(cloned);
    const replacements = [];

    function processExerciseList(list) {
      return list.map((ex) => {
        if (!ex || typeof ex !== 'object') return ex;
        const entry = findCatalogEntry(ex, catalogList);
        if (!needsUnavailableGear(ex, entry, unavailableSet)) {
          return ex;
        }
        const alt = findSameMuscleAlternative(ex, entry, unavailableSet, catalogList, usedIds);
        if (!alt) {
          return ex;
        }
        if (alt.id) usedIds.add(alt.id);
        const altName = alt.he || alt.name || alt.id;
        const origName = ex.name || ex.he || ex.id || '';
        replacements.push({
          fromId: ex.id || origName,
          fromName: origName,
          toId: alt.id || altName,
          toName: altName
        });

        const updated = Object.assign({}, ex, {
          id: alt.id || ex.id,
          name: altName,
          replacedFrom: origName,
          temporaryOverride: true
        });
        if (Array.isArray(alt.equipment)) {
          updated.equipment = alt.equipment.slice();
        }
        if (Array.isArray(alt.muscles)) {
          updated.muscles = alt.muscles.slice();
        }
        return updated;
      });
    }

    if (Array.isArray(cloned.phases)) {
      cloned.phases = cloned.phases.map((phase) => {
        if (!phase || typeof phase !== 'object' || !Array.isArray(phase.exercises)) {
          return phase;
        }
        return Object.assign({}, phase, {
          exercises: processExerciseList(phase.exercises)
        });
      });
    }

    if (Array.isArray(cloned.exercises)) {
      cloned.exercises = processExerciseList(cloned.exercises);
    }

    cloned.temporaryGearOverride = {
      unavailable: Array.from(unavailableSet),
      replacements: replacements
    };

    return cloned;
  }

  function getSelectedUnavailableGear(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return [];
    const boxes = container.querySelectorAll('input[type="checkbox"][data-gear-id]');
    const selected = [];
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].checked) {
        selected.push(boxes[i].getAttribute('data-gear-id'));
      }
    }
    return selected;
  }

  function initTempGearOverridePanel(container, options) {
    if (!container || typeof document === 'undefined') return null;
    const opts = options || {};
    const prefix = opts.idPrefix || 'tempGear';
    const items = Array.isArray(opts.gearItems) && opts.gearItems.length ? opts.gearItems : GEAR_ITEMS;

    if (!container.querySelector('input[type="checkbox"][data-gear-id]')) {
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }

      const heading = document.createElement(opts.headingTag || 'h3');
      heading.id = `${prefix}Heading`;
      heading.textContent = 'ציוד לא זמין היום (עקיפה זמנית לסשן)';
      container.appendChild(heading);

      const group = document.createElement('div');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-labelledby', heading.id);
      group.style.display = 'flex';
      group.style.flexWrap = 'wrap';
      group.style.gap = '10px';
      group.style.alignItems = 'center';

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const wrap = document.createElement('div');
        wrap.style.display = 'inline-flex';
        wrap.style.alignItems = 'center';
        wrap.style.gap = '6px';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `${prefix}-${item.id}`;
        checkbox.value = item.id;
        checkbox.setAttribute('data-gear-id', item.id);

        const label = document.createElement('label');
        label.setAttribute('for', checkbox.id);
        label.textContent = item.label;

        wrap.appendChild(checkbox);
        wrap.appendChild(label);
        group.appendChild(wrap);
      }

      container.appendChild(group);

      const status = document.createElement('p');
      status.id = `${prefix}Status`;
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      status.textContent = '';
      container.appendChild(status);
    }

    const statusEl = container.querySelector('[role="status"]');
    const boxes = container.querySelectorAll('input[type="checkbox"][data-gear-id]');

    function handleChange() {
      const selected = getSelectedUnavailableGear(container);
      if (statusEl) {
        statusEl.textContent = selected.length
          ? `עקיפה זמנית פעילה לסשן הנוכחי (${selected.length} פריטי ציוד לא זמינים)`
          : '';
      }
      if (typeof opts.onChange === 'function') {
        opts.onChange(selected);
      }
    }

    for (let i = 0; i < boxes.length; i++) {
      boxes[i].addEventListener('change', handleChange);
    }

    return {
      getSelected: () => getSelectedUnavailableGear(container)
    };
  }

  return {
    GEAR_ITEMS: GEAR_ITEMS,
    normalizeGear: normalizeGear,
    overrideUnavailableEquipment: overrideUnavailableEquipment,
    getSelectedUnavailableGear: getSelectedUnavailableGear,
    initTempGearOverridePanel: initTempGearOverridePanel
  };
});
