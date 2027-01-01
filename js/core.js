/**
 * TrainerHub shared core — classic script, no bundler.
 * Loaded by the weekly builder, Creator Studio, and workout-mode.
 * Namespace: window.TH  (ThLink kept as an alias).
 */
((root) => {
	

	var SessionTracker = root.THSessionTracker;
	if (!SessionTracker && typeof module === "object" && module.exports) {
		SessionTracker = require("./session-tracker.js");
	}

	var KEYS = {
		active: "trainerhub_active_workout",
		activeSession: "trainerhub_active_session",
		saved: "trainerhub_workouts",
		clients: "trainerhub_clients",
		user: "trainerhub_user",
		draft: "trainerhub_draft_workout",
		userCatalog: "trainerhub_user_catalog",
		wishlist: "trainerhub_film_wishlist",
		patterns: "trainerhub_ingest_patterns",
		access: "trainerhub_content_access",
		print: "trainerhub_print_workout",
		clientProfiles: "trainerhub_client_profiles",
		journal: "trainerhub_journal_entries",
		workoutPrefs: "trainerhub_workout_prefs",
	};

	// Hash of the trainer access code (sent after payment) — product boundary
	// on a static demo, not security. The code itself is not written in any file of
	// this repo (tests included). Replaced 28.9.2026: the earlier code leaked and is revoked.
	var ACCESS_HASH = 2847391056;

	var PHASE_LABELS = { "Warm-up": "חימום", Main: "עיקר", "Cool-down": "שחרור" };
	var BODY_PARTS = [
		"chest",
		"back",
		"shoulders",
		"biceps",
		"triceps",
		"legs",
		"core",
	];
	var GOAL_RX = {
		strength: { sets: 4, reps: "4-6", rest: 120, hold: 30 },
		hypertrophy: { sets: 3, reps: "8-12", rest: 60, hold: 40 },
		endurance: { sets: 3, reps: "12-15", rest: 45, hold: 45 },
	};
	// Static holds are prescribed in seconds, not reps: «פלאנק · 12-15 חזרות» means nothing
	// to the trainee, and workout-mode counts a timed step down instead of waiting for reps.
	// «מטפס הרים עם פלאנק» moves, so only a name that starts with the hold counts.
	var HOLD_IDS = { plank: true, wall_sit: true };
	function isHoldExercise(id) {
		var key = String(id || "");
		return !!HOLD_IDS[key] || /^פלאנק/.test(key);
	}
	var SPLIT_MUSCLES = {
		push: ["chest", "shoulders", "triceps"],
		pull: ["back", "biceps"],
		legs: ["legs"],
		upper: ["chest", "back", "shoulders", "biceps", "triceps"],
		lower: ["legs", "core"],
		full: ["chest", "back", "shoulders", "legs", "core"],
	};
	var WARM_UPS = [
		"arm_circles",
		"leg_swings",
		"torso_twists",
		"jumping_jacks",
		"hip_circles",
	];
	var COOL_DOWNS = [
		"hamstring_stretch",
		"quad_stretch",
		"shoulder_stretch",
		"cat_cow",
		"child_pose",
	];
	var PROGRAM_POOL = [
		{ id: "bodyweight_squat", muscles: ["legs"], equipment: ["none"] },
		{ id: "lunges", muscles: ["legs"], equipment: ["none", "dumbbells"] },
		{ id: "glute_bridge", muscles: ["legs"], equipment: ["none"] },
		{ id: "step_up", muscles: ["legs"], equipment: ["none", "dumbbells"] },
		{ id: "wall_sit", muscles: ["legs"], equipment: ["none"] },
		{ id: "calf_raise", muscles: ["legs"], equipment: ["none", "dumbbells"] },
		{ id: "goblet_squat", muscles: ["legs"], equipment: ["dumbbells"] },
		{ id: "dumbbell_lunge", muscles: ["legs"], equipment: ["dumbbells"] },
		{ id: "romanian_deadlift_db", muscles: ["legs"], equipment: ["dumbbells"] },
		{ id: "squat", muscles: ["legs"], equipment: ["barbell"] },
		{ id: "deadlift", muscles: ["legs", "back"], equipment: ["barbell"] },
		{ id: "leg_press", muscles: ["legs"], equipment: ["machine"] },
		{ id: "push_up", muscles: ["chest"], equipment: ["none"] },
		{ id: "wide_push_up", muscles: ["chest"], equipment: ["none"] },
		{ id: "dumbbell_bench", muscles: ["chest"], equipment: ["dumbbells"] },
		{ id: "dumbbell_fly", muscles: ["chest"], equipment: ["dumbbells"] },
		{ id: "bench_press", muscles: ["chest"], equipment: ["barbell"] },
		{ id: "superman", muscles: ["back"], equipment: ["none"] },
		{ id: "bodyweight_row", muscles: ["back"], equipment: ["none"] },
		{ id: "dumbbell_row", muscles: ["back"], equipment: ["dumbbells"] },
		{ id: "barbell_row", muscles: ["back"], equipment: ["barbell"] },
		{ id: "pull_up", muscles: ["back"], equipment: ["bar"] },
		{ id: "lat_pulldown", muscles: ["back"], equipment: ["machine"] },
		{ id: "pike_push_up", muscles: ["shoulders"], equipment: ["none"] },
		{ id: "arm_circles", muscles: ["shoulders"], equipment: ["none"] },
		{ id: "dumbbell_ohp", muscles: ["shoulders"], equipment: ["dumbbells"] },
		{ id: "lateral_raise", muscles: ["shoulders"], equipment: ["dumbbells"] },
		{ id: "overhead_press", muscles: ["shoulders"], equipment: ["barbell"] },
		{ id: "bodyweight_curl", muscles: ["biceps"], equipment: ["none"] },
		{ id: "bicep_curl", muscles: ["biceps"], equipment: ["dumbbells"] },
		{ id: "hammer_curl", muscles: ["biceps"], equipment: ["dumbbells"] },
		{ id: "bench_dips", muscles: ["triceps"], equipment: ["none"] },
		{ id: "tricep_push_up", muscles: ["triceps"], equipment: ["none"] },
		{
			id: "overhead_extension",
			muscles: ["triceps"],
			equipment: ["dumbbells"],
		},
		{ id: "tricep_pushdown", muscles: ["triceps"], equipment: ["machine"] },
		{ id: "plank", muscles: ["core"], equipment: ["none"] },
		{ id: "crunches", muscles: ["core"], equipment: ["none"] },
		{
			id: "russian_twist",
			muscles: ["core"],
			equipment: ["none", "dumbbells"],
		},
		{ id: "leg_raise", muscles: ["core"], equipment: ["none"] },
		{ id: "mountain_climber", muscles: ["core"], equipment: ["none"] },
	];
	var HE_NAMES = {
		bodyweight_squat: "סקוואט משקל גוף",
		lunges: "מכרעים",
		glute_bridge: "גשר ישבן",
		step_up: "עליית מדרגה",
		wall_sit: "ישיבה על קיר",
		calf_raise: "עליות שוק",
		goblet_squat: "סקוואט גביע",
		dumbbell_lunge: "מכרע משקולות",
		romanian_deadlift_db: "דדליפט רומני משקולות",
		dumbbell_step_up: "עליית מדרגה עם משקולות",
		squat: "סקוואט",
		deadlift: "דדליפט",
		leg_press: "לחיצת רגליים",
		push_up: "שכיבות סמיכה",
		wide_push_up: "שכיבות רחבות",
		decline_push_up: "שכיבות שיפוע",
		dumbbell_bench: "לחיצת חזה משקולות",
		dumbbell_fly: "פרפר משקולות",
		dumbbell_incline: "לחיצה בשיפוע משקולות",
		bench_press: "לחיצת חזה",
		incline_press: "לחיצה בשיפוע",
		superman: "סופרמן",
		bodyweight_row: "חתירת משקל גוף",
		reverse_fly_bw: "פרפר הפוך משקל גוף",
		dumbbell_row: "חתירת משקולת",
		reverse_fly: "פרפר הפוך",
		barbell_row: "חתירה",
		pull_up: "מתח",
		lat_pulldown: "פולי עליון",
		pike_push_up: "שכיבות פאייק",
		arm_circles: "מעגלי ידיים",
		wall_walk: "הליכה על קיר",
		dumbbell_ohp: "לחיצת כתפיים משקולות",
		lateral_raise: "הרחקה צידית",
		front_raise: "הרמה קדמית",
		overhead_press: "לחיצת כתפיים",
		upright_row: "חתירה אנכית",
		bodyweight_curl: "כפיפת משקל גוף",
		doorway_curl: "כפיפה במשקוף",
		bicep_curl: "כפיפת מרפק",
		hammer_curl: "פטישים",
		concentration_curl: "כפיפה מרוכזת",
		bench_dips: "דיפס על ספסל",
		tricep_push_up: "שכיבות טרייספס",
		overhead_extension: "פשיטה מעל הראש",
		tricep_kickback: "בעיטת טרייספס",
		tricep_pushdown: "פשיטת מרפק",
		dips: "מקבילים",
		plank: "פלאנק",
		crunches: "כפיפות בטן",
		russian_twist: "טוויסט רוסי",
		leg_raise: "הרמת רגליים",
		mountain_climber: "מטפס הרים",
		jumping_jacks: "ג׳אמפינג ג׳קס",
		leg_swings: "נדנוד רגליים",
		torso_twists: "סיבובי גו",
		hip_circles: "מעגלי ירך",
		hamstring_stretch: "מתיחת מיתר",
		quad_stretch: "מתיחת ארבע ראשי",
		shoulder_stretch: "מתיחת כתף",
		cat_cow: "חתול-פרה",
		child_pose: "מנח הילד",
	};

	var MUSCLE_LABELS = {
		chest: "חזה",
		back: "גב",
		shoulders: "כתפיים",
		biceps: "דו־ראשי",
		triceps: "תלת־ראשי",
		legs: "רגליים",
		core: "ליבה",
	};
	var EQ_LABELS = {
		none: "משקל גוף",
		dumbbells: "משקולות",
		kettlebell: "קטלבל",
		barbell: "מוט",
		machine: "מכונה",
		bar: "מתח",
		band: "גומיות",
		cones: "קונוסים",
		ball: "כדור",
		basketball: "כדורסל",
		football: "כדורגל",
		"tennis-ball": "כדור טניס",
		wall: "קיר",
		hoop: "חישוק",
		stairs: "מדרגות",
		ladder: "סולם",
	};
	var TAG_LABELS = {
		kids: "ילדים",
		partner: "זוגות",
		sport: "ספורט",
		band: "גומיות",
		cones: "קונוסים",
	};
	var NAME_ALIASES = {
		// Site-scan (js/site-plan.js) drills are emitted by name. Each maps to the
		// catalog clip of the same movement so workout mode shows a video.
		"סקווט": "bodyweight_squat",
		"סקוטים": "bodyweight_squat",
		"סקווט בזוגות": "bodyweight_squat",
		"סקווט ללא אמצעי": "bodyweight_squat",
		"סקווט קפיצה": "jump_squat",
		"לאנג׳": "lunges",
		"לאנג׳ים": "lunges",
		"לאנג׳ בזוגות": "lunges",
		"לאנג׳ הליכה": "yt_walking_lunge",
		"מאונטיין קליימבר": "mountain_climber",
		"מאונטיין קליימבר בזוגות": "mountain_climber",
		"תרגיל \"מטפס\"": "mountain_climber",
		"ג׳אמפינג ג׳ק": "yt_jumping_jacks",
		"ברכיים לחזה": "tuck_jump",
		"עליות בטן": "crunches",
		"עליות בטן בזוגות": "בטן_זוגות",
		"פלאנק בזוגות": "plank",
		"ברפי בזוגות": "yt_burpee",
		"ישיבה על הקיר": "wall_sit",
		"שכיבות סמיכה בשעינה על קיר": "wall_push_up",
		"עליות מדרגות בריצה קלה": "step_up",
		"ריצה קלה במדרגות": "step_up",
		"ריצה בהרמת בירכיים.": "yt_high_knees",
		"ריצה לפנים תוך סיבובי ידיים לפנים.": "yt_arm_circles",
		"ריצה לאחור תוך סיבובי ידיים לאחור.": "yt_arm_circles",
		"תאומים – שריר שוק אחוריים": "yt_calf_stretch",
		"מתיחת תאומים על מדרגה": "yt_calf_stretch",
		"תלייה למתיחת גב": "dead_hang",
		"מתיחת כתף בתלייה": "dead_hang",
		// Instagram reels hosted on Drive (videos/drive-catalog.json), checked frame by frame.
		"ריצות עלייה בשיפוע": "drive_ספרינט_בעלייה",
		"שכיבת פרקדן ומשיכת צוואר לחזה.": "drive_מתיחת_צוואר_-_משיכת_סנטר_לחזה",
		"מתיחת חזה בפתח": "drive_מתיחת_חזה_בפתח_דלת",
		"מתיחת ירך על מדרגה": "drive_שחרור_כופפי_ירך_בעמידה_על_מדרגה",
		"כפיפת מרפקים בזוגות": "drive_כפיפת_מרפקים_בזוגות",
		"חלק א' – מרוץ שליחים": "drive_מרוץ_שליחים_קבוצתי_עם_קונוסים",
		"תופסת": "drive_תופסת_קבוצתית_-_חציית_המגרש",
		"שכיבות סמיכה בזוגות": "push_up",
		"ריצה עם דלגית": "yt_jump_rope",
		"שכיבות סמיכה לאחור על ספסל (דיפס)": "bench_dips",
		"מאונטיין קליימר": "mountain_climber",
		"mountain climber": "mountain_climber",
		פלאנק: "plank",
		"פלאנק ברכיים": "פלאנק_ברכיים",
		"כפיפות בטן": "crunches",
		בטן: "crunches",
		"מתח אוסטרלי": "bodyweight_row",
		חימום: "warmup",
		"חימום ארוך": "warmup",
		"חימום קל": "warmup",
		מדרגות: "step_up",
		סופרמן: "superman",
		"גב תחתון": "superman",
		"מטפס הרים": "mountain_climber",
		"שכיבות סמיכה": "push_up",
		"שכיבות שמיכה": "push_up",
		"שכיבת שמיכה": "push_up",
		"שכיבת סמיכה": "push_up",
		שכיבות: "push_up",
		פלנק: "plank",
		plank: "plank",
		"סייד פלאנק": "פלאנק_צידי",
		"פלאנק צד": "פלאנק_צידי",
		"פוש אפ": "push_up",
		פושאפ: "push_up",
		"push up": "push_up",
		pushups: "push_up",
		"push ups": "push_up",
		סקוואט: "squat",
		דדליפט: "deadlift",
		חתירה: "barbell_row",
		"כפיפת מרפק": "bicep_curl",
		"פשיטת מרפק": "yt_tricep_pushdown",
		"הרמת רגליים": "leg_raise",
		"אדמה בוערת": "fast_feet",
		"שכיבות סמיכה בהתקדמות": "walking_push_up",
		"ניתורים במקום עם ברכיים לחזה": "tuck_jump",
		"הליכה על הידיים": "hand_walk_out",
		"ניתור לאדמה וגלגול": "sprawl",
		"ניתור לאדמה": "sprawl",
		גלגול: "sprawl",
		"זריקות כדור כוח מעל הראש": "med_ball_overhead_throw",
		"זריקות כדור כוח": "med_ball_overhead_throw",
		"מסירות כדור כוח": "med_ball_overhead_throw",
		"צעדי איילה": "agility_5_10_5",
		"תנועה הצידה": "agility_5_10_5",
		"תנועה לפנים": "agility_5_10_5",
		"תנועה לאחור": "agility_5_10_5",
		"תנועה הצידה ונגיעה": "agility_5_10_5",
		נגיעה: "agility_5_10_5",
		"פרפר הפוך משקל גוף": "bodyweight_reverse_fly",
		"australian pull-up": "bodyweight_row",
		"australian pull up": "bodyweight_row",
		"australian pullup": "bodyweight_row",
		"לאנצ'ים": "lunges",
		"לאנץ'ים": "lunges",
		"לאנג' במקום": "lunges",
		"לאנג׳ במקום": "lunges",
		"לאנצ'ים בהתקדמות": "yt_walking_lunge",
		"תרגיל יד אחורית": "yt_diamond_pushup",
		"ריצה מהירה": "yt_high_knees",
		"פיק-אפים": "yt_pull_up",
		"פיק־אפים": "yt_pull_up",
		"עליות מתח": "yt_pull_up",
		"תלייה פסיבית": "dead_hang",
		תלייה: "dead_hang",
		"ריצה קלה": "run_3000",
		"ריצה רצופה": "run_3000",
		אינטרוולים: "run_3000",
		"ריצת 3000": "run_3000",
		"ריצת 3000 מ׳": "run_3000",
		"ניתורים בכריעת ברך": "kneeling_jump",
		סקוואטים: "bodyweight_squat",
		"שכיבות סמיכה רגילות": "push_up",
	};

	var SOURCE_LABELS = {
		drive: "דרייב",
		local: "מקומי",
		youtube: "יוטיוב",
		link: "קישור חיצוני",
	};

	var catalog = {};
	// Existing catalog id → Meta AI media id that should play for it.
	var originalCovers = Object.create(null);
	// Hosted MP4 ids that are TrainerHub-owned (Meta AI or OneDrive mirrors).
	var ownedHostedIds = Object.create(null);
	var catalogReady = false;
	var readyWaiters = [];

	// Stated length wins; a pasted workout has none, so show the analyzer's
	// estimate marked as such, and never an empty "זמן:  דקות".
	function durationLabel(minutes, estimate) {
		var m = Number(minutes);
		if (m > 0) return m === 1 ? "דקה" : m + " דקות";
		var e = Number(estimate);
		if (e > 0)
			return Math.round(e) <= 1
				? "כדקה (הערכה)"
				: "כ־" + Math.round(e) + " דקות (הערכה)";
		return "לא צוין";
	}

	function esc(s) {
		return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
				"&": "&amp;",
				"<": "&lt;",
				">": "&gt;",
				'"': "&quot;",
				"'": "&#39;",
			}[c]));
	}

	function storeGet(key, fallback) {
		var raw;
		try {
			raw = localStorage.getItem(key);
			if (raw == null || raw === "") return fallback;
			return JSON.parse(raw);
		} catch (e) {
			return fallback;
		}
	}

	function storeSet(key, val) {
		var serialized;
		try {
			serialized = JSON.stringify(val);
			localStorage.setItem(key, serialized);
			return localStorage.getItem(key) === serialized;
		} catch (e) {
			return false;
		}
	}

	function storeRemove(key) {
		try {
			localStorage.removeItem(key);
		} catch (e) {}
	}

	// ---- Client details + measurements (extends the existing trainerhub_clients record) ----
	var CLIENT_GOALS = {
		strength: "כוח",
		hypertrophy: "מסת שריר",
		endurance: "סיבולת",
		weight_loss: "ירידה במשקל",
		health: "בריאות כללית",
		sport: "ספורט",
	};
	var CLIENT_LEVELS = {
		beginner: "מתחיל",
		intermediate: "בינוני",
		advanced: "מתקדם",
	};
	var WEEKDAYS_HE = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

	function numOrNull(v) {
		if (v === "" || v == null) return null;
		var n = Number(String(v).replace(",", "."));
		return isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null;
	}

	function filterClientDays(days) {
		if (!Array.isArray(days)) return [];
		return days
			.map(Number)
			.filter((d, i, a) => {
				if (d < 0 || d > 6) return false;
				if (d !== Math.floor(d)) return false;
				return a.indexOf(d) === i;
			})
			.sort();
	}

	function clientMeasurementsList(measurements) {
		if (!Array.isArray(measurements)) return [];
		return measurements.map(normalizeMeasurement).filter(Boolean);
	}

	function normalizeClientDetails(raw) {
		var r = raw && typeof raw === "object" ? raw : {};
		var goalKey = r.goal;
		var levelKey = r.level;
		return {
			nickname: String(r.nickname || "")
				.trim()
				.slice(0, 40),
			goal: CLIENT_GOALS[goalKey] ? goalKey : "",
			level: CLIENT_LEVELS[levelKey] ? levelKey : "",
			days: filterClientDays(r.days),
			measurements: clientMeasurementsList(r.measurements),
		};
	}

	function hasMeasurementValue(out) {
		if (out.weightKg != null) return true;
		if (out.waistCm != null) return true;
		return !!out.note;
	}

	function normalizeMeasurement(m) {
		var src = m && typeof m === "object" ? m : {};
		var out = {
			at: String(src.at || "").slice(0, 10),
			weightKg: numOrNull(src.weightKg),
			waistCm: numOrNull(src.waistCm),
			note: String(src.note || "")
				.trim()
				.slice(0, 120),
		};
		if (!/^\d{4}-\d{2}-\d{2}$/.test(out.at)) return null;
		if (!hasMeasurementValue(out)) return null;
		return out;
	}

	/** Writes goal/level/days/nickname onto the client object in place (other fields untouched). */
	function setClientDetails(client, details) {
		if (!client || typeof client !== "object") return client;
		var d = normalizeClientDetails(
			Object.assign({}, normalizeClientDetails(client), details || {}, {
				measurements: client.measurements,
			}),
		);
		client.nickname = d.nickname;
		client.goal = d.goal;
		client.level = d.level;
		client.days = d.days;
		client.measurements = d.measurements;
		return client;
	}

	/** Adds a measurement (newest last); same date replaces the earlier one of that day. */
	function addMeasurement(client, m) {
		if (!client || typeof client !== "object") return null;
		var now = new Date();
		var today =
			now.getFullYear() +
			"-" +
			String(now.getMonth() + 1).padStart(2, "0") +
			"-" +
			String(now.getDate()).padStart(2, "0");
		var item = normalizeMeasurement(Object.assign({ at: today }, m || {}));
		if (!item) return null;
		var list = normalizeClientDetails(client).measurements.filter((x) => x.at !== item.at);
		list.push(item);
		list.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
		client.measurements = list;
		return item;
	}

	function clientDetailsText(client) {
		var d = normalizeClientDetails(client);
		var parts = [];
		if (d.goal) parts.push("מטרה: " + CLIENT_GOALS[d.goal]);
		if (d.level) parts.push("רמה: " + CLIENT_LEVELS[d.level]);
		if (d.days.length)
			parts.push(
				"ימים: " +
					d.days
						.map((x) => WEEKDAYS_HE[x])
						.join(" "),
			);
		var m = d.measurements[d.measurements.length - 1];
		if (m)
			parts.push(
				"מדידה אחרונה " +
					m.at +
					(m.weightKg != null ? " · " + m.weightKg + " ק״ג" : "") +
					(m.waistCm != null ? " · מותן " + m.waistCm + " ס״מ" : ""),
			);
		return parts.join(" · ");
	}

	// ---- Password-encrypted backup/restore of every TrainerHub localStorage key (WebCrypto, no server) ----
	var BACKUP_FORMAT = "trainerhub-backup";
	var BACKUP_ITER = 210000;

	function nodeWebCrypto() {
		if (typeof require !== "function") return null;
		try {
			return require("crypto").webcrypto || null;
		} catch (e) {
			return null;
		}
	}

	function getSubtleCrypto() {
		var rc = root.crypto;
		if (rc && rc.subtle) return rc;
		return nodeWebCrypto();
	}

	function subtle() {
		var c = getSubtleCrypto();
		if (!c) throw new Error("הדפדפן לא תומך בהצפנה (WebCrypto).");
		if (!c.subtle) throw new Error("הדפדפן לא תומך בהצפנה (WebCrypto).");
		return c;
	}

	function bytesToB64(bytes) {
		var bin = "";
		var i;
		for (i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
		return typeof btoa === "function"
			? btoa(bin)
			: Buffer.from(bin, "binary").toString("base64");
	}

	function b64ToBytes(b64) {
		var bin =
			typeof atob === "function"
				? atob(b64)
				: Buffer.from(b64, "base64").toString("binary");
		var out = new Uint8Array(bin.length);
		var i;
		for (i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
		return out;
	}

	function shouldIncludeBackupKey(k, names) {
		if (!k) return false;
		if (k.indexOf("trainerhub_") !== 0) return false;
		return names.indexOf(k) === -1;
	}

	function backupKeyNames() {
		var names = Object.keys(KEYS).map((k) => KEYS[k]);
		var i, k;
		try {
			for (i = 0; i < localStorage.length; i++) {
				k = localStorage.key(i);
				if (shouldIncludeBackupKey(k, names)) names.push(k);
			}
		} catch (e) {}
		return names;
	}

	/** Snapshot of all TrainerHub keys as raw strings (only keys that exist). */
	function collectBackup() {
		var data = {};
		backupKeyNames().forEach((k) => {
			var v;
			try {
				v = localStorage.getItem(k);
				if (v != null) data[k] = v;
			} catch (e) {}
		});
		return data;
	}

	function deriveKey(password, salt, usage) {
		var c = subtle();
		return c.subtle
			.importKey(
				"raw",
				new TextEncoder().encode(String(password)),
				"PBKDF2",
				false,
				["deriveKey"],
			)
			.then((base) => c.subtle.deriveKey(
					{
						name: "PBKDF2",
						salt: salt,
						iterations: BACKUP_ITER,
						hash: "SHA-256",
					},
					base,
					{ name: "AES-GCM", length: 256 },
					false,
					[usage],
				));
	}

	/** Resolves to the JSON text of an encrypted backup file. */
	function encryptBackup(password, data) {
		if (!password || String(password).length < 6)
			return Promise.reject(new Error("סיסמה של 6 תווים לפחות."));
		var c;
		try {
			c = subtle();
		} catch (e) {
			return Promise.reject(e);
		}
		var payload = data || collectBackup();
		var salt = c.getRandomValues(new Uint8Array(16));
		var iv = c.getRandomValues(new Uint8Array(12));
		return deriveKey(password, salt, "encrypt")
			.then((key) => c.subtle.encrypt(
					{ name: "AES-GCM", iv: iv },
					key,
					new TextEncoder().encode(JSON.stringify(payload)),
				))
			.then((buf) => JSON.stringify({
					format: BACKUP_FORMAT,
					v: 1,
					createdAt: new Date().toISOString(),
					keys: Object.keys(payload).length,
					kdf: "PBKDF2-SHA256",
					iter: BACKUP_ITER,
					cipher: "AES-GCM-256",
					salt: bytesToB64(salt),
					iv: bytesToB64(iv),
					data: bytesToB64(new Uint8Array(buf)),
				}));
	}

	function parseBackupFile(text) {
		var file;
		try {
			file = typeof text === "string" ? JSON.parse(text) : text;
			if (!file) return null;
			if (file.format !== BACKUP_FORMAT) return null;
			if (!file.data) return null;
			return file;
		} catch (e) {
			return null;
		}
	}

	function validateDecryptedPayload(buf) {
		var data = JSON.parse(new TextDecoder().decode(buf));
		if (!data) throw new Error("bad");
		if (typeof data !== "object") throw new Error("bad");
		if (Array.isArray(data)) throw new Error("bad");
		return data;
	}

	/** Resolves to { key: rawString } or rejects with a Hebrew message. */
	function decryptBackup(text, password) {
		var file = parseBackupFile(text);
		if (!file) {
			return Promise.reject(new Error("הקובץ אינו גיבוי של TrainerHub."));
		}
		var c;
		try {
			c = subtle();
		} catch (e) {
			return Promise.reject(e);
		}
		return deriveKey(password, b64ToBytes(file.salt), "decrypt")
			.then((key) => c.subtle.decrypt(
					{ name: "AES-GCM", iv: b64ToBytes(file.iv) },
					key,
					b64ToBytes(file.data),
				))
			.then(
				validateDecryptedPayload,
				() => {
					throw new Error("סיסמה שגויה או קובץ פגום.");
				},
			);
	}

	/** Writes restored keys back. Keys not in the backup are left as they are (nothing is deleted). */
	function restoreBackup(data) {
		var restored = 0;
		Object.keys(data || {}).forEach((k) => {
			if (k.indexOf("trainerhub_") !== 0 || typeof data[k] !== "string") return;
			try {
				localStorage.setItem(k, data[k]);
				restored++;
			} catch (e) {}
		});
		return restored;
	}

	function isPlainObject(v) {
		return Boolean(v && typeof v === "object" && !Array.isArray(v));
	}

	function firstArrayField(obj, keys) {
		for (var i = 0; i < keys.length; i++) {
			if (Array.isArray(obj[keys[i]])) return obj[keys[i]].slice();
		}
		return [];
	}

	function resolveRawLibraryProfile(clientId) {
		var rawMap = storeGet(KEYS.clientProfiles, {});
		var map = isPlainObject(rawMap) ? rawMap : {};
		var id = String(clientId || "").trim();
		var raw = id ? map[id] : map[Object.keys(map)[0] || ""];
		if (raw && typeof raw === "object") return raw;
		var user = storeGet(KEYS.user, null);
		return user && typeof user === "object" ? user : {};
	}

	/** Safe personal-profile read for the exercise library. Never throws. */
	function getLibraryProfile(clientId) {
		try {
			var raw = resolveRawLibraryProfile(clientId);
			return {
				equipment: firstArrayField(raw, ["equipment", "availableEquipment"]),
				limitations: firstArrayField(raw, [
					"limitations",
					"restrictions",
					"injuries",
				]),
			};
		} catch (e) {
			return { equipment: [], limitations: [] };
		}
	}

	// ---- Workout-mode cues: per-set logging helpers, rest-end vibration/sound, Hebrew TTS (all offline, no network) ----
	/** First whole number in a reps value ("8-10" → 8, "12" → 12, "עד כשל" → null). */
	function parseRepsNumber(reps) {
		var m = String(reps == null ? "" : reps).match(/\d+/);
		var n = m ? Number(m[0]) : NaN;
		return n > 0 && n < 1000 ? n : null;
	}

	function workoutPrefs() {
		var p = storeGet(KEYS.workoutPrefs, null);
		p = p && typeof p === "object" ? p : {};
		return { tts: p.tts !== false, sound: p.sound !== false };
	}

	function setWorkoutPrefs(patch) {
		var next = Object.assign(workoutPrefs(), patch || {});
		storeSet(KEYS.workoutPrefs, next);
		return next;
	}

	/** Text spoken at the start of a rest: "מנוחה 60 שניות. הבא: סקוואט, 10 חזרות". */
	function nextExerciseSpeech(step) {
		if (!step) return "";
		var parts = [];
		if (step.duration) parts.push("מנוחה " + step.duration + " שניות.");
		if (step.nextName)
			parts.push(
				"הבא: " +
					step.nextName +
					(step.nextDetail ? ", " + step.nextDetail : ""),
			);
		return parts.join(" ");
	}

	function findHebrewVoice(synth) {
		if (!synth.getVoices) return null;
		var voices = synth.getVoices() || [];
		var i;
		for (i = 0; i < voices.length; i++) {
			if (/^he|^iw/i.test(voices[i].lang || "")) {
				return voices[i];
			}
		}
		return null;
	}

	/** Speaks Hebrew via the device's speechSynthesis (works offline with a local voice). Returns true if queued. */
	function speakHebrew(text, win) {
		if (!text) return false;
		var w = win || root;
		if (!w) return false;
		var synth = w.speechSynthesis;
		var Utter = w.SpeechSynthesisUtterance;
		if (!synth || !Utter) return false;
		var u, he;
		try {
			u = new Utter(String(text));
			u.lang = "he-IL";
			he = findHebrewVoice(synth);
			if (he) u.voice = he;
			synth.cancel();
			synth.speak(u);
			return true;
		} catch (e) {
			return false;
		}
	}

	var cueAudio = null;

	function playCueBeeps(ctx) {
		var t = ctx.currentTime;
		[0, 0.25].forEach((offset) => {
			var osc = ctx.createOscillator();
			var gain = ctx.createGain();
			osc.type = "sine";
			osc.frequency.value = 880;
			gain.gain.setValueAtTime(0.0001, t + offset);
			gain.gain.exponentialRampToValueAtTime(0.4, t + offset + 0.02);
			gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.18);
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.start(t + offset);
			osc.stop(t + offset + 0.2);
		});
	}

	function getCueAudio(win) {
		var AC = win.AudioContext || win.webkitAudioContext;
		if (!AC) return null;
		cueAudio = cueAudio || new AC();
		if (cueAudio.state === "suspended" && cueAudio.resume) {
			cueAudio.resume();
		}
		return cueAudio;
	}

	function tryVibrate(win) {
		var nav;
		try {
			nav = win.navigator;
			if (nav && typeof nav.vibrate === "function") {
				return !!nav.vibrate([200, 100, 200]);
			}
		} catch (e) {}
		return false;
	}

	/** Rest finished: vibrate + short double beep (AudioContext, no audio files). */
	function restEndCue(win, opts) {
		var w = win || root;
		var options = opts || {};
		var out = { vibrated: tryVibrate(w), beeped: false };
		if (options.sound === false) return out;
		var ctx;
		try {
			ctx = getCueAudio(w);
			if (ctx) {
				playCueBeeps(ctx);
				out.beeped = true;
			}
		} catch (e) {}
		return out;
	}

	/** Unlocks audio on a user gesture (iOS/Chrome autoplay rules). */
	function primeAudio(win) {
		try {
			return !!getCueAudio(win || root);
		} catch (e) {
			return false;
		}
	}

	function assetUrl(rel) {
		var path = (root.location && location.pathname) || "";
		if (/\/frontend(\/|$)/.test(path)) return "../" + rel.replace(/^\.\//, "");
		return "./" + rel.replace(/^\.\//, "");
	}

	function offerUrl() {
		return assetUrl("offer.html");
	}

	function printUrl() {
		return assetUrl("workout-print.html");
	}

	function hashAccessCode(code) {
		var s = String(code || "")
			.trim()
			.toUpperCase()
			.replace(/\s+/g, "");
		var h = 2166136261;
		var i;
		for (i = 0; i < s.length; i++) {
			h ^= s.charCodeAt(i);
			h = Math.imul(h, 16777619);
		}
		return h >>> 0;
	}

	function sanitizeBrand(name) {
		var s = String(name == null ? "" : name);
		var prev;
		do {
			prev = s;
			s = s.replace(/<[^>]*>/g, "");
		} while (s !== prev);
		s = s.replace(/\.mp4/gi, "").trim();
		if (s.length > 60) s = s.slice(0, 60);
		return s;
	}

	function emptyEntitlement() {
		return {
			tier: "free",
			canShare: false,
			canBrandedPdf: false,
			brand: "",
			at: 0,
		};
	}

	function entitlement() {
		var rec = storeGet(KEYS.access, null);
		if (!rec || rec.tier !== "trainer") return emptyEntitlement();
		return {
			tier: "trainer",
			canShare: true,
			canBrandedPdf: true,
			brand: sanitizeBrand(rec.brand || ""),
			at: rec.at || 0,
		};
	}

	function setEntitlement(rec) {
		rec = rec || {};
		if (rec.tier !== "trainer") {
			storeRemove(KEYS.access);
			return emptyEntitlement();
		}
		storeSet(KEYS.access, {
			tier: "trainer",
			brand: sanitizeBrand(rec.brand || ""),
			at: rec.at || Date.now(),
		});
		return entitlement();
	}

	function clearEntitlement() {
		storeRemove(KEYS.access);
		return emptyEntitlement();
	}

	function redeemAccessCode(code, brand) {
		if (hashAccessCode(code) !== ACCESS_HASH) {
			return {
				ok: false,
				error: "הקוד לא תואם. אין סליקה באתר — את הקוד מבקשים בדף ההצעה.",
			};
		}
		var ent = setEntitlement({ tier: "trainer", brand: brand });
		if (ent.tier !== "trainer") {
			return {
				ok: false,
				error:
					"הקוד נכון, אבל הגישה לא נשמרה: הדפדפן חוסם שמירה (למשל גלישה פרטית). פתחו בדפדפן רגיל ונסו שוב.",
			};
		}
		return { ok: true, entitlement: ent };
	}

	function aliasList(raw) {
		if (!raw || !Array.isArray(raw.aliases)) return [];
		return raw.aliases
			.filter((a) => a && String(a).trim())
			.map((a) => String(a).trim());
	}

	function aliasHit(entry, normalized, folded) {
		var list = entry && entry.aliases;
		var i;
		if (!list || !list.length) return false;
		for (i = 0; i < list.length; i++) {
			if (normalizeName(list[i]) === normalized || foldHe(list[i]) === folded)
				return true;
		}
		return false;
	}

	function entryList(val, fallback) {
		if (Array.isArray(val) && val.length) return val.slice();
		return [fallback];
	}

	function entrySec(val) {
		return val != null ? Number(val) : null;
	}

	function entryString(val) {
		return val ? String(val) : "";
	}

	function entrySource(e, defaultSource) {
		if (e.source) return e.source;
		return defaultSource || "local";
	}

	function entryTitle(e, id) {
		if (e.he) return e.he;
		if (e.id) return e.id;
		return id;
	}

	function normalizeEntry(id, raw, defaultSource) {
		var e = raw && typeof raw === "object" ? raw : {};
		var entryId = e.id || id;
		var drivePlay = drivePlayIdOk(e.drivePlayId) ? e.drivePlayId : "";
		var poster = typeof e.poster === "string" ? e.poster : "";
		var source = entrySource(e, defaultSource);
		var original = e.original === true || source === "metaai";
		var thirdParty = entryIsThirdParty(e, source, original);
		var reference = thirdParty
			? {
					youtubeId: entryString(e.youtubeId),
					driveId: entryString(e.driveId),
					drivePlayId: drivePlay,
					externalUrl: entryString(e.externalUrl),
					sourceUrl: entryString(e.sourceUrl),
					file: entryString(e.file),
				}
			: null;
		return {
			id: entryId,
			he: entryTitle(e, id),
			muscles: entryList(e.muscles, "core"),
			equipment: entryList(e.equipment, "none"),
			level: e.level || "beginner",
			aliases: aliasList(e),
			source: source,
			file: entryString(e.file),
			driveId: entryString(e.driveId),
			drivePlayId: drivePlay,
			youtubeId: entryString(e.youtubeId),
			folder: entryString(e.folder),
			externalUrl: entryString(e.externalUrl),
			available: e.available !== false,
			startSec: entrySec(e.startSec),
			endSec: entrySec(e.endSec),
			segmentOf: entryString(e.segmentOf),
			poster: poster,
			mediaId: entryString(e.mediaId),
			original: original,
			code: entryString(e.code),
			group: entryString(e.group),
			covers: Array.isArray(e.covers)
				? e.covers.filter((cid) => typeof cid === "string" && cid)
				: [],
			thirdParty: thirdParty,
			reference: reference,
		};
	}

	// Instagram reels, YouTube embeds, and other people's clips stay on the
	// entry as reference data. They are never a publishable player.
	function entryIsThirdParty(e, source, original) {
		if (!e || original) return false;
		if (e.thirdParty === true) return true;
		var ref = e.reference || {};
		if (
			/instagram\.com|youtube\.com|youtu\.be|facebook\.com|tiktok\.com/i.test(
				(e.externalUrl || "") +
					" " +
					(e.sourceUrl || "") +
					" " +
					(ref.sourceUrl || "") +
					" " +
					(ref.externalUrl || ""),
			)
		)
			return true;
		if (source === "onedrive" || source === "metaai") return false;
		if (source === "youtube" || source === "drive" || source === "drive-reel")
			return true;
		if (e.youtubeId) return true;
		if (e.driveId && source !== "onedrive" && source !== "metaai") return true;
		return false;
	}

	function isPlayable(e) {
		return !!(
			e &&
			e.available !== false &&
			(e.file || e.driveId || e.youtubeId || e.mediaId || e.original)
		);
	}

	// A catalog row can keep a local filename ("עבודה עם יד אחת.mp4") and also
	// carry a YouTube id. That filename is not a hosted file, so the embed is
	// what plays. A real https file still wins: the OneDrive mirror stays a video.
	// GitHub release files arrive as application/octet-stream behind a
	// github.com redirect, and browsers block them (ORB) when the page is on
	// github.io. drivePlayId is a live, link-shared Drive copy of the same clip
	// whose preview was checked; when present the card plays that copy.
	function drivePlayIdOk(id) {
		return typeof id === "string" && /^[A-Za-z0-9_-]{20,}$/.test(id);
	}

	function hasRemoteFile(entry) {
		return !!(entry && entry.file && /^https?:\/\//i.test(entry.file));
	}

	function playableKind(e) {
		if (!e || e.available === false) return null;
		if (resolvePlayId(e) || directFileOk(e)) return "file";
		if (e.original || e.source === "metaai" || (e.id && originalCovers[e.id]))
			return "file";
		if (isOwnedEntry(e)) return "file";
		if (
			e.thirdParty ||
			e.youtubeId ||
			e.driveId ||
			e.source === "youtube" ||
			e.source === "drive" ||
			e.source === "drive-reel" ||
			(e.externalUrl && blockedMediaUrl(e.externalUrl))
		)
			return "soon";
		if (e.file) return "file";
		return null;
	}

	function drivePreviewUrl(id) {
		if (!id) return "";
		return "https://drive.google.com/file/d/" + id + "/preview";
	}

	function youtubeEmbedUrl(id, startSec, endSec) {
		if (!id) return "";
		var url = "https://www.youtube.com/embed/" + id;
		var q = [];
		if (startSec != null && startSec >= 0)
			q.push("start=" + Math.floor(startSec));
		if (endSec != null && endSec > 0) q.push("end=" + Math.floor(endSec));
		return q.length ? url + "?" + q.join("&") : url;
	}

	function isValidLocalPoster(str) {
		if (!str) return false;
		if (str.indexOf("..") !== -1) return false;
		return !/^([a-z]+:|\/)/i.test(str);
	}

	function remotePosterUrl(entry) {
		var yt = entry.youtubeId || "";
		if (/^[A-Za-z0-9_-]{11}$/.test(yt)) {
			return "https://i.ytimg.com/vi/" + yt + "/hqdefault.jpg";
		}
		var drive = entry.driveId || entry.file_id || "";
		if (drive) {
			return (
				"https://drive.google.com/thumbnail?id=" +
				encodeURIComponent(drive) +
				"&sz=w480"
			);
		}
		return "";
	}

	// Poster for a library card. Only a relative illustration that ships with
	// the site is used. YouTube and Drive thumbnails are third-party media and
	// are not requested.
	function posterUrl(entry) {
		if (!entry) return "";
		var local = typeof entry.poster === "string" ? entry.poster.trim() : "";
		if (isValidLocalPoster(local)) return local;
		return "";
	}

	function isOnline() {
		if (typeof navigator === "undefined") return true;
		return navigator.onLine !== false;
	}

	function driveItemsFrom(driveData) {
		if (!driveData) return [];
		if (Array.isArray(driveData)) return driveData;
		if (Array.isArray(driveData.items)) return driveData.items;
		if (typeof driveData === "object") {
			return Object.keys(driveData)
				.filter((k) => k.charAt(0) !== "_")
				.map((k) => {
					var e = driveData[k] || {};
					return e.id ? e : Object.assign({ id: k }, e);
				});
		}
		return [];
	}

	function isPlainCatalogMap(obj) {
		if (!obj) return false;
		if (typeof obj !== "object") return false;
		return !Array.isArray(obj);
	}

	function mergeLocalCatalog(out, localMap) {
		if (!isPlainCatalogMap(localMap)) return;
		Object.keys(localMap).forEach((id) => {
			var item = localMap[id];
			var src = item && item.source ? item.source : "local";
			out[id] = normalizeEntry(id, item, src);
		});
	}

	function hasDuplicateAssetFile(out, file) {
		if (!file) return false;
		return Object.keys(out).some((existingId) => out[existingId] && out[existingId].file === file);
	}

	function rawItemSource(raw) {
		if (raw.source) return raw.source;
		return raw.file ? "onedrive" : "drive";
	}

	function rawItemId(raw) {
		return raw.id || raw.driveId || raw.file;
	}

	function ensureUniqueId(out, e) {
		var id = e.id;
		if (out[id]) return (e.source || "media") + "_" + id;
		return id;
	}

	function addDriveItemToCatalog(out, raw) {
		if (!raw) return;
		var e = normalizeEntry(
			rawItemId(raw),
			raw,
			rawItemSource(raw),
		);
		if (!isPlayable(e)) return;
		if (hasDuplicateAssetFile(out, e.file)) return;
		e.id = ensureUniqueId(out, e);
		out[e.id] = e;
	}

	function mergeUserCatalog(out, userList) {
		if (!Array.isArray(userList)) return;
		userList.forEach((raw) => {
			if (!raw || !raw.id) return;
			out[raw.id] = normalizeEntry(raw.id, raw, raw.source || "user");
		});
	}

	function mergeCatalogs(localMap, driveData, userList) {
		var out = {};
		mergeLocalCatalog(out, localMap);
		driveItemsFrom(driveData).forEach((raw) => {
			addDriveItemToCatalog(out, raw);
		});
		mergeUserCatalog(out, userList);
		return out;
	}

	function emptyArrayIfNull(arr) {
		return arr || [];
	}

	function catalogItemProp(val, fallback) {
		return val != null ? val : fallback;
	}

	function formatCatalogEntry(id, e) {
		var safe = e || {};
		return {
			id: id,
			he: safe.he,
			muscles: emptyArrayIfNull(safe.muscles),
			equipment: safe.equipment || ["none"],
			level: safe.level || "beginner",
			aliases: emptyArrayIfNull(safe.aliases),
			file: entryString(safe.file),
			source: safe.source || "local",
			driveId: entryString(safe.driveId),
			drivePlayId: entryString(safe.drivePlayId),
			youtubeId: entryString(safe.youtubeId),
			folder: entryString(safe.folder),
			externalUrl: entryString(safe.externalUrl),
			available: safe.available !== false,
			startSec: catalogItemProp(safe.startSec, null),
			endSec: catalogItemProp(safe.endSec, null),
			segmentOf: entryString(safe.segmentOf),
			poster: entryString(safe.poster),
			mediaId: entryString(safe.mediaId),
			original: safe.original === true,
			code: entryString(safe.code),
			group: entryString(safe.group),
			covers: Array.isArray(safe.covers) ? safe.covers.slice() : [],
			thirdParty: safe.thirdParty === true,
			reference: safe.reference || null,
		};
	}

	// An original that covers a catalog exercise with the same Hebrew name is
	// already shown on that exercise's card. Listing its own row too would show
	// the same clip twice under one title. The row stays in `catalog`, so its id
	// still resolves.
	function isSameNameCoverRow(e) {
		if (!e || !e.covers || !e.covers.length) return false;
		if (e.original !== true && e.source !== "metaai") return false;
		var mid = e.mediaId || e.id;
		var name = foldHe(e.he);
		var i, target;
		for (i = 0; i < e.covers.length; i++) {
			target = catalog[e.covers[i]];
			if (
				target &&
				originalCovers[e.covers[i]] === mid &&
				foldHe(target.he) === name
			)
				return true;
		}
		return false;
	}

	function catalogList() {
		return Object.keys(catalog)
			.filter((id) => !isSameNameCoverRow(catalog[id]))
			.map((id) => formatCatalogEntry(id, catalog[id]));
	}

	function heName(id) {
		if (!id) return "";
		if (HE_NAMES[id]) return HE_NAMES[id];
		if (catalog[id] && catalog[id].he) return catalog[id].he;
		return String(id).replace(/_/g, " ");
	}

	function mappedAlias(key) {
		if (!key) return null;
		var mapped = aliasId(key);
		if (!mapped) return null;
		var entry = catalog[mapped];
		if (entry && isPlayable(entry)) return entry;
		return null;
	}

	// The catalog id a spoken or pasted name stands for, even before the catalog loads.
	function aliasId(name) {
		return NAME_ALIASES[name] || NAME_ALIASES[normalizeName(name)] || NAME_ALIASES[foldHe(name)] || null;
	}

	function aliasListHas(entry, key) {
		if (!key) return false;
		var list = entry && entry.aliases;
		if (!list || !list.length) return false;
		var folded = foldHe(key);
		var i;
		for (i = 0; i < list.length; i++) {
			if (list[i] === key || foldHe(list[i]) === folded) return true;
		}
		return false;
	}

	// Reserves lines keep their dosage in the visible name («פלאנק 3×20 שנ׳»).
	// Lookup ignores the dose, then the pieces around «/», «או», and commas.
	function stripDosage(raw) {
		var s = String(raw || "");
		s = s.replace(/\([^)]*\)/g, " ");
		s = s.replace(/[−-]\s*\d+\s*%/g, " ");
		s = s.replace(/\d+\s*[×xX]\s*\d+(?:\s*[–\-־]\s*\d+)?\s*\+?/g, " ");
		s = s.replace(/\d+\s*[×xX](?=\s|$)/g, " ");
		s = s.replace(/[×xX]\s*\d+/g, " ");
		s = s.replace(
			/\d+\s*[–\-־]\s*\d+\s*(?:דק׳?|דקות|שנ׳?|שניות|מ׳|מטר|ק״מ|ק"מ)/g,
			" ",
		);
		s = s.replace(/\d+\s*(?:דק׳|דקות|שנ׳|שניות|מ׳|מטר|ק״מ|ק"מ)/g, " ");
		s = s.replace(/\d+\s*סטים/g, " ");
		s = s.replace(/לכל\s+רגל/g, " ");
		s = s.replace(/לכל\s+צד/g, " ");
		s = s.replace(/(?:^|\s)(?:מ׳|מטר|ק״מ|ק"מ|דק׳|שנ׳)(?=\s|$)/g, " ");
		s = s.replace(/^(?:חזרות|מטר)\s+/, "");
		s = s.replace(/\s+/g, " ").trim();
		return s.replace(/^[\s:·,|/–\-־]+|[\s:·,|/–\-־]+$/g, "");
	}

	function isMeaningfulCandidate(x) {
		return x.length >= 3 && x !== "או";
	}

	function addCleanCandidate(out, part) {
		var x = String(part || "")
			.replace(/^[\s:·,|/–\-־]+|[\s:·,|/–\-־]+$/g, "")
			.trim();
		if (!x || x.length < 2) return;
		if (out.indexOf(x) === -1) out.push(x);
	}

	function appendCandidateFallbacks(out, raw) {
		var s = String(raw || "");
		if (out.length === 0 && /(?:מ׳|ק״מ|ק"מ|דק׳)/.test(s)) {
			addCleanCandidate(out, "ריצת 3000");
		}
		if (!out.some(isMeaningfulCandidate) && /(?:מ׳|ק״מ|ק"מ)/.test(s)) {
			addCleanCandidate(out, "אינטרוולים");
		}
	}

	function nameCandidates(raw) {
		var stripped = stripDosage(raw);
		var out = [];
		addCleanCandidate(out, stripped);
		String(stripped)
			.split(/\s*(?:\/|,| או )\s*/)
			.forEach((part) => {
				addCleanCandidate(out, part);
				var bits = part.split(":");
				if (bits.length > 1) {
					bits.slice(1).forEach((b) => {
						addCleanCandidate(out, b);
					});
				}
			});
		appendCandidateFallbacks(out, raw);
		return out.filter(isMeaningfulCandidate);
	}

	function entryMatchesExactName(entry, key, name) {
		if (entry.he === name) return true;
		if (key === name) return true;
		return HE_NAMES[key] === name;
	}

	function entryMatchesPlayableName(entry, key, name, folded) {
		if (!entry || !isPlayable(entry)) return false;
		if (entryMatchesExactName(entry, key, name)) return true;
		if (aliasListHas(entry, name)) return true;
		return foldHe(entry.he) === folded;
	}

	function matchPlayableName(name) {
		if (!name) return null;
		var viaMap = mappedAlias(name);
		if (viaMap) return viaMap;
		var keys = Object.keys(catalog);
		var folded = foldHe(name);
		var i, entry, k;
		for (i = 0; i < keys.length; i++) {
			k = keys[i];
			entry = catalog[k];
			if (entryMatchesPlayableName(entry, k, name, folded)) {
				return entry;
			}
		}
		return null;
	}

	// A program step links by exact catalog id, then exact Hebrew title
	// (including HE_NAMES), then the explicit NAME_ALIASES map, then a row's
	// own aliases. A reserves line still shows its dosage; the dose is stripped
	// only for this lookup. Fuzzy contains-matching stays in matchCatalog.
	// Workouts built in the reel library (exercises.html → «התחל אימון», the
	// weekly «#reel-plan») carry the reel's own id: «drive-<fileId>» or
	// «ig-<shortcode>». Those are not catalog keys, so the steps opened with no
	// video, or with another clip that only shared the name. data/drive_videos.json
	// is the Drive copy of every reel; its file names end in « - <shortcode>.mp4».
	var reelDrive = {};
	var reelDriveIds = {};
	var reelEntries = {};

	// A Drive copy is named «<caption> - <shortcode>.mp4», but some are
	// «<caption> - <shortcode>-קטע1.mp4» (one segment of a long clip) and some
	// are just «<shortcode>.mp4». All three name the same reel, so all three
	// must map. The old «- <shortcode>.mp4»-only pattern left 127 shipped rows
	// unreachable, so their reels opened with no clip.
	function shortcodeFromReelName(name) {
		var s = String(name || "");
		var m = s.match(/ - ([A-Za-z0-9_-]{6,})(?:-קטע\d+)?\.mp4$/i);
		if (m) return m[1];
		m = s.match(/^([A-Za-z0-9_-]{6,})\.mp4$/i);
		return m ? m[1] : "";
	}

	function setReelDriveVideos(list) {
		reelDrive = {};
		reelDriveIds = {};
		reelEntries = {};
		(Array.isArray(list) ? list : []).forEach((row) => {
			var fileId = row && typeof row.fileId === "string" ? row.fileId : "";
			var m;
			if (!/^[A-Za-z0-9_-]{20,}$/.test(fileId)) return;
			reelDriveIds[fileId] = true;
			m = shortcodeFromReelName(row.name);
			if (m && !reelDrive[m]) reelDrive[m] = fileId;
		});
	}

	function entryHasDriveId(entry, fileId) {
		var ids = [entry.driveId, entry.drivePlayId, entry.legacyDriveId];
		return ids.indexOf(fileId) !== -1;
	}

	function findCatalogByDriveId(fileId) {
		var keys = Object.keys(catalog);
		for (var i = 0; i < keys.length; i++) {
			var entry = catalog[keys[i]];
			if (entry && isPlayable(entry) && entryHasDriveId(entry, fileId)) {
				return entry;
			}
		}
		return null;
	}

	function reelClip(step) {
		var id = step && typeof step.id === "string" ? step.id : "";
		var m = id.match(/^(drive|ig)-([A-Za-z0-9_-]+)$/);
		if (!m) return null;
		var fileId = m[1] === "drive" ? m[2] : reelDrive[m[2]];
		if (!fileId || !reelDriveIds[fileId]) return null;
		var existing = findCatalogByDriveId(fileId);
		if (existing) return existing;
		if (!reelEntries[id]) {
			reelEntries[id] = {
				id: id,
				he: step.name || "",
				driveId: fileId,
				source: "drive-reel",
			};
		}
		return reelEntries[id];
	}

	function coveredStub(id, name) {
		var mid = originalCovers[id];
		if (!mid) return null;
		var keys = Object.keys(catalog);
		var i, e;
		for (i = 0; i < keys.length; i++) {
			e = catalog[keys[i]];
			if (!e || (e.mediaId !== mid && e.id !== mid)) continue;
			return {
				id: id,
				he: name || e.he,
				muscles: e.muscles,
				equipment: e.equipment,
				level: e.level,
				source: "metaai",
				original: true,
				mediaId: mid,
				available: true,
			};
		}
		return null;
	}

	function matchesDirectKey(entry, key, id, name) {
		if (id && (entry.id === id || key === id)) return true;
		if (!name) return false;
		return entry.he === name || key === name || HE_NAMES[key] === name;
	}

	function findCatalogDirect(id, name) {
		var keys = Object.keys(catalog);
		for (var i = 0; i < keys.length; i++) {
			var entry = catalog[keys[i]];
			if (!entry || !isPlayable(entry)) continue;
			if (matchesDirectKey(entry, keys[i], id, name)) return entry;
		}
		return null;
	}

	function matchesAliasOrFolded(entry, id, name) {
		if (aliasListHas(entry, id)) return true;
		if (!name) return false;
		if (aliasListHas(entry, name)) return true;
		return foldHe(entry.he) === foldHe(name);
	}

	function findCatalogByAlias(id, name) {
		var viaMap = mappedAlias(id);
		if (!viaMap && name && name !== id) viaMap = mappedAlias(name);
		if (viaMap) return viaMap;
		var keys = Object.keys(catalog);
		for (var i = 0; i < keys.length; i++) {
			var entry = catalog[keys[i]];
			if (!entry || !isPlayable(entry)) continue;
			if (matchesAliasOrFolded(entry, id, name)) return entry;
		}
		return null;
	}

	function findCatalogByNameCandidates(name) {
		if (!name) return null;
		var candidates = nameCandidates(name);
		var c, hit;
		for (c = 0; c < candidates.length; c++) {
			if (candidates[c] === name) continue;
			hit = matchPlayableName(candidates[c]);
			if (hit) return hit;
		}
		for (c = 0; c < candidates.length; c++) {
			if (candidates[c] === name || candidates[c].length < 3) continue;
			hit = matchCatalog(candidates[c]);
			if (hit && isPlayable(hit)) return hit;
		}
		return null;
	}

	function findExercise(step) {
		if (!step) return null;
		var id = step.id || step.name;
		var direct = id ? catalog[id] : null;
		if (direct && isPlayable(direct)) return direct;
		// A saved workout can still name an id that the merge dropped, or a reel
		// id an original was matched to. Play that original and keep the id.
		var covered = id ? coveredStub(id, step.name) : null;
		if (covered) return covered;
		var reel = reelClip(step);
		if (reel) return reel;
		var name = step.name;
		return (
			findCatalogDirect(id, name) ||
			findCatalogByAlias(id, name) ||
			findCatalogByNameCandidates(name)
		);
	}

	function catalogSrc(file) {
		if (!file) return "";
		if (/^https?:\/\//i.test(file)) return file;
		if (/^(\.\.\/|\.\/|\/)/.test(file)) return file;
		var name = String(file).replace(/^videos\//, "");
		var encoded = name
			.split("/")
			.map((part) => encodeURIComponent(part))
			.join("/");
		return assetUrl("videos/" + encoded);
	}

	function phaseLabel(name) {
		return PHASE_LABELS[name] || name;
	}

	function exerciseRestSeconds(x) {
		if (x.restSeconds != null) return x.restSeconds;
		return x.rest_seconds != null ? x.rest_seconds : null;
	}

	function toMainPhaseExercise(x) {
		return {
			name: heName(x.name),
			id: x.id || x.name,
			sets: x.sets != null ? x.sets : null,
			reps: x.reps != null ? x.reps : null,
			duration_seconds: x.duration_seconds != null ? x.duration_seconds : null,
			rest_seconds: exerciseRestSeconds(x),
			notes: x.notes || null,
		};
	}

	function toTimedBlockExercises(name) {
		if (!name) return [];
		return [
			{
				name: heName(name),
				id: name,
				sets: 1,
				reps: null,
				duration_seconds: 180,
				rest_seconds: null,
				notes: null,
			},
		];
	}

	function buildWorkoutEnvelope(d, meta, phases, duration) {
		return {
			title: d.title || "אימון " + (d.day || ""),
			duration_minutes: duration,
			participants: 1,
			equipment: meta.equipment || [],
			intensity: meta.intensity || "medium",
			tags: meta.tags || ["program"],
			phases: phases,
		};
	}

	function toPhasesWorkout(d, meta) {
		meta = meta || {};
		if (d && Array.isArray(d.phases) && d.phases.length) {
			var existingDur = d.duration_minutes || phasesMinutes(d.phases) || 45;
			return buildWorkoutEnvelope(d, meta, d.phases, existingDur);
		}
		var mainEx = (d.exercises || []).map(toMainPhaseExercise);
		var mainSeconds = mainEx.reduce((a, ex) => a + draftExerciseSeconds(ex), 0);
		var phases = [
			{
				name: "Warm-up",
				duration_minutes: 5,
				exercises: toTimedBlockExercises(d.warmUp),
			},
			{
				name: "Main",
				duration_minutes: Math.round(mainSeconds / 60),
				exercises: mainEx,
			},
			{
				name: "Cool-down",
				duration_minutes: 5,
				exercises: toTimedBlockExercises(d.coolDown),
			},
		];
		return buildWorkoutEnvelope(d, meta, phases, phasesMinutes(phases));
	}

	function phasesMinutes(phases) {
		return (phases || []).reduce((a, ph) => a + (Number(ph && ph.duration_minutes) || 0), 0);
	}

	function singleSetVolume(set) {
		if (!set || typeof set !== "object") return 0;
		if (typeof set.reps !== "number" || typeof set.weightKg !== "number") {
			return 0;
		}
		if (!(set.reps > 0) || !(set.weightKg > 0)) return 0;
		return set.reps * set.weightKg;
	}

	function workoutVolume(sets) {
		if (!Array.isArray(sets)) return 0;
		var total = 0;
		for (var i = 0; i < sets.length; i++) {
			total += singleSetVolume(sets[i]);
		}
		return Math.round(total * 10) / 10;
	}

	function utf8ToB64url(str) {
		var bytes = new TextEncoder().encode(String(str));
		var bin = "";
		var i;
		for (i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
		return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
	}

	function b64urlToUtf8(s) {
		var t = String(s || "")
			.replace(/-/g, "+")
			.replace(/_/g, "/");
		while (t.length % 4) t += "=";
		var bin = atob(t);
		var bytes = new Uint8Array(bin.length);
		var i;
		for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
		return new TextDecoder().decode(bytes);
	}

	function compactGroupPlan(g) {
		if (!g) return null;
		return {
			s: g.stations || 1,
			p: g.per_station || 1,
			h: g.he || "",
		};
	}

	function compactExerciseRow(ex) {
		var row = { n: ex.name };
		if (ex.id) row.id = ex.id;
		if (ex.sets != null) row.s = ex.sets;
		if (ex.reps != null) row.r = ex.reps;
		if (ex.duration_seconds != null) row.ds = ex.duration_seconds;
		if (ex.rest_seconds != null) row.rs = ex.rest_seconds;
		if (ex.notes != null && ex.notes !== "") row.no = ex.notes;
		return row;
	}

	function compactPlanPhase(ph) {
		return {
			n: ph.name,
			e: (ph.exercises || []).map(compactExerciseRow),
		};
	}

	function compactPlan(w) {
		w = w || {};
		return {
			t: w.title || "אימון",
			d: w.duration_minutes || null,
			i: w.intensity || null,
			c: w.participants || 1,
			q: w.equipment || [],
			g: compactGroupPlan(w.group_plan),
			p: (w.phases || []).map(compactPlanPhase),
		};
	}

	function expandGroupPlan(g) {
		if (!g) return null;
		return {
			stations: g.s || 1,
			per_station: g.p || 1,
			he: g.h || "",
		};
	}

	function expandExerciseRow(ex) {
		var hasNotes = ex.no != null && ex.no !== "";
		return {
			name: ex.n,
			id: ex.id || null,
			sets: ex.s != null ? ex.s : null,
			reps: ex.r != null ? ex.r : null,
			duration_seconds: ex.ds != null ? ex.ds : null,
			rest_seconds: ex.rs != null ? ex.rs : null,
			notes: hasNotes ? ex.no : null,
		};
	}

	function expandPlanPhase(ph) {
		return {
			name: ph.n,
			exercises: (ph.e || []).map(expandExerciseRow),
		};
	}

	function expandPlan(c) {
		c = c || {};
		return {
			title: c.t || "אימון",
			duration_minutes: c.d || null,
			intensity: c.i || null,
			participants: c.c || 1,
			equipment: c.q || [],
			group_plan: expandGroupPlan(c.g),
			phases: (c.p || []).map(expandPlanPhase),
		};
	}

	function workoutModeUrl() {
		var here = location.href.split("#")[0].split("?")[0];
		if (/workout-mode\.html$/i.test(here)) return here;
		if (/\/frontend(\/index\.html)?\/?$/i.test(here)) {
			return (
				here.replace(/index\.html$/i, "").replace(/\/?$/, "/") +
				"workout-mode.html"
			);
		}
		if (/\/frontend\//i.test(here)) {
			return here.replace(/\/frontend\/[^/]*$/, "/frontend/workout-mode.html");
		}
		var base = here.replace(/\/[^/]+\.html$/i, "/");
		return base.replace(/\/?$/, "/") + "frontend/workout-mode.html";
	}

	function encodeLink(workout, meta) {
		meta = meta || {};
		var payload = {
			p: compactPlan(workout),
			wa: meta.wa || "",
			n: meta.name || "",
			tid: meta.tid || "t_" + Date.now().toString(36),
		};
		return workoutModeUrl() + "#TH." + utf8ToB64url(JSON.stringify(payload));
	}

	function shareToClient(workout, meta) {
		if (!entitlement().canShare) {
			return {
				ok: false,
				gated: true,
				code: "share_requires_trainer",
				offerUrl: offerUrl(),
			};
		}
		if (!workout) {
			return { ok: false, error: "אין אימון לשיתוף" };
		}
		return { ok: true, url: encodeLink(workout, meta || {}) };
	}

	// Copy text to the clipboard. Resolves {ok:true} only after a real copy.
	function copyText(text) {
		return new Promise((resolve) => {
			var nav, clip;
			try {
				nav = typeof navigator !== "undefined" ? navigator : root.navigator;
				clip = nav && nav.clipboard;
				if (!clip || typeof clip.writeText !== "function") {
					resolve({ ok: false });
					return;
				}
				clip.writeText(String(text)).then(
					() => {
						resolve({ ok: true });
					},
					() => {
						resolve({ ok: false });
					},
				);
			} catch (e) {
				resolve({ ok: false });
			}
		});
	}

	function manualCopyMarkup(text) {
		return (
			'<div class="th-manual-copy" role="status">' +
			"<p>הדפדפן חסם העתקה אוטומטית. סמנו את הטקסט והעתיקו ידנית:</p>" +
			'<textarea readonly rows="3" style="width:100%;direction:ltr">' +
			esc(text) +
			"</textarea>" +
			"</div>"
		);
	}

	function clearManualCopyBox(anchor) {
		var host = anchor && anchor.parentNode;
		if (!host || !host.querySelector) return;
		var prev = host.querySelector(".th-manual-copy");
		if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
	}

	function insertManualCopyBox(anchor, position, text) {
		if (!anchor || !anchor.insertAdjacentHTML) return;
		anchor.insertAdjacentHTML(position || "afterend", manualCopyMarkup(text));
	}

	// Copy, or show the text for a manual copy next to `anchor`. onOk runs only after a real copy.
	// A box left by an earlier refused copy is removed either way: after a later
	// successful copy it would still show the old link (e.g. the plan before the
	// dropdown changed) as if it were the one to send.
	function copyOrShow(text, anchor, onOk, position) {
		return copyText(text).then((r) => {
			clearManualCopyBox(anchor);
			if (r.ok) {
				if (onOk) onOk();
				return r;
			}
			insertManualCopyBox(anchor, position, text);
			return r;
		});
	}

	function gateMarkup(kind) {
		var title =
			kind === "pdf"
				? "ייצוא ממותג ללקוח כלול במסלול מאמן"
				: "שיתוף אימון ללקוח כלול במסלול מאמן";
		return (
			'<div class="th-gate" role="status">' +
			"<p><strong>" +
			esc(title) +
			"</strong></p>" +
			"<p>מסלול המאמן חינם כרגע, בלי CRM. אין סליקה באתר — מבקשים קוד גישה ומקבלים אותו בחינם.</p>" +
			'<p><a class="th-gate-link" href="' +
			esc(offerUrl()) +
			'#share">לפרטי ההצעה</a></p>' +
			"</div>"
		);
	}

	function extractHashToken(raw) {
		if (raw.indexOf("TH.") === 0) return raw.slice(3);
		if (raw.indexOf("p=") === 0) return raw.slice(2);
		return null;
	}

	function decodeHashPayload(token) {
		var data = JSON.parse(b64urlToUtf8(token));
		if (!data || !data.p) return null;
		return {
			workout: expandPlan(data.p),
			wa: data.wa || "",
			name: data.n || "",
			tid: data.tid || "",
		};
	}

	function decodeHash(hash) {
		var source = hash || location.hash || "";
		var raw = String(source).replace(/^#/, "");
		var token = raw ? extractHashToken(raw) : null;
		if (!token) return null;
		try {
			return decodeHashPayload(token);
		} catch (e) {
			return null;
		}
	}

	// ---- QR code (self-written, no library, no network) ----------------------
	// Byte mode, error correction M (falls back to L for long links), versions
	// 1-40, all 8 masks scored. Follows ISO/IEC 18004; output is an SVG string.
	var QR_ECC = {
		L: [
			-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30,
			28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
			30, 30, 30, 30,
		],
		M: [
			-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28,
			26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
			28, 28, 28, 28, 28,
		],
	};
	var QR_BLOCKS = {
		L: [
			-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9,
			10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
		],
		M: [
			-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17,
			17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47,
			49,
		],
	};
	function qrRawModules(ver) {
		var r = (16 * ver + 128) * ver + 64;
		var n;
		if (ver >= 2) {
			n = Math.floor(ver / 7) + 2;
			r -= (25 * n - 10) * n - 55;
			if (ver >= 7) r -= 36;
		}
		return r;
	}
	function qrDataCodewords(ver, ecl) {
		return (
			Math.floor(qrRawModules(ver) / 8) - QR_ECC[ecl][ver] * QR_BLOCKS[ecl][ver]
		);
	}
	function gfMul(x, y) {
		var z = 0;
		var i;
		for (i = 7; i >= 0; i--) {
			z = (z << 1) ^ ((z >>> 7) * 0x11d);
			z ^= ((y >>> i) & 1) * x;
		}
		return z & 0xff;
	}
	function rsDivisor(degree) {
		var res = [];
		var i, j;
		for (i = 0; i < degree - 1; i++) res.push(0);
		res.push(1);
		var root = 1;
		for (i = 0; i < degree; i++) {
			for (j = 0; j < res.length; j++) {
				res[j] = gfMul(res[j], root);
				if (j + 1 < res.length) res[j] ^= res[j + 1];
			}
			root = gfMul(root, 0x02);
		}
		return res;
	}
	function rsRemainder(data, div) {
		var res = div.map(() => 0);
		data.forEach((b) => {
			var f = b ^ res.shift();
			res.push(0);
			div.forEach((c, i) => {
				res[i] ^= gfMul(c, f);
			});
		});
		return res;
	}
	function qrAlignPositions(ver, size) {
		if (ver === 1) return [];
		var n = Math.floor(ver / 7) + 2;
		var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
		var res = [6];
		var pos;
		for (pos = size - 7; res.length < n; pos -= step) res.splice(1, 0, pos);
		return res;
	}
	function qrCountPattern(str, pat) {
		var hits = 0;
		var idx = str.indexOf(pat, 0);
		while (idx !== -1) {
			hits++;
			idx = str.indexOf(pat, idx + 1);
		}
		return hits;
	}

	function qrSingleLinePenalty(size, readCell) {
		var p = 0;
		var run = 1;
		var s = "";
		for (var b = 0; b < size; b++) {
			var v = readCell(b);
			s += v ? "1" : "0";
			if (b > 0 && v === readCell(b - 1)) {
				run++;
			} else {
				if (run >= 5) p += run - 2;
				run = 1;
			}
		}
		if (run >= 5) p += run - 2;
		var pad = "0000" + s + "0000";
		p += qrCountPattern(pad, "10111010000") * 40;
		p += qrCountPattern(pad, "00001011101") * 40;
		return p;
	}

	function qrLinesPenalty(size, get) {
		var p = 0;
		for (var a = 0; a < size; a++) {
			p += qrSingleLinePenalty(size, (b) => get(a, b));
		}
		return p;
	}

	function qrIsUniformBlock(m, x, y) {
		var c = m[y][x];
		if (c !== m[y][x + 1]) return false;
		return c === m[y + 1][x] && c === m[y + 1][x + 1];
	}

	function qrBlockAndDarkStats(m, size) {
		var p = 0;
		var dark = 0;
		for (var y = 0; y < size; y++) {
			for (var x = 0; x < size; x++) {
				if (m[y][x]) dark++;
				if (x < size - 1 && y < size - 1 && qrIsUniformBlock(m, x, y)) {
					p += 3;
				}
			}
		}
		return { penalty: p, dark: dark };
	}

	function qrPenalty(m, size) {
		var p = qrLinesPenalty(size, (a, b) => m[a][b]);
		p += qrLinesPenalty(size, (a, b) => m[b][a]);
		var stats = qrBlockAndDarkStats(m, size);
		var total = size * size;
		var balance =
			Math.max(0, Math.ceil(Math.abs(stats.dark * 20 - total * 10) / total) - 1) *
			10;
		return p + stats.penalty + balance;
	}

	function qrUtf8Bytes(text) {
		var utf = unescape(encodeURIComponent(String(text || "")));
		var bytes = [];
		for (var i = 0; i < utf.length; i++) bytes.push(utf.charCodeAt(i));
		return bytes;
	}

	function qrPickVersionForEcl(byteLen, ecl) {
		for (var v = 1; v <= 40; v++) {
			var bits = 4 + (v < 10 ? 8 : 16) + byteLen * 8;
			if (bits <= qrDataCodewords(v, ecl) * 8) return { ver: v, ecl: ecl };
		}
		return null;
	}

	function qrPickVersion(byteLen) {
		return (
			qrPickVersionForEcl(byteLen, "M") || qrPickVersionForEcl(byteLen, "L")
		);
	}

	function qrPushBits(bb, val, len) {
		for (var k = len - 1; k >= 0; k--) bb.push((val >>> k) & 1);
	}

	function qrBitsToBytes(bb) {
		var data = [];
		for (var i = 0; i < bb.length; i += 8) {
			var byte = 0;
			for (var j = 0; j < 8; j++) byte = (byte << 1) | bb[i + j];
			data.push(byte);
		}
		return data;
	}

	function qrEncodeBytes(bytes, ver, ecl) {
		var cap = qrDataCodewords(ver, ecl) * 8;
		var bb = [];
		qrPushBits(bb, 4, 4);
		qrPushBits(bb, bytes.length, ver < 10 ? 8 : 16);
		bytes.forEach((b) => {
			qrPushBits(bb, b, 8);
		});
		qrPushBits(bb, 0, Math.min(4, cap - bb.length));
		qrPushBits(bb, 0, (8 - (bb.length % 8)) % 8);
		for (var pad = 0xec; bb.length < cap; pad ^= 0xec ^ 0x11) {
			qrPushBits(bb, pad, 8);
		}
		return qrBitsToBytes(bb);
	}

	function qrInterleaveBlocks(data, ver, ecl) {
		var nb = QR_BLOCKS[ecl][ver];
		var eccLen = QR_ECC[ecl][ver];
		var raw = Math.floor(qrRawModules(ver) / 8);
		var nShort = nb - (raw % nb);
		var shortLen = Math.floor(raw / nb);
		var div = rsDivisor(eccLen);
		var blocks = [];
		var k = 0;
		var i, j;
		for (i = 0; i < nb; i++) {
			var dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
			k += dat.length;
			var ecc = rsRemainder(dat, div);
			if (i < nShort) dat.push(0);
			blocks.push(dat.concat(ecc));
		}
		var words = [];
		for (i = 0; i < blocks[0].length; i++) {
			for (j = 0; j < blocks.length; j++) {
				if (i !== shortLen - eccLen || j >= nShort) words.push(blocks[j][i]);
			}
		}
		return words;
	}

	function qrCreateGrid(size) {
		var mod = [];
		var fn = [];
		for (var i = 0; i < size; i++) {
			mod.push(new Array(size).fill(false));
			fn.push(new Array(size).fill(false));
		}
		return {
			size: size,
			mod: mod,
			fn: fn,
			setFn: (x, y, d) => {
				mod[y][x] = d;
				fn[y][x] = true;
			},
		};
	}

	function qrDrawFinderAt(grid, cx, cy) {
		for (var dy = -4; dy <= 4; dy++) {
			for (var dx = -4; dx <= 4; dx++) {
				var xx = cx + dx;
				var yy = cy + dy;
				if (xx < 0 || xx >= grid.size || yy < 0 || yy >= grid.size) continue;
				var d = Math.max(Math.abs(dx), Math.abs(dy));
				grid.setFn(xx, yy, d !== 2 && d !== 4);
			}
		}
	}

	function qrDrawFinderAndTiming(grid) {
		var size = grid.size;
		for (var i = 0; i < size; i++) {
			grid.setFn(6, i, i % 2 === 0);
			grid.setFn(i, 6, i % 2 === 0);
		}
		qrDrawFinderAt(grid, 3, 3);
		qrDrawFinderAt(grid, size - 4, 3);
		qrDrawFinderAt(grid, 3, size - 4);
	}

	function qrIsCornerAlign(i, j, na) {
		if (i === 0 && j === 0) return true;
		if (i === 0 && j === na - 1) return true;
		return i === na - 1 && j === 0;
	}

	function qrDrawAlignSquare(grid, cx, cy) {
		for (var ay = -2; ay <= 2; ay++) {
			for (var ax = -2; ax <= 2; ax++) {
				grid.setFn(
					cx + ax,
					cy + ay,
					Math.max(Math.abs(ax), Math.abs(ay)) !== 1,
				);
			}
		}
	}

	function qrDrawAlignmentPatterns(grid, ver) {
		var al = qrAlignPositions(ver, grid.size);
		var na = al.length;
		for (var i = 0; i < na; i++) {
			for (var j = 0; j < na; j++) {
				if (!qrIsCornerAlign(i, j, na)) {
					qrDrawAlignSquare(grid, al[i], al[j]);
				}
			}
		}
	}

	function qrDrawFormatBits(grid, ecl, mask) {
		var d = ((ecl === "L" ? 1 : 0) << 3) | mask;
		var r = d;
		var q;
		for (q = 0; q < 10; q++) r = (r << 1) ^ ((r >>> 9) * 0x537);
		var bits = ((d << 10) | r) ^ 0x5412;
		function bit(n) {
			return ((bits >>> n) & 1) !== 0;
		}
		for (q = 0; q <= 5; q++) grid.setFn(8, q, bit(q));
		grid.setFn(8, 7, bit(6));
		grid.setFn(8, 8, bit(7));
		grid.setFn(7, 8, bit(8));
		for (q = 9; q < 15; q++) grid.setFn(14 - q, 8, bit(q));
		for (q = 0; q < 8; q++) grid.setFn(grid.size - 1 - q, 8, bit(q));
		for (q = 8; q < 15; q++) grid.setFn(8, grid.size - 15 + q, bit(q));
		grid.setFn(8, grid.size - 8, true);
	}

	function qrDrawVersionBits(grid, ver) {
		if (ver < 7) return;
		var r = ver;
		var i;
		for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
		var vb = (ver << 12) | r;
		for (i = 0; i < 18; i++) {
			var on = ((vb >>> i) & 1) !== 0;
			var a = grid.size - 11 + (i % 3);
			var b = Math.floor(i / 3);
			grid.setFn(a, b, on);
			grid.setFn(b, a, on);
		}
	}

	function qrPlaceDataWords(grid, words) {
		var size = grid.size;
		var totalBits = words.length * 8;
		var bi = 0;
		for (var right = size - 1; right >= 1; right -= 2) {
			if (right === 6) right = 5;
			var up = ((right + 1) & 2) === 0;
			for (var vert = 0; vert < size; vert++) {
				var y = up ? size - 1 - vert : vert;
				for (var j = 0; j < 2; j++) {
					var x = right - j;
					if (!grid.fn[y][x] && bi < totalBits) {
						grid.mod[y][x] = ((words[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0;
						bi++;
					}
				}
			}
		}
	}

	var QR_MASK_FNS = [
		(x, y) => (x + y) % 2 === 0,
		(x, y) => y % 2 === 0,
		(x) => x % 3 === 0,
		(x, y) => (x + y) % 3 === 0,
		(x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
		(x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
		(x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
		(x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
	];

	function qrApplyMask(grid, mask) {
		var test = QR_MASK_FNS[mask] || QR_MASK_FNS[7];
		for (var yy = 0; yy < grid.size; yy++) {
			for (var xx = 0; xx < grid.size; xx++) {
				if (!grid.fn[yy][xx] && test(xx, yy)) {
					grid.mod[yy][xx] = !grid.mod[yy][xx];
				}
			}
		}
	}

	function qrChooseBestMask(grid, ecl) {
		var best = 0;
		var bestP = Infinity;
		for (var mk = 0; mk < 8; mk++) {
			qrApplyMask(grid, mk);
			qrDrawFormatBits(grid, ecl, mk);
			var pen = qrPenalty(grid.mod, grid.size);
			if (pen < bestP) {
				bestP = pen;
				best = mk;
			}
			qrApplyMask(grid, mk);
		}
		return best;
	}

	// Returns {version, ecl, size, modules[y][x] booleans} or null when the text
	// is too long for any version.
	function qrMatrix(text) {
		var bytes = qrUtf8Bytes(text);
		var spec = qrPickVersion(bytes.length);
		if (!spec) return null;
		var data = qrEncodeBytes(bytes, spec.ver, spec.ecl);
		var words = qrInterleaveBlocks(data, spec.ver, spec.ecl);
		var grid = qrCreateGrid(spec.ver * 4 + 17);
		qrDrawFinderAndTiming(grid);
		qrDrawAlignmentPatterns(grid, spec.ver);
		qrDrawFormatBits(grid, spec.ecl, 0);
		qrDrawVersionBits(grid, spec.ver);
		qrPlaceDataWords(grid, words);
		var best = qrChooseBestMask(grid, spec.ecl);
		qrApplyMask(grid, best);
		qrDrawFormatBits(grid, spec.ecl, best);
		return {
			version: spec.ver,
			ecl: spec.ecl,
			size: grid.size,
			mask: best,
			modules: grid.mod,
		};
	}

	// SVG with a 4-module quiet zone, dark on white so phone cameras read it on a dark page.
	function qrSvg(text, opts) {
		opts = opts || {};
		var q = qrMatrix(text);
		if (!q) return "";
		var n = q.size + 8,
			d = "";
		var y, x;
		for (y = 0; y < q.size; y++) {
			for (x = 0; x < q.size; x++)
				if (q.modules[y][x]) d += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z";
		}
		var px = opts.size || 220;
		return (
			'<svg xmlns="http://www.w3.org/2000/svg" class="th-qr" role="img" aria-label="' +
			esc(opts.label || "קוד QR לקישור") +
			'" width="' +
			px +
			'" height="' +
			px +
			'" viewBox="0 0 ' +
			n +
			" " +
			n +
			'" shape-rendering="crispEdges">' +
			'<rect width="' +
			n +
			'" height="' +
			n +
			'" fill="#fff"/><path fill="#000" d="' +
			d +
			'"/></svg>'
		);
	}

	// Markup shown under a share action: the QR plus the link itself.
	function shareQrMarkup(url) {
		var svg = qrSvg(url, { label: "קוד QR לקישור האימון" });
		if (!svg) return "";
		return (
			'<figure class="th-share-qr" data-role="share-qr" style="margin:12px 0;text-align:center">' +
			svg +
			'<figcaption style="font-size:0.8rem;margin-top:6px">סורקים במצלמה של הטלפון כדי לפתוח את האימון (נוצר במכשיר, בלי שירות חיצוני)</figcaption></figure>'
		);
	}

	function valOrDefault(val, fallback) {
		return val != null ? val : fallback;
	}

	function pickNumericField(primary, fallback) {
		var raw = primary != null ? primary : fallback;
		return Number(raw) || 0;
	}

	function encodeResult(result) {
		var r = result || {};
		var payload = {
			v: 1,
			n: r.name || "",
			t: r.title || "",
			at: r.doneAt || new Date().toISOString(),
			m: valOrDefault(r.minutes, 0),
			e: valOrDefault(r.exercises, 0),
			s: valOrDefault(r.sets, 0),
			sk: valOrDefault(r.skipped, 0),
			tid: r.tid || "",
			rpe: valOrDefault(r.rpe, null),
			pl: r.plan || null,
		};
		// Optional per-exercise detail, added later. Old readers ignore «x», and a
		// code without it decodes to an empty log, so old and new codes both import.
		var x = compactExerciseLog(r.log);
		if (x.length) payload.x = x;
		return "TH1." + utf8ToB64url(JSON.stringify(payload));
	}

	function firstNonEmpty(a, b, fallback) {
		if (a) return a;
		if (b) return b;
		return fallback;
	}

	function normalizeResult(obj) {
		if (!obj || typeof obj !== "object") return null;
		return {
			v: 1,
			name: firstNonEmpty(obj.n, obj.name, ""),
			title: firstNonEmpty(obj.t, obj.title, "אימון"),
			doneAt: firstNonEmpty(obj.at, obj.doneAt, new Date().toISOString()),
			minutes: pickNumericField(obj.m, obj.minutes),
			exercises: pickNumericField(obj.e, obj.exercises),
			sets: pickNumericField(obj.s, obj.sets),
			skipped: pickNumericField(obj.sk, obj.skipped),
			tid: obj.tid || "",
			rpe: obj.rpe != null ? Number(obj.rpe) : null,
			plan: firstNonEmpty(obj.pl, obj.plan, null),
			log: expandExerciseLog(obj.x || obj.log),
		};
	}

	// log: [{id, sets:[{reps, weightKg}], rpe}] <-> x: [[id, [[reps, kg], ...], rpe]]
	function cleanNum(v, max) {
		var n = Number(v);
		if (!isFinite(n) || n <= 0 || n > max) return 0;
		return Math.round(n * 10) / 10;
	}

	function compactLogSet(st) {
		var r = cleanNum(st && st.reps, 1000);
		return r ? [r, cleanNum(st.weightKg, 1000)] : null;
	}

	function compactLogEntry(ex) {
		if (!ex || !ex.id) return null;
		var rawSets = Array.isArray(ex.sets) ? ex.sets : [];
		var sets = rawSets.map(compactLogSet).filter(Boolean);
		var rpe = cleanNum(ex.rpe, 10);
		if (!sets.length && !rpe) return null;
		return [String(ex.id).slice(0, 80), sets, rpe];
	}

	function compactExerciseLog(log) {
		if (!Array.isArray(log)) return [];
		return log.map(compactLogEntry).filter(Boolean);
	}

	function expandLogSet(st) {
		return {
			reps: cleanNum(st && st[0], 1000),
			weightKg: cleanNum(st && st[1], 1000),
		};
	}

	function expandLogTuple(row) {
		var rawSets = Array.isArray(row[1]) ? row[1] : [];
		return {
			id: String(row[0] || ""),
			sets: rawSets.map(expandLogSet).filter((st) => st.reps),
			rpe: cleanNum(row[2], 10) || null,
		};
	}

	function expandLogRow(row) {
		if (Array.isArray(row)) return expandLogTuple(row);
		if (row && row.id) {
			return expandExerciseLog(compactExerciseLog([row]))[0] || null;
		}
		return null;
	}

	function expandExerciseLog(x) {
		if (!Array.isArray(x)) return [];
		return x.map(expandLogRow).filter((e) => e && e.id);
	}

	function decodeRawJsonResult(text) {
		try {
			var obj = JSON.parse(String(text || "").trim());
			var looksValid = Boolean(obj && (obj.v === 1 || obj.at || obj.t));
			return looksValid ? normalizeResult(obj) : null;
		} catch (e) {
			return null;
		}
	}

	function decodeResult(text) {
		var m = String(text || "").match(/TH1\.[A-Za-z0-9_-]+/);
		if (!m) return decodeRawJsonResult(text);
		try {
			return normalizeResult(JSON.parse(b64urlToUtf8(m[0].slice(4))));
		} catch (e) {
			return null;
		}
	}

	function normalizeWaPhone(phone) {
		var digits = String(phone || "").replace(/\D/g, "");
		// «00972…» is the dialled international prefix, and «+972-050-…» keeps the
		// trunk 0 after the country code; wa.me wants neither.
		var intl = digits.replace(/^00/, "");
		if (intl.charAt(0) === "0") intl = "972" + intl.slice(1);
		if (intl.indexOf("9720") === 0) intl = "972" + intl.slice(4);
		else if (intl.length === 9 && intl.charAt(0) === "5") intl = "972" + intl;
		return /^\d{8,15}$/.test(intl) ? intl : "";
	}

	function waShareUrl(phone, message) {
		var intl = normalizeWaPhone(phone);
		var base = intl ? "https://wa.me/" + intl : "https://wa.me/";
		return base + "?text=" + encodeURIComponent(message);
	}

	function clamp(v, lo, hi) {
		return Math.min(Math.max(v, lo), hi);
	}

	function generateId() {
		return (
			"prog_" +
			Math.random().toString(36).substr(2, 9) +
			Date.now().toString(36)
		);
	}

	function normalizeGoal(raw) {
		if (raw === "strength") return "strength";
		if (raw === "endurance") return "endurance";
		if (raw === "hypertrophy" || raw === "muscle_gain") return "hypertrophy";
		return "hypertrophy";
	}

	function prescriptionFor(goal, isSenior) {
		var base = GOAL_RX[goal] || GOAL_RX.hypertrophy;
		if (isSenior)
			return {
				sets: Math.min(base.sets, 3),
				reps: base.reps,
				rest: Math.max(base.rest, 90),
				hold: base.hold,
			};
		return {
			sets: base.sets,
			reps: base.reps,
			rest: base.rest,
			hold: base.hold,
		};
	}

	function userCanDo(ex, userEquipment) {
		var have = {};
		(userEquipment || []).forEach((e) => {
			if (e && e !== "none") have[e] = true;
		});
		var options = ex.equipment && ex.equipment.length ? ex.equipment : ["none"];
		return options.some((eq) => eq === "none" || have[eq]);
	}

	function splitNameForDay(dayIndex, daysPerWeek) {
		if (daysPerWeek <= 1) return "full";
		if (daysPerWeek === 2) return ["upper", "lower"][dayIndex % 2];
		if (daysPerWeek === 3) return ["push", "pull", "legs"][dayIndex % 3];
		if (daysPerWeek === 4)
			return ["upper", "lower", "upper", "lower"][dayIndex % 4];
		return ["push", "pull", "legs", "upper", "lower"][dayIndex % 5];
	}

	function musclesForDay(dayIndex, daysPerWeek, targetMuscles, injuredParts) {
		var injured = {};
		(injuredParts || []).forEach((p) => {
			injured[p] = true;
		});
		var requested = (targetMuscles || []).filter((m) => BODY_PARTS.indexOf(m) !== -1 && !injured[m]);
		if (requested.length) return requested;
		var split = splitNameForDay(dayIndex, daysPerWeek);
		var fromSplit = (SPLIT_MUSCLES[split] || SPLIT_MUSCLES.full).filter(
			(m) => !injured[m],
		);
		return fromSplit.length ? fromSplit : ["core"];
	}

	function preferMatching(list, predicate) {
		var matched = list.filter(predicate);
		return matched.length ? matched : list;
	}

	function hasReservedOtherTag(ex, audience) {
		var reserved = ["kids", "sport", "partner"];
		var tags = ex.tags || [];
		return reserved.some((tag) => tag !== audience && tags.indexOf(tag) !== -1);
	}

	function filterByRequestedEquipment(list, equipment) {
		var requested = (equipment || []).filter((eq) => eq && eq !== "none");
		if (!requested.length) return list;
		return preferMatching(list, (ex) => (ex.equipment || []).some((eq) => requested.indexOf(eq) !== -1));
	}

	function applyClipPreference(list) {
		// A clip outranks the program's own exercise only when one of them has a clip.
		// When none of the slot's built-in exercises has a clip, they come first and
		// the catalog drills fill in.
		var builtins = list.filter((ex) => ex.builtin);
		var builtinHasClip = builtins.some((ex) => ex.hasClip);
		if (builtins.length && !builtinHasClip) return builtins;
		return preferMatching(list, (ex) => ex.hasClip);
	}

	function rankCandidates(candidates, opts) {
		opts = opts || {};
		var audience =
			opts.audience === "kids" || opts.audience === "sport"
				? opts.audience
				: "";
		var list = candidates.filter((ex) => !hasReservedOtherTag(ex, audience));
		// Audience first: a kids plan with dumbbells or bands must keep its kids drills, and only
		// then prefer the ones that use the chosen equipment.
		if (audience) {
			list = preferMatching(list, (ex) => (ex.tags || []).indexOf(audience) !== -1);
		}
		list = filterByRequestedEquipment(list, opts.equipment);
		if (opts.preferClips) list = applyClipPreference(list);
		return list;
	}

	// Muscles that share a split with the requested ones: a «גב» day that runs out of
	// back drills goes on with biceps (pull), a «חזה» day with shoulders and triceps (push),
	// a «ליבה» day with legs (lower). Not upper/full, which would mean "anything".
	var FILL_SPLITS = ["push", "pull", "lower"];
	function relatedMuscles(muscles) {
		var related = [];
		FILL_SPLITS.forEach((split) => {
			var group = SPLIT_MUSCLES[split];
			if (
				!group.some((m) => muscles.indexOf(m) !== -1)
			)
				return;
			group.forEach((m) => {
				if (muscles.indexOf(m) === -1 && related.indexOf(m) === -1)
					related.push(m);
			});
		});
		return related;
	}

	// A built-in id plays the catalog row its Hebrew name resolves to
	// («romanian_deadlift_db» → yt_rdl_db), and a YouTube row has no file: keyed
	// on the file alone, one day held duplicate drills or repeated the warm-up in Main.
	function clipKeyOf(id) {
		var clip = catalog[id];
		if (!isPlayable(clip)) {
			clip = findExercise({ id: id, name: HE_NAMES[id] });
		}
		if (!isPlayable(clip)) return "";
		if (clip.file) return clip.file;
		if (clip.youtubeId) return "yt:" + clip.youtubeId;
		var drive = clip.drivePlayId || clip.driveId;
		return drive ? "drive:" + drive : "id:" + clip.id;
	}

	function buildProgramExerciseRow(pickId, rx, notes) {
		var hold = isHoldExercise(pickId);
		return {
			name: pickId,
			sets: rx.sets,
			reps: hold ? null : rx.reps,
			duration_seconds: hold ? rx.hold : null,
			restSeconds: rx.rest,
			rest_seconds: rx.rest,
			notes: notes,
		};
	}

	function selectSlotCandidates(ctx, muscle) {
		var available = ctx.pool.filter((ex) => {
			if (ctx.used[ex.id] || ctx.usedClips[clipKeyOf(ex.id)]) return false;
			return !muscle || ex.muscles.indexOf(muscle) !== -1;
		});
		var ranked = rankCandidates(available, ctx.opts);
		// A clip built for the slot's muscle (listed first) goes before a full-body
		// clip that merely includes it; full-body clips still fill in when those run out.
		if (!muscle) return ranked;
		return preferMatching(ranked, (ex) => ex.muscles[0] === muscle);
	}

	function fillExercisesFromTier(ctx, tier, exercises) {
		if (tier && !tier.length) return;
		var limit = tier ? tier.length : 1;
		var slot = 0;
		var misses = 0;
		while (exercises.length < ctx.count && misses < limit) {
			var muscle = tier ? tier[slot % tier.length] : null;
			var candidates = selectSlotCandidates(ctx, muscle);
			if (candidates.length) {
				var pick = candidates[(ctx.dayIndex + slot) % candidates.length];
				ctx.markUsed(pick.id);
				exercises.push(buildProgramExerciseRow(pick.id, ctx.rx, ctx.notes));
				misses = 0;
			} else {
				misses++;
			}
			slot++;
		}
	}

	function pickExercises(spec) {
		var opts = spec.opts || {};
		var used = {};
		var usedClips = {};
		function markUsed(id) {
			used[id] = true;
			var file = clipKeyOf(id);
			if (file) usedClips[file] = true;
		}
		// The day's warm-up / cool-down drill is not also a Main exercise.
		(opts.exclude || []).forEach((id) => {
			if (id) markUsed(id);
		});
		var ctx = {
			dayIndex: spec.dayIndex,
			pool: spec.pool,
			count: spec.count,
			rx: spec.rx,
			notes: spec.notes,
			opts: opts,
			used: used,
			usedClips: usedClips,
			markUsed: markUsed,
		};
		var exercises = [];
		var tiers = [spec.muscles, relatedMuscles(spec.muscles)];
		for (var t = 0; t < tiers.length && exercises.length < spec.count; t++) {
			fillExercisesFromTier(ctx, tiers[t], exercises);
		}
		return exercises;
	}

	function normalizeFitnessLevel(raw) {
		var valid = ["beginner", "intermediate", "advanced"];
		return valid.indexOf(raw) !== -1 ? raw : "beginner";
	}

	function normalizeAudience(raw) {
		return raw === "kids" || raw === "sport" ? raw : "";
	}

	function exerciseCountForLevel(isSenior, fitnessLevel) {
		if (isSenior || fitnessLevel === "beginner") return 4;
		return fitnessLevel === "advanced" ? 6 : 5;
	}

	function buildProgramNotes(isSenior, isNew) {
		var parts = [];
		if (isSenior) parts.push("עצימות נמוכה");
		if (isNew) parts.push("דגש על טכניקה");
		return parts.join(" · ");
	}

	function buildProgramMeta(equipment, goalKey, audience) {
		var eqLabels =
			equipment[0] === "none" ? ["משקל גוף"] : equipment.map(eqLabel);
		return {
			equipment: eqLabels,
			intensity: goalKey === "strength" ? "high" : "medium",
			tags: audience ? [goalKey, audience] : [goalKey],
		};
	}

	function enrichBuiltinPoolEntry(ex, seenIds) {
		var copy = {
			id: ex.id,
			muscles: ex.muscles,
			equipment: ex.equipment,
			builtin: true,
		};
		seenIds[ex.id] = true;
		var direct = catalog[ex.id];
		var directPlayable = Boolean(direct && isPlayable(direct));
		var clip = directPlayable
			? direct
			: findExercise({ id: ex.id, name: HE_NAMES[ex.id] });
		if (clip && isPlayable(clip)) {
			copy.hasClip = true;
			copy.tags = catalogTags(clip);
			if (directPlayable && Array.isArray(direct.equipment) && direct.equipment.length) {
				copy.equipment = direct.equipment;
			}
		}
		return copy;
	}

	function buildFilteredProgramPool(fromCatalog, equipment, injuredParts) {
		var seenIds = {};
		var pool = PROGRAM_POOL.map((ex) => enrichBuiltinPoolEntry(ex, seenIds));
		fromCatalog.forEach((ex) => {
			if (!seenIds[ex.id]) {
				pool.push(ex);
				seenIds[ex.id] = true;
			}
		});
		return pool.filter((ex) => {
			if (!userCanDo(ex, equipment)) return false;
			return !ex.muscles.some((m) => injuredParts.indexOf(m) !== -1);
		});
	}

	function buildProgramConfig(clientProfile, programDuration, workoutDaysPerWeek) {
		var p = clientProfile || {};
		var safeAge = clamp(valOrDefault(p.age, 18), 10, 120);
		var age = clamp(safeAge, 18, 100);
		var fitnessLevel = normalizeFitnessLevel(p.fitnessLevel);
		var goals =
			Array.isArray(p.goals) && p.goals.length ? p.goals : ["general_fitness"];
		var equipment = Array.isArray(p.availableEquipment)
			? p.availableEquipment
			: [];
		var injuries = Array.isArray(p.injuries) ? p.injuries : [];
		var targetMuscles = Array.isArray(p.targetMuscles) ? p.targetMuscles : [];
		var isSenior = age > 60;
		var isNew = Math.max(0, valOrDefault(p.previousWorkouts, 0)) < 5;
		var goalKey = normalizeGoal(goals[0]);
		var audience = normalizeAudience(p.audience);
		var fromCatalog = catalogAsPool();
		var injuredParts = injuries.filter((part) => BODY_PARTS.indexOf(part) !== -1);
		return {
			allInjured: injuries.indexOf("all") !== -1,
			duration: clamp(valOrDefault(programDuration, 1), 1, 52),
			daysPerWeek: clamp(valOrDefault(workoutDaysPerWeek, 1), 1, 7),
			targetMuscles: targetMuscles,
			injuredParts: injuredParts,
			rx: prescriptionFor(goalKey, isSenior),
			notes: buildProgramNotes(isSenior, isNew),
			numExercises: exerciseCountForLevel(isSenior, fitnessLevel),
			meta: buildProgramMeta(equipment, goalKey, audience),
			pool: buildFilteredProgramPool(fromCatalog, equipment, injuredParts),
			pickOpts: {
				preferClips: p.preferCatalog !== false && fromCatalog.length > 0,
				audience: audience,
				equipment: equipment,
			},
		};
	}

	function buildProgramDay(d, cfg) {
		var split = splitNameForDay(d, cfg.daysPerWeek);
		var muscles = musclesForDay(
			d,
			cfg.daysPerWeek,
			cfg.targetMuscles,
			cfg.injuredParts,
		);
		var warmUp = WARM_UPS[d % WARM_UPS.length];
		var coolDown = COOL_DOWNS[d % COOL_DOWNS.length];
		var dayOpts = Object.assign({ exclude: [warmUp, coolDown] }, cfg.pickOpts);
		var exercises = pickExercises({
			dayIndex: d,
			muscles: muscles,
			pool: cfg.pool,
			count: cfg.numExercises,
			rx: cfg.rx,
			notes: cfg.notes,
			opts: dayOpts,
		});
		var day = {
			day: d + 1,
			split: cfg.targetMuscles.length ? "focus" : split,
			warmUp: warmUp,
			exercises: exercises,
			coolDown: coolDown,
		};
		day.phases = toPhasesWorkout(day, cfg.meta).phases;
		day.title = "אימון " + (d + 1);
		return day;
	}

	function generateWorkoutProgram(
		clientProfile,
		programDuration,
		workoutDaysPerWeek,
	) {
		var cfg = buildProgramConfig(
			clientProfile,
			programDuration,
			workoutDaysPerWeek,
		);
		if (cfg.allInjured) {
			return { programId: generateId(), durationWeeks: 0, dailyWorkouts: [] };
		}
		var totalDays = cfg.duration * cfg.daysPerWeek;
		var dailyWorkouts = [];
		for (var d = 0; d < totalDays; d++) {
			dailyWorkouts.push(buildProgramDay(d, cfg));
		}
		return {
			programId: generateId(),
			durationWeeks: cfg.duration,
			dailyWorkouts: dailyWorkouts,
		};
	}

	function muscleLabel(id) {
		return MUSCLE_LABELS[id] || id;
	}

	function eqLabel(id) {
		return EQ_LABELS[id] || id;
	}

	function tagLabel(id) {
		return TAG_LABELS[id] || id;
	}

	function foldHe(s) {
		return String(s || "")
			.replace(/["״''׳]/g, "")
			.replace(/[־–—]/g, " ")
			.replace(/\s+/g, " ")
			.trim()
			.toLowerCase();
	}

	var SPORT_EQUIPMENT = ["football", "basketball", "tennis-ball"];

	function hasSportEquipment(eq) {
		return SPORT_EQUIPMENT.some((item) => eq.indexOf(item) !== -1);
	}

	function catalogTags(entry) {
		var row = entry || {};
		var blob = foldHe((row.he || "") + " " + (row.id || ""));
		var tags = [];
		if (/ילד/.test(blob)) tags.push("kids");
		if (/זוג/.test(blob)) tags.push("partner");
		var eq = row.equipment || [];
		if (hasSportEquipment(eq)) tags.push("sport");
		if (eq.indexOf("band") !== -1) tags.push("band");
		if (eq.indexOf("cones") !== -1) tags.push("cones");
		return tags;
	}

	// The designated warm-up clip («חימום») belongs to the Warm-up phase only.
	// Without this the weekly builder prescribed it in Main as 3 sets x 8-12 reps
	// of "warm-up" (its catalog muscle is core), next to the real warm-up drill.
	// Same rule as findWarmup in session-builder.js.
	function isWarmupClip(e) {
		return !!e && (e.id === "warmup" || foldHe(e.he) === "חימום");
	}

	// The other warm-up drills («חימום שכיבות שמיכה קונוסים על הגב», «כדורגל
	// חימום») stay out of Main too: with «קונוסים» the weekly builder opened
	// day 1 with the cone warm-up as 4 x 4-6 strength work. Same rule as the
	// Main pool in session-builder.js.
	function isWarmupDrill(e) {
		return isWarmupClip(e) || (!!e && /חימום/.test(foldHe(e.he)));
	}

	function catalogAsPool() {
		return catalogList()
			.filter((e) => (
					isPlayable(e) && e.muscles && e.muscles.length && !isWarmupDrill(e)
				))
			.map((e) => ({
					id: e.id,
					muscles: e.muscles,
					equipment: e.equipment && e.equipment.length ? e.equipment : ["none"],
					hasClip: true,
					tags: catalogTags(e),
				}));
	}

	function catalogStats() {
		var list = catalogList();
		var byMuscle = {};
		var byEquipment = {};
		var byTag = {};
		var i;
		for (i = 0; i < BODY_PARTS.length; i++) byMuscle[BODY_PARTS[i]] = 0;
		list.forEach((e) => {
			(e.muscles || []).forEach((m) => {
				byMuscle[m] = (byMuscle[m] || 0) + 1;
			});
			(e.equipment || []).forEach((eq) => {
				byEquipment[eq] = (byEquipment[eq] || 0) + 1;
			});
			catalogTags(e).forEach((t) => {
				byTag[t] = (byTag[t] || 0) + 1;
			});
		});
		return {
			total: list.length,
			withFile: list.filter((e) => !!e.file).length,
			playable: list.filter(isPlayable).length,
			byMuscle: byMuscle,
			byEquipment: byEquipment,
			byTag: byTag,
		};
	}

	var SEARCH_NIQQUD = /[\u0591-\u05C7]/g;
	var SEARCH_PUNCT = /["״'`׳.,!?;:()[\]{}<>/\\|@#$%^&*+=~_\-־–—]/g;
	var aliasesById = null;

	function searchFold(s) {
		return String(s || "")
			.replace(SEARCH_NIQQUD, "")
			.toLowerCase()
			.replace(SEARCH_PUNCT, " ")
			.replace(/\s+/g, " ")
			.trim();
	}

	function searchAliases() {
		if (aliasesById) return aliasesById;
		aliasesById = {};
		function add(id, text) {
			if (!id || !text) return;
			if (!aliasesById[id]) aliasesById[id] = [];
			aliasesById[id].push(text);
		}
		Object.keys(NAME_ALIASES).forEach((key) => {
			add(NAME_ALIASES[key], key);
		});
		Object.keys(HE_NAMES).forEach((id) => {
			add(id, HE_NAMES[id]);
		});
		return aliasesById;
	}

	function fileSearchText(file) {
		if (!file) return "";
		var name = String(file).split("?")[0].split("/").pop();
		try {
			name = decodeURIComponent(name);
		} catch (err) {
			/* keep the raw name */
		}
		return name.replace(/\.(mp4|webm|mov)$/i, "");
	}

	function equipmentSearchText(e) {
		return (e.equipment || [])
			.map((eq) => EQ_LABELS[eq] || "")
			.join(" ");
	}

	function aliasSearchText(e) {
		var known = searchAliases()[e.id] || [];
		return known.concat(e.aliases || []).join(" ");
	}

	function searchBlob(e) {
		var primary = muscleLabel((e.muscles || [])[0] || "");
		return searchFold(
			[
				e.he,
				e.id,
				aliasSearchText(e),
				primary,
				equipmentSearchText(e),
				fileSearchText(e.file),
				e.folder || "",
				e.youtubeId || "",
			].join(" "),
		);
	}

	function searchHit(blob, q) {
		if (!q) return true;
		if (blob.indexOf(q) !== -1) return true;
		var tightQ = q.replace(/\s+/g, "");
		if (!tightQ) return true;
		return blob.replace(/\s+/g, "").indexOf(tightQ) !== -1;
	}

	function matchesCatalogFilters(e, opts, q) {
		var muscles = e.muscles || [];
		var equipment = e.equipment || [];
		if (opts.muscle && muscles.indexOf(opts.muscle) === -1) return false;
		if (opts.equipment && equipment.indexOf(opts.equipment) === -1) return false;
		if (opts.level && e.level !== opts.level) return false;
		if (opts.tag && catalogTags(e).indexOf(opts.tag) === -1) return false;
		return !q || searchHit(searchBlob(e), q);
	}

	function filterCatalog(opts) {
		opts = opts || {};
		var q = searchFold(opts.q || "");
		return catalogList().filter((e) => matchesCatalogFilters(e, opts, q));
	}

	function normalizeName(name) {
		var Infer = root.THInfer;
		if (Infer && typeof Infer.normalizeSynonym === "function")
			return Infer.normalizeSynonym(name);
		return foldHe(name);
	}

	function sourcePref(e) {
		if (!e) return 0;
		if (e.available === false) return -1;
		if (e.source === "onedrive" && e.file) return 5;
		if (e.driveId || e.source === "drive") return 4;
		if (e.youtubeId || e.source === "youtube") return 3;
		return e.file ? 2 : 1;
	}

	function isExactCatalogMatch(e, key, n, folded) {
		if (normalizeName(e.he) === n) return true;
		if (foldHe(key) === folded || foldHe(e.id) === folded) return true;
		if (foldHe(e.he) === folded || aliasHit(e, n, folded)) return true;
		return Boolean(HE_NAMES[key] && normalizeName(HE_NAMES[key]) === n);
	}

	function findExactCatalogHits(keys, n, folded) {
		var hits = [];
		var aliasId = NAME_ALIASES[n] || NAME_ALIASES[folded];
		if (aliasId && catalog[aliasId]) hits.push(catalog[aliasId]);
		for (var i = 0; i < keys.length; i++) {
			var e = catalog[keys[i]];
			if (e && isExactCatalogMatch(e, keys[i], n, folded)) hits.push(e);
		}
		return hits;
	}

	function isBetterFuzzyCandidate(cand, best) {
		if (!best) return true;
		if (cand.dist !== best.dist) return cand.dist < best.dist;
		var prefDiff = sourcePref(cand.entry) - sourcePref(best.entry);
		if (prefDiff !== 0) return prefDiff > 0;
		return cand.queryInName && cand.len < best.len;
	}

	function findFuzzyCatalogHit(keys, n) {
		var best = null;
		for (var i = 0; i < keys.length; i++) {
			var e = catalog[keys[i]];
			if (!e) continue;
			var he = normalizeName(e.he);
			if (he.length < 3) continue;
			var nameInQuery = n.indexOf(he) !== -1;
			var queryInName = he.indexOf(n) !== -1;
			if (!nameInQuery && !queryInName) continue;
			// Short free-text like "שכיבות" prefers the closest catalog title.
			var cand = {
				entry: e,
				len: he.length,
				dist: Math.abs(he.length - n.length),
				queryInName: queryInName,
			};
			if (isBetterFuzzyCandidate(cand, best)) best = cand;
		}
		return best ? best.entry : null;
	}

	function matchCatalog(name) {
		if (!name) return null;
		var n = normalizeName(name);
		if (!n) return null;
		var folded = foldHe(name);
		var keys = Object.keys(catalog);
		var hits = findExactCatalogHits(keys, n, folded);
		if (hits.length) {
			hits.sort((a, b) => sourcePref(b) - sourcePref(a));
			return hits[0];
		}
		return findFuzzyCatalogHit(keys, n);
	}

	function attachCatalogIds(workout) {
		if (!workout || !Array.isArray(workout.phases)) return workout;
		workout.phases.forEach((ph) => {
			(ph.exercises || []).forEach((ex) => {
				if (!ex) return;
				if (ex.id && catalog[ex.id]) return;
				var hit = matchCatalog(ex.name);
				if (hit) ex.id = hit.id;
			});
		});
		return workout;
	}

	function hasClip(step) {
		var e = findExercise(step);
		return isPlayable(e);
	}

	// Only an explicit covers[] link may substitute a clip. A shared Hebrew
	// title is not enough: a different variation must keep its own placeholder.
	function bestMedia(entry) {
		return entry || null;
	}

	function formatClock(sec) {
		var n = Math.max(0, Math.floor(Number(sec) || 0));
		var m = Math.floor(n / 60);
		var s = n % 60;
		return m + ":" + (s < 10 ? "0" : "") + s;
	}

	function mediaFallbackText(entry) {
		if (!entry) return "תרגיל מהמאגר";
		var bits = [entry.he || "תרגיל"];
		if (entry.folder) bits.push(entry.folder);
		var muscles = (entry.muscles || []).map(muscleLabel).filter(Boolean);
		if (muscles.length) bits.push(muscles.join(", "));
		return bits.join(" · ");
	}

	// Lazy video loading (CT-015). A <video preload="metadata" src> fetches a few
	// hundred KB per clip straight away, so the 70-clip library pulled ~8 MB on a
	// phone before anything was scrolled to. In a browser with IntersectionObserver
	// the clip URL is parked in data-th-src and moved to src once its card comes
	// near the viewport; drive/youtube iframes already use loading="lazy".
	// Without the observers (or outside a browser) src is written directly, as before.
	var LAZY_SRC = "data-th-src";
	var lazyMedia = null;

	function canLazyLoadMedia() {
		return (
			typeof document !== "undefined" &&
			!!document.documentElement &&
			typeof root.IntersectionObserver === "function" &&
			typeof root.MutationObserver === "function"
		);
	}

	function loadLazyVideos(host) {
		if (!host) return;
		var list = [];
		if (host.matches && host.matches("video[" + LAZY_SRC + "]")) {
			list.push(host);
		}
		if (host.querySelectorAll) {
			var found = host.querySelectorAll("video[" + LAZY_SRC + "]");
			var j;
			for (j = 0; j < found.length; j++) list.push(found[j]);
		}
		var i, src;
		for (i = 0; i < list.length; i++) {
			src = list[i].getAttribute(LAZY_SRC);
			list[i].removeAttribute(LAZY_SRC);
			if (src) list[i].setAttribute("src", src);
		}
	}

	function setupLazyMedia() {
		if (lazyMedia || !canLazyLoadMedia()) return lazyMedia;
		var io = new root.IntersectionObserver(
			(entries) => {
				entries.forEach((e) => {
					if (!e.isIntersecting) return;
					io.unobserve(e.target);
					loadLazyVideos(e.target);
				});
			},
			{ rootMargin: "400px 0px" },
		);
		var queued = false;
		function scan() {
			queued = false;
			var list = document.querySelectorAll("video[" + LAZY_SRC + "]");
			var i, v;
			for (i = 0; i < list.length; i++) {
				v = list[i];
				if (v.__thLazyWatched) continue;
				v.__thLazyWatched = true;
				// The video stays hidden until it has data, so watch its wrapper.
				io.observe(v.parentNode || v);
			}
		}
		var mo = new root.MutationObserver(() => {
			if (queued) return;
			queued = true;
			Promise.resolve().then(scan);
		});
		mo.observe(document.documentElement, { childList: true, subtree: true });
		lazyMedia = { scan: scan };
		return lazyMedia;
	}

	function videoSrcAttr(url) {
		return (setupLazyMedia() ? LAZY_SRC : "src") + '="' + esc(url) + '"';
	}

	// Published video is a native MP4 from TrainerHub-media (GitHub Pages, then
	// the pinned jsDelivr tag). Meta AI originals use metaai-* ids. OneDrive
	// clips we own play from the same hosts. Instagram, YouTube, and other
	// people's files stay in the catalog as reference and are not requested.
	var MEDIA_MANIFEST = "videos/media-manifest.json";
	var MEDIA_HOST_RX =
		/^https:\/\/(?:swissystem7\.github\.io\/TrainerHub-media\/|cdn\.jsdelivr\.net\/gh\/Swissystem7\/TrainerHub-media@[A-Za-z0-9._-]+\/)$/;
	var MEDIA_ID_RX = /^(?:[A-Za-z0-9_-]{20,}|metaai-[a-z0-9]+(?:-[a-z0-9]+)*)$/;
	var MEDIA_PATH_RX =
		/^[a-z0-9_-]+\/(?:[A-Za-z0-9_-]{20,}|metaai-[a-z0-9]+(?:-[a-z0-9]+)*)\.mp4$/;
	var DRIVE_ID_RX = /^[A-Za-z0-9_-]{20,}$/;
	var mediaHosts = [];
	var mediaFiles = Object.create(null);
	var mediaManifestPromise = null;

	function isValidMediaFile(id, path) {
		if (!MEDIA_ID_RX.test(id)) return false;
		return (
			typeof path === "string" &&
			MEDIA_PATH_RX.test(path) &&
			path.slice(-(id.length + 4)) === id + ".mp4"
		);
	}

	function collectValidHosts(hosts) {
		if (!Array.isArray(hosts)) return [];
		return hosts.filter((h) => typeof h === "string" && MEDIA_HOST_RX.test(h));
	}

	function setMediaManifest(m) {
		mediaHosts = [];
		mediaFiles = Object.create(null);
		if (!m || typeof m !== "object") return 0;
		mediaHosts = collectValidHosts(m.hosts);
		var files = m.files && typeof m.files === "object" ? m.files : {};
		var n = 0;
		Object.keys(files).forEach((id) => {
			if (isValidMediaFile(id, files[id])) {
				mediaFiles[id] = files[id];
				n++;
			}
		});
		return n;
	}

	function loadMediaManifest() {
		if (!mediaManifestPromise)
			mediaManifestPromise = loadJson(MEDIA_MANIFEST).then(setMediaManifest);
		return mediaManifestPromise;
	}

	// Ordered MP4 URLs for a Drive id (empty when there is no hosted copy).
	function mp4Sources(driveId) {
		var path = Object.hasOwn(mediaFiles, driveId)
			? mediaFiles[driveId]
			: "";
		if (!path) return [];
		return mediaHosts.map((h) => h + path);
	}

	function driveIframe(doc, opts) {
		var frame = doc.createElement("iframe");
		frame.setAttribute("class", opts.cls);
		frame.setAttribute("title", opts.title || "");
		frame.setAttribute("allow", opts.allow || DRIVE_ALLOW);
		frame.setAttribute("allowfullscreen", "");
		frame.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
		frame.setAttribute("src", withAutoplay(drivePreviewUrl(opts.driveId)));
		return frame;
	}

	function safePlayVideo(v) {
		if (typeof v.play !== "function") return;
		var pr = v.play();
		if (pr && typeof pr.catch === "function") pr.catch(() => {});
	}

	function tryNextMp4Host(v, list) {
		var next = (v.__thHost == null ? 0 : v.__thHost) + 1;
		if (next >= list.length) return null;
		v.__thHost = next;
		v.setAttribute("src", list[next]);
		if (typeof v.load === "function") v.load();
		if (v.__thPlay) safePlayVideo(v);
		return v;
	}

	function replaceVideoWithDriveFrame(v, id) {
		var doc =
			v.ownerDocument || (typeof document !== "undefined" ? document : null);
		if (!doc || !v.parentNode) return null;
		var cls = String(v.getAttribute("class") || "")
			.replace(/\s*\bth-mp4\b/g, "")
			.trim();
		var frame = driveIframe(doc, {
			driveId: id,
			cls: cls,
			title: v.getAttribute("aria-label") || "",
		});
		v.parentNode.replaceChild(frame, v);
		return frame;
	}

	// The <video> failed on its current host: try the next MP4 host. There is
	// no Drive or YouTube fallback — those are third-party players.
	function mediaFallback(v) {
		if (!v || !v.getAttribute) return null;
		var id = String(v.getAttribute("data-th-mp4") || "");
		if (!MEDIA_ID_RX.test(id)) return null;
		return tryNextMp4Host(v, mp4Sources(id));
	}

	function mp4Video(doc, driveId, cls, title) {
		var list = mp4Sources(driveId);
		var v = doc.createElement("video");
		v.setAttribute("class", (cls ? cls + " " : "") + "th-mp4");
		v.setAttribute("aria-label", title || "");
		v.setAttribute("data-th-mp4", driveId);
		v.setAttribute("controls", "");
		v.setAttribute("playsinline", "");
		v.setAttribute("webkit-playsinline", "");
		v.setAttribute("preload", "auto");
		v.__thHost = 0;
		v.__thPlay = true;
		if (typeof v.addEventListener === "function")
			v.addEventListener("error", () => {
				mediaFallback(v);
			});
		v.setAttribute("src", list[0]);
		return v;
	}

	var FRAME_ATTR = "data-th-frame";
	var DRIVE_ALLOW = "autoplay";
	var YOUTUBE_ALLOW =
		"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";

	function driveThumbUrl(id) {
		if (!id) return "";
		return (
			"https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w480"
		);
	}

	// A row's own illustration (assets/posters/<code>.jpg) is preferred over
	// the Drive thumbnail; only a relative path inside the site is accepted.
	function localPosterUrl(entry) {
		var p = entry && typeof entry.poster === "string" ? entry.poster.trim() : "";
		if (!p || p.indexOf("..") !== -1 || /^([a-z]+:|\/)/i.test(p)) return "";
		return assetUrl(p);
	}

	function youtubeThumbUrl(id) {
		if (!/^[A-Za-z0-9_-]{11}$/.test(id || "")) return "";
		return "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
	}

	function withAutoplay(url) {
		if (!url) return "";
		return url + (url.indexOf("?") === -1 ? "?" : "&") + "autoplay=1";
	}

	// The thumbnail is a lazy <img> (not a CSS background) so only cards near the
	// viewport fetch one; a burst of ~150 Drive thumbnails gets refused.
	function frameFacadeMarkup(o) {
		registerFrameSrc(o.src);
		return (
			'<button type="button" class="' +
			o.cls +
			" " +
			o.cls +
			'-facade" ' +
			FRAME_ATTR +
			'="' +
			esc(o.src) +
			'" data-th-frame-allow="' +
			esc(o.allow) +
			'" data-th-frame-title="' +
			esc(o.title) +
			'" aria-label="' +
			esc("הפעלת סרטון: " + o.title) +
			'">' +
			(o.thumb
				? '<img class="th-facade-thumb" src="' +
					esc(o.thumb) +
					'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true">'
				: "") +
			'<span class="ex-media-play" aria-hidden="true"></span></button>'
		);
	}

	function frameTag(o) {
		return (
			'<iframe class="' +
			o.cls +
			'" title="' +
			esc(o.title) +
			'" src="' +
			esc(o.src) +
			'" allow="' +
			esc(o.allow) +
			'" allowfullscreen loading="lazy"' +
			(o.referrer ? ' referrerpolicy="' + o.referrer + '"' : "") +
			"></iframe>"
		);
	}

	// Rebuild a player URL from a facade attribute. Only a Drive preview or a
	// YouTube embed with a well-formed id (and numeric start/end) is accepted, and
	// the URL is rebuilt from those parts, so DOM text never becomes a src as is.
	var DRIVE_PREVIEW_RX = /^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{8,})\/preview$/;
	var YOUTUBE_EMBED_RX =
		/^https:\/\/www\.youtube\.com\/embed\/([A-Za-z0-9_-]{11})(?:\?(start=\d+)?(?:&?(end=\d+))?)?$/;
	function safeFrameSrc(raw) {
		var m = DRIVE_PREVIEW_RX.exec(String(raw || ""));
		// The click on the facade already counts as the user's tap, so the Drive
		// player starts at once (?autoplay=1, honored with allow="autoplay")
		// instead of asking for a second tap on its own play button.
		if (m) return { kind: "drive", src: withAutoplay(drivePreviewUrl(m[1])) };
		m = YOUTUBE_EMBED_RX.exec(String(raw || ""));
		if (!m) return null;
		var start = m[2] ? Number(m[2].slice(6)) : null;
		var end = m[3] ? Number(m[3].slice(4)) : null;
		return { kind: "youtube", src: withAutoplay(youtubeEmbedUrl(m[1], start, end)) };
	}

	// Players this page rendered itself, keyed by the facade's data-th-frame.
	// A click only looks its attribute up here, so the iframe src always comes
	// from our own markup code, never from DOM text.
	var frameSources = Object.create(null);
	function registerFrameSrc(raw) {
		var safe = safeFrameSrc(raw);
		if (safe) frameSources[String(raw)] = safe;
		return !!safe;
	}

	function facadeBaseClasses(btn) {
		return String(btn.getAttribute("class") || "")
			.split(/\s+/)
			.filter((c) => /^[A-Za-z][A-Za-z0-9_-]*$/.test(c) && !/-facade$/.test(c))
			.join(" ");
	}

	function resolveFrameAllow(safe, btn) {
		if (safe.kind === "youtube") return YOUTUBE_ALLOW;
		var raw = btn.getAttribute("data-th-frame-allow") || "";
		return /fullscreen/.test(raw) ? "autoplay; fullscreen" : DRIVE_ALLOW;
	}

	function mountMp4Player(doc, btn, mp4Id) {
		var title = String(btn.getAttribute("data-th-frame-title") || "");
		var video = mp4Video(doc, mp4Id, facadeBaseClasses(btn), title);
		btn.parentNode.replaceChild(video, btn);
		// The tap on the facade is the user gesture, so playback starts on one tap.
		safePlayVideo(video);
		if (typeof video.focus === "function") video.focus();
		return video;
	}

	function mountEmbedFrame(doc, btn, safe) {
		var frame = doc.createElement("iframe");
		frame.setAttribute("class", facadeBaseClasses(btn));
		frame.setAttribute(
			"title",
			String(btn.getAttribute("data-th-frame-title") || ""),
		);
		frame.setAttribute("allow", resolveFrameAllow(safe, btn));
		frame.setAttribute("allowfullscreen", "");
		if (safe.kind === "drive") {
			frame.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
		}
		frame.setAttribute("src", safe.src);
		btn.parentNode.replaceChild(frame, btn);
		if (typeof frame.focus === "function") frame.focus();
		return frame;
	}

	function driveMp4IdFor(safe, key) {
		if (safe.kind !== "drive") return "";
		var m = DRIVE_PREVIEW_RX.exec(String(key));
		var id = m ? m[1] : "";
		return id && hostedPlaybackAllowed(id) && mp4Sources(id).length ? id : "";
	}

	// Swap one facade for its real player. Returns the iframe (or null).
	function activateMediaFrame(btn) {
		if (!btn || !btn.getAttribute) return null;
		var key = btn.getAttribute(FRAME_ATTR);
		var safe = Object.hasOwn(frameSources, key)
			? frameSources[key]
			: null;
		if (!safe) return null;
		var doc =
			btn.ownerDocument || (typeof document !== "undefined" ? document : null);
		if (!doc || !btn.parentNode) return null;
		var mp4Id = driveMp4IdFor(safe, key);
		if (mp4Id) return mountMp4Player(doc, btn, mp4Id);
		return null;
	}

	var facadeClicksBound = false;
	function bindFacadeClicks() {
		if (facadeClicksBound || typeof document === "undefined" || !document.addEventListener)
			return;
		facadeClicksBound = true;
		document.addEventListener("click", (ev) => {
			var t = ev.target;
			var btn = t && t.closest ? t.closest("[" + FRAME_ATTR + "]") : null;
			if (!btn) return;
			ev.preventDefault();
			activateMediaFrame(btn);
		});
	}

	function driveFrameMarkup(entry, driveId, cls, eager) {
		var segNote = "";
		if (entry.startSec != null && entry.endSec != null) {
			segNote =
				'<p class="' +
				cls +
				'-segment" role="note">מקטע ' +
				esc(formatClock(entry.startSec)) +
				"–" +
				esc(formatClock(entry.endSec)) +
				" — נגן הדרייב מציג את כל הקובץ; דלגו לזמן המסומן.</p>";
		}
		var o = {
			cls: cls,
			title: entry.he || "סרטון דרייב",
			src: drivePreviewUrl(driveId),
			allow: DRIVE_ALLOW,
			thumb: localPosterUrl(entry) || driveThumbUrl(driveId),
			referrer: "no-referrer-when-downgrade",
		};
		return (
			'<div class="' +
			cls +
			'-wrap">' +
			'<div class="' +
			cls +
			'-fallback" hidden>' +
			esc(mediaFallbackText(entry)) +
			"</div>" +
			// A hosted copy gets the tap-to-play facade even in workout mode: on
			// phones a bare <video controls> needs a tap to show its controls and
			// another on play, while the facade starts the clip on the first tap.
			(eager && !mp4Sources(driveId).length ? frameTag(o) : frameFacadeMarkup(o)) +
			segNote +
			"</div>"
		);
	}

	function coverScore(originalHe, targetHe) {
		var a = foldHe(originalHe);
		var b = foldHe(targetHe);
		if (!a || !b) return 0;
		if (a === b) return 1000;
		if (a.indexOf(b) !== -1 || b.indexOf(a) !== -1)
			return 500 + Math.min(a.length, b.length);
		var ta = a.split(" ");
		var tb = b.split(" ");
		var n = 0;
		var i;
		for (i = 0; i < ta.length; i++) {
			if (ta[i] && tb.indexOf(ta[i]) !== -1) n++;
		}
		return n * 10;
	}

	function indexOriginalCovers() {
		originalCovers = Object.create(null);
		ownedHostedIds = Object.create(null);
		var claims = Object.create(null);
		var keys = Object.keys(catalog);
		var i, e, c, cid;
		for (i = 0; i < keys.length; i++) {
			e = catalog[keys[i]];
			if (!e) continue;
			if (isOwnedEntry(e) && e.drivePlayId) ownedHostedIds[e.drivePlayId] = true;
			if (e.mediaId && /^metaai-/.test(e.mediaId)) ownedHostedIds[e.mediaId] = true;
			if (!e.covers || !e.covers.length) continue;
			for (c = 0; c < e.covers.length; c++) {
				cid = e.covers[c];
				if (!cid) continue;
				if (!claims[cid]) claims[cid] = [];
				claims[cid].push(e);
			}
		}
		Object.keys(claims).forEach((id) => {
			var list = claims[id].slice().sort((a, b) => {
				var target = catalog[id];
				var sa = coverScore(a.he, target && target.he);
				var sb = coverScore(b.he, target && target.he);
				if (sb !== sa) return sb - sa;
				return String(a.id).localeCompare(String(b.id));
			});
			originalCovers[id] = list[0].mediaId || list[0].id;
		});
	}

	function hostedPlaybackAllowed(id) {
		if (/^metaai-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id || "")) return true;
		return !!ownedHostedIds[id];
	}

	function isOwnedEntry(entry) {
		if (!entry || entry.thirdParty) return false;
		if (entry.original === true || entry.source === "metaai") return true;
		if (entry.source !== "onedrive") return false;
		var file = String(entry.file || "");
		return (
			/github\.com\/Swissystem7\/TrainerHub\/releases\/download\/trainerhub-media-v1\//i.test(
				file,
			) ||
			/^https:\/\/(?:swissystem7\.github\.io\/TrainerHub-media\/|cdn\.jsdelivr\.net\/gh\/Swissystem7\/TrainerHub-media@)/i.test(
				file,
			)
		);
	}

	function blockedMediaUrl(url) {
		return /instagram\.com|youtube\.com|youtu\.be|ytimg\.com|facebook\.com|fb\.watch|tiktok\.com|drive\.google\.com|drive\.usercontent\.google\.com|googlevideo\.com/i.test(
			String(url || ""),
		);
	}

	function releaseFileUrl(url) {
		return /github\.com\/[^/]+\/[^/]+\/releases\/download\//i.test(String(url || ""));
	}

	function directFileOk(entry) {
		if (!entry || !entry.file) return false;
		if (
			entry.youtubeId ||
			entry.source === "youtube" ||
			entry.source === "drive" ||
			entry.source === "drive-reel"
		)
			return false;
		if (blockedMediaUrl(entry.file) || releaseFileUrl(entry.file)) return false;
		if (/^https?:\/\//i.test(entry.file)) return true;
		if (entry.driveId) return false;
		return true;
	}

	function resolvePlayId(entry) {
		if (!entry || entry.available === false) return "";
		var mid = "";
		if (
			entry.original === true ||
			entry.source === "metaai" ||
			/^metaai-/.test(entry.mediaId || "") ||
			/^metaai-/.test(entry.id || "")
		) {
			mid = entry.mediaId || (/^metaai-/.test(entry.id || "") ? entry.id : "");
		}
		if (!mid && entry.id && originalCovers[entry.id]) mid = originalCovers[entry.id];
		if (
			!mid &&
			isOwnedEntry(entry) &&
			entry.drivePlayId &&
			mp4Sources(entry.drivePlayId).length
		)
			mid = entry.drivePlayId;
		if (!mid || !mp4Sources(mid).length) return "";
		if (
			/^metaai-/.test(mid) ||
			hostedPlaybackAllowed(mid) ||
			(isOwnedEntry(entry) && mid === entry.drivePlayId)
		)
			return mid;
		return "";
	}

	// An honest outgoing link for a third-party clip: the clip exists, it just
	// does not play inside the app. The link names its host and opens outside,
	// so the card never pretends to be a player. No reference - no link.
	function sourceWatchLink(entry) {
		if (!entry) return "";
		// Only third-party reference rows carry a bare youtubeId / driveId:
		// owned rows never do (verified against the merged catalog), and a row
		// with a verified hosted copy (drivePlayId) is served by the app itself.
		if (entry.drivePlayId) return "";
		var url = "", host = "";
		if (entry.youtubeId) {
			// A YouTube id is inherently a third-party reference; no owned row carries one.
			url = "https://www.youtube.com/watch?v=" + encodeURIComponent(entry.youtubeId);
			host = "YouTube";
		} else if (
			entry.driveId &&
			(entry.thirdParty ||
				entry.source === "drive" ||
				entry.source === "onedrive" ||
				entry.source === "drive-reel")
		) {
			// A bare driveId on an owned/hosted row is internal plumbing, not a
			// source reference - only catalogued third-party rows link out.
			url = "https://drive.google.com/file/d/" + encodeURIComponent(entry.driveId) + "/view";
			host = "Google Drive";
		}
		if (!url) return "";
		return (
			'<a class="th-source-link" href="' +
			esc(url) +
			'" target="_blank" rel="noopener">לצפייה במקור ב־' +
			host +
			" ↗</a>"
		);
	}

	function comingSoonMarkup(cls, entry) {
		var name = entry && entry.he ? entry.he : "תרגיל";
		var local = localPosterUrl(entry);
		// ill-* files are illustrations we made, and media/anim/*.jpg are the
		// posters of the code-drawn animations (PR #787). Reel frames and
		// remote thumbs are not ours and are never used as the visual.
		var ill =
			local &&
			(/(^|\/)ill-[^/\\]+\.jpg$/i.test(local) ||
				/^(\.\/)?media\/anim\/[a-z0-9-]+\.jpg$/i.test(local))
				? '<img class="th-facade-thumb" src="' +
					esc(local) +
					'" alt="" />'
				: "";
		return (
			'<div class="' +
			cls +
			'-fallback th-video-soon" data-video="coming-soon">' +
			ill +
			'<strong class="th-video-soon-name">' +
			esc(name) +
			"</strong>" +
			(sourceWatchLink(entry)
				? sourceWatchLink(entry)
				: entry && (entry.thirdParty || entry.source === "youtube" || entry.source === "drive" || entry.source === "onedrive" || entry.source === "drive-reel")
					? ""
					: '<span class="th-video-soon-label">אין עדיין הדגמה לתרגיל הזה</span>') +
			"</div>"
		);
	}

	function hostedVideoMarkup(entry, cls, mediaId, eager) {
		var list = mp4Sources(mediaId);
		if (!list.length) return comingSoonMarkup(cls, entry);
		var local = localPosterUrl(entry);
		var poster = local ? ' poster="' + esc(local) + '"' : "";
		var srcAttr = eager
			? 'src="' + esc(list[0]) + '"'
			: videoSrcAttr(list[0]);
		return (
			'<div class="' +
			cls +
			'-wrap">' +
			'<video class="' +
			cls +
			' th-mp4" playsinline controls preload="metadata" ' +
			srcAttr +
			' data-th-mp4="' +
			esc(mediaId) +
			'" data-video="original"' +
			poster +
			' onerror="if(window.TH&&TH.mediaFallback&&TH.mediaFallback(this))return;this.hidden=true;var n=this.nextElementSibling;if(n)n.hidden=false"></video>' +
			'<div class="' +
			cls +
			'-fallback th-video-soon" hidden data-video="coming-soon">הסרטון לא נטען</div></div>'
		);
	}

	function mediaMarkup(entry, opts) {
		opts = opts || {};
		var cls = esc(opts.className || "ex-media");
		var poster, posterAttr;
		if (!entry) return "";
		entry = bestMedia(entry) || entry;
		var fallback =
			'<div class="' +
			cls +
			'-fallback" role="note">' +
			esc(mediaFallbackText(entry)) +
			"</div>";
		if (entry.available === false) {
			var illPoster = localPosterUrl(entry);
			if (
				illPoster &&
				(/(^|\/)ill-[^/\\]+\.jpg$/i.test(illPoster) ||
					/^(\.\/)?media\/anim\/[a-z0-9-]+\.jpg$/i.test(illPoster))
			)
				return comingSoonMarkup(cls, entry);
			return (
				'<div class="' +
				cls +
				'-fallback th-video-soon" data-video="coming-soon">' +
				esc(mediaFallbackText(entry)) +
				" — אין עדיין הדגמה לתרגיל הזה</div>"
			);
		}
		if (!isOnline() || opts.offline) return fallback;
		var playId = resolvePlayId(entry);
		if (playId) return hostedVideoMarkup(entry, cls, playId, !!opts.eager);
		if (isOwnedEntry(entry) && !directFileOk(entry))
			return comingSoonMarkup(cls, entry);
		if (directFileOk(entry)) {
			poster = localPosterUrl(entry);
			posterAttr = poster ? ' poster="' + esc(poster) + '"' : "";
			return (
				'<div class="' +
				cls +
				'-wrap">' +
				'<video class="' +
				cls +
				'" hidden playsinline controls muted preload="metadata" ' +
				videoSrcAttr(catalogSrc(entry.file)) +
				posterAttr +
				' data-video="file" onloadeddata="this.hidden=false" onerror="this.hidden=true;this.nextElementSibling.hidden=false"></video>' +
				'<div class="' +
				cls +
				'-fallback" hidden role="note">' +
				esc(mediaFallbackText(entry)) +
				" — הסרטון לא זמין כרגע; פרטי התרגיל נשארים מוצגים.</div></div>"
			);
		}
		if (
			entry.thirdParty ||
			entry.youtubeId ||
			entry.driveId ||
			entry.drivePlayId ||
			entry.source === "youtube" ||
			entry.source === "drive" ||
			entry.source === "drive-reel" ||
			entry.externalUrl
		)
			return comingSoonMarkup(cls, entry);
		return fallback;
	}

	function countListOverlap(items, target) {
		var hits = 0;
		(items || []).forEach((v) => {
			if (target.indexOf(v) !== -1) hits++;
		});
		return hits;
	}

	function scoreSubstitute(candidate, current) {
		var cur = current || {};
		var score = countListOverlap(candidate.muscles, cur.muscles || []) * 3;
		score += countListOverlap(candidate.equipment, cur.equipment || []) * 2;
		if (isPlayable(candidate)) score += 1;
		if (candidate.source === "drive") score += 1;
		if ((candidate.level || "beginner") === (cur.level || "beginner")) {
			score += 1;
		}
		return score;
	}

	function poolEntry(step) {
		var id = step.id || step.name;
		var name = step.name;
		for (var i = 0; i < PROGRAM_POOL.length; i++) {
			var p = PROGRAM_POOL[i];
			if (p.id === id || (name && HE_NAMES[p.id] === name)) return p;
		}
		return null;
	}

	function resolveSubstituteCurrent(step) {
		var current = findExercise(step);
		if (current || !step) return current;
		var key = step.id || step.name;
		if (key && catalog[key]) return catalog[key];
		// Built program steps (push_up, dumbbell_bench...) come from PROGRAM_POOL,
		// not the catalog.
		return poolEntry(step);
	}

	function collectTakenSubstituteIds(exclude) {
		var taken = {};
		(exclude || []).forEach((other) => {
			if (!other) return;
			var hit = findExercise(other);
			if (hit) taken[hit.id] = true;
			if (other.id) taken[other.id] = true;
			if (other.name) taken[other.name] = true;
		});
		return taken;
	}

	function buildSubstituteContext(step, current, opts) {
		var cur = current || {};
		var stepKey = step ? step.id || step.name : "";
		var hasEq = Array.isArray(opts.equipment) && opts.equipment.length > 0;
		return {
			muscles: cur.muscles || opts.muscles || [],
			excludeId: cur.id || stepKey || "",
			have: hasEq ? opts.equipment : null,
			keepWarmup: isWarmupClip(current),
			taken: collectTakenSubstituteIds(opts.exclude),
		};
	}

	function isSubstituteEligible(e, ctx) {
		if (!isPlayable(e) || e.id === ctx.excludeId) return false;
		if (ctx.taken[e.id] || ctx.taken[e.he]) return false;
		return ctx.keepWarmup || !isWarmupDrill(e);
	}

	function matchesSubstituteCriteria(e, ctx) {
		if (!isSubstituteEligible(e, ctx)) return false;
		if (ctx.muscles.length && !countListOverlap(e.muscles, ctx.muscles)) {
			return false;
		}
		return !ctx.have || userCanDo(e, ctx.have);
	}

	function substitutesFor(step, opts) {
		opts = opts || {};
		var current = resolveSubstituteCurrent(step);
		var ctx = buildSubstituteContext(step, current, opts);
		var list = catalogList().filter((e) => matchesSubstituteCriteria(e, ctx));
		list.sort((a, b) => scoreSubstitute(b, current) - scoreSubstitute(a, current));
		return list.slice(0, opts.limit || 5);
	}

	// Swapping a rep exercise for a plank turns its reps into a hold: «פלאנק · 8-12 חזרות»
	// means nothing. The hold follows the goal the reps came from (4-6 → 30 s), else 40 s.
	function holdForReps(reps) {
		var goal = Object.keys(GOAL_RX).filter((g) => GOAL_RX[g].reps === String(reps))[0];
		return GOAL_RX[goal || "hypertrophy"].hold;
	}

	function swappedDuration(ex, toHold) {
		if (toHold) return holdForReps(ex.reps);
		return valOrDefault(ex.duration_seconds, null);
	}

	function applySwap(ex, entry) {
		if (!ex || !entry) return ex;
		var toHold =
			isHoldExercise(entry.id) &&
			ex.reps != null &&
			ex.duration_seconds == null;
		var rest = valOrDefault(
			ex.rest_seconds,
			valOrDefault(ex.restSeconds, null),
		);
		return {
			name: entry.he,
			id: entry.id,
			sets: valOrDefault(ex.sets, null),
			reps: ex.reps != null && !toHold ? ex.reps : null,
			duration_seconds: swappedDuration(ex, toHold),
			rest_seconds: rest,
			notes: ex.notes || null,
		};
	}

	function swapExercise(workout, phaseIdx, exIdx, newId) {
		if (!workout || !Array.isArray(workout.phases)) return workout;
		var entry = catalog[newId];
		if (!entry) return workout;
		var phase = workout.phases[phaseIdx];
		if (!phase || !Array.isArray(phase.exercises) || !phase.exercises[exIdx])
			return workout;
		phase.exercises[exIdx] = applySwap(phase.exercises[exIdx], entry);
		return workout;
	}

	function swapMatchingInPhase(ph, needle, entry) {
		(ph.exercises || []).forEach((ex, i) => {
			if (ex && (ex.id === needle || ex.name === needle)) {
				ph.exercises[i] = applySwap(ex, entry);
			}
		});
	}

	function swapExerciseById(workout, oldIdOrName, newId) {
		if (!workout || !Array.isArray(workout.phases)) return workout;
		var entry = catalog[newId];
		if (!entry) return workout;
		var needle = String(oldIdOrName || "");
		workout.phases.forEach((ph) => {
			swapMatchingInPhase(ph, needle, entry);
		});
		return workout;
	}

	function encodeClip(id, meta) {
		meta = meta || {};
		var entry = catalog[id] || findExercise({ id: id });
		if (!entry) return "";
		var payload = {
			v: 1,
			id: entry.id,
			he: entry.he,
			wa: meta.wa || "",
			n: meta.name || "",
		};
		return workoutModeUrl() + "#CLIP." + utf8ToB64url(JSON.stringify(payload));
	}

	function decodeClipHash(hash) {
		var raw = String(
			hash || (typeof location !== "undefined" ? location.hash : "") || "",
		).replace(/^#/, "");
		var data;
		if (raw.indexOf("CLIP.") !== 0) return null;
		try {
			data = JSON.parse(b64urlToUtf8(raw.slice(5)));
			if (!data || !data.id) return null;
			return data;
		} catch (e) {
			return null;
		}
	}

	function buildClipExercise(entry, data) {
		var exId = entry.id || data.id;
		var hold = isHoldExercise(exId);
		return {
			name: entry.he || data.he || data.id,
			id: exId,
			sets: 3,
			reps: hold ? null : "8-12",
			duration_seconds: hold ? GOAL_RX.hypertrophy.hold : null,
			rest_seconds: 45,
			notes: null,
		};
	}

	function clipToWorkout(data) {
		data = data || {};
		var entry = catalog[data.id] || { id: data.id, he: data.he || data.id };
		return {
			title: entry.he || data.he || "תרגיל",
			duration_minutes: 8,
			intensity: "medium",
			tags: ["clip"],
			phases: [
				{ name: "Warm-up", duration_minutes: 0, exercises: [] },
				{
					name: "Main",
					duration_minutes: 8,
					exercises: [buildClipExercise(entry, data)],
				},
				{ name: "Cool-down", duration_minutes: 0, exercises: [] },
			],
		};
	}

	function clipShareMessage(id, name) {
		var entry = catalog[id] || findExercise({ id: id });
		if (!entry) return "";
		var url = encodeClip(id, { name: name || "" });
		var who = name ? "היי " + name + " 💪\n" : "";
		var kind = playableKind(entry);
		var note = "פותחים בלי הרשמה.";
		if (kind === "soon")
			note = "אין עדיין הדגמה לתרגיל הזה. בינתיים מוצגים שם התרגיל והמינון.";
		else if (kind === "file")
			note = "הסרטון המקורי של TrainerHub. פותחים בלי הרשמה.";
		else note = "פותחים בלי הרשמה. אם הנגן לא מופיע — מוצג שם התרגיל.";
		return who + "הנה הסרטון ל«" + entry.he + "»:\n" + url + "\n\n" + note;
	}

	function logTimestamp(log) {
		return String((log && (log.at || log.doneAt)) || "");
	}

	function latestClientLog(client) {
		var logs = client && Array.isArray(client.logs) ? client.logs : [];
		if (!logs.length) return null;
		return logs.slice().sort((a, b) => logTimestamp(b).localeCompare(logTimestamp(a)))[0];
	}

	function daysSinceLast(client) {
		var last = latestClientLog(client);
		if (!last) return null;
		var t = new Date(logTimestamp(last)).getTime();
		if (isNaN(t)) return null;
		// Calendar days, like the 28-day grid: a workout done yesterday evening
		// is "1 day ago" this morning, not "today".
		var lastDay = new Date(t);
		lastDay.setHours(0, 0, 0, 0);
		var today = new Date(Date.now());
		today.setHours(0, 0, 0, 0);
		return Math.max(
			0,
			Math.round((today.getTime() - lastDay.getTime()) / 86400000),
		);
	}

	function formatNudgeWhen(days) {
		if (days == null) return "עדיין לא ראיתי ביצוע מיובא";
		if (days === 0) return "ראיתי ביצוע היום";
		// «עבר יום» / «עברו יומיים», not «עברו 1 ימים» in a message the client reads.
		var gap =
			days === 1 ? "עבר יום" : days === 2 ? "עברו יומיים" : "עברו " + days + " ימים";
		return gap + " בלי ביצוע מיובא";
	}

	function nudgeMessage(client) {
		client = client || {};
		var name = client.name || "מתאמן";
		var last = latestClientLog(client);
		var lastTitle = last && last.title ? " (" + last.title + ")" : "";
		return (
			"היי " +
			name +
			" 💪\n" +
			formatNudgeWhen(daysSinceLast(client)) +
			lastTitle +
			".\nצריך עזרה עם תרגיל? אפשר לשלוח סרטון מהספרייה.\nכשתסיים — שלח לי את הקוד ממסך הסיום."
		);
	}

	function draftGet() {
		var w = storeGet(KEYS.draft, null);
		if (w && Array.isArray(w.phases) && w.phases.length) return w;
		return {
			title: "אימון מהספרייה",
			duration_minutes: 30,
			intensity: "medium",
			tags: ["library"],
			phases: [
				{ name: "Warm-up", duration_minutes: 5, exercises: [] },
				{ name: "Main", duration_minutes: 20, exercises: [] },
				{ name: "Cool-down", duration_minutes: 5, exercises: [] },
			],
		};
	}

	var DRAFT_MAIN_MINUTES = 20;

	function estimateRepWorkSeconds(reps) {
		var m = String(reps == null ? "" : reps).match(/(\d+)(?:\s*-\s*(\d+))?/);
		if (!m) return 30;
		var avg = (Number(m[1]) + Number(m[2] || m[1])) / 2;
		return avg ? avg * 3 : 30;
	}

	// Seconds a draft exercise takes in workout mode: its sets of work (a rep
	// is ~3 s, the midpoint of a «8-12» range) plus the rests between them.
	function draftExerciseSeconds(ex) {
		var sets = Math.max(1, Number(ex.sets) || 1);
		var work = Number(ex.duration_seconds) || estimateRepWorkSeconds(ex.reps);
		var rest = Number(ex.rest_seconds) || 0;
		return sets * work + (sets - 1) * rest;
	}

	// The draft starts as a 20-minute Main; once the picked clips take longer
	// than that (about 3 min each with the default 3×8-12 and 45 s rest) the
	// phase and the workout total grow with them, so the trainee page and the
	// print sheet do not promise «30 דקות» for a 12-exercise session.
	function draftSettleMinutes(w) {
		var main = w.phases[1] || w.phases[0];
		var seconds = (main.exercises || []).reduce((a, ex) => a + draftExerciseSeconds(ex), 0);
		main.duration_minutes = Math.max(
			DRAFT_MAIN_MINUTES,
			Math.round(seconds / 60),
		);
		w.duration_minutes = w.phases.reduce((a, ph) => a + (Number(ph.duration_minutes) || 0), 0);
		return w;
	}

	function draftHas(id) {
		var w = draftGet();
		var main = w.phases[1] || w.phases[0];
		return (main.exercises || []).some((ex) => ex.id === id);
	}

	// A clip already in the draft is not pushed again: a double tap on
	// «הוסף לאימון» used to put the same exercise twice in a row.
	function draftAdd(id) {
		var entry = catalog[id];
		if (!entry) return null;
		var w = draftGet();
		var main = w.phases[1] || w.phases[0];
		if (!main.exercises) main.exercises = [];
		if (
			main.exercises.some((ex) => ex.id === entry.id)
		)
			return w;
		// A plank added from the library is held for seconds, like in the program builder.
		var hold = isHoldExercise(entry.id);
		main.exercises.push({
			name: entry.he,
			id: entry.id,
			sets: 3,
			reps: hold ? null : "8-12",
			duration_seconds: hold ? GOAL_RX.hypertrophy.hold : null,
			rest_seconds: 45,
			notes: null,
		});
		draftSettleMinutes(w);
		storeSet(KEYS.draft, w);
		return w;
	}

	function draftClear() {
		storeRemove(KEYS.draft);
	}

	function userCatalogList() {
		var list = storeGet(KEYS.userCatalog, []);
		return Array.isArray(list) ? list : [];
	}

	function sameHostedVideo(a, b) {
		if (a.driveId && a.driveId === b.driveId) return true;
		return Boolean(a.youtubeId && a.youtubeId === b.youtubeId);
	}

	function sameSegmentBounds(a, b) {
		if (a.startSec == null && b.startSec == null) return true;
		if (a.startSec == null || b.startSec == null) return false;
		return (
			Number(a.startSec) === Number(b.startSec) &&
			Number(a.endSec) === Number(b.endSec)
		);
	}

	// Two user entries are the same clip when they share an id or point at the
	// same hosted video. A segment (startSec set) is one slice of a long video:
	// other slices of that video are separate entries, not duplicates of it.
	function sameUserClip(a, b) {
		if (!a || !b) return false;
		if (a.id === b.id) return true;
		return sameHostedVideo(a, b) && sameSegmentBounds(a, b);
	}

	function findSameUserClipIndex(list, entry) {
		for (var i = 0; i < list.length; i++) {
			if (sameUserClip(list[i], entry)) return i;
		}
		return -1;
	}

	function addUserEntry(entry) {
		if (!entry || !entry.id || !entry.he) return null;
		var list = userCatalogList();
		var idx = findSameUserClipIndex(list, entry);
		if (idx !== -1) list[idx] = entry;
		else list.push(entry);
		if (!storeSet(KEYS.userCatalog, list)) return null;
		catalog[entry.id] = normalizeEntry(entry.id, entry, entry.source || "user");
		return entry;
	}

	function removeUserEntry(id) {
		var list = userCatalogList().filter((e) => e && e.id !== id);
		storeSet(KEYS.userCatalog, list);
		var removableSources = ["user", "link", "youtube"];
		if (catalog[id] && removableSources.indexOf(catalog[id].source) !== -1) {
			delete catalog[id];
		}
		return list;
	}

	function exportUserCatalog() {
		return JSON.stringify(userCatalogList(), null, 2);
	}

	function populateCatalogFromData(data) {
		if (Array.isArray(data)) {
			data.forEach((e, i) => {
				if (!e) return;
				var id = e.id || "ex_" + i;
				catalog[id] = normalizeEntry(id, e, e.source || "local");
			});
			return;
		}
		if (!data || typeof data !== "object") return;
		Object.keys(data).forEach((id) => {
			if (id.charAt(0) === "_") return;
			var row = data[id];
			catalog[id] = normalizeEntry(id, row, (row && row.source) || "local");
		});
	}

	function setCatalog(data) {
		catalog = {};
		populateCatalogFromData(data);
		indexOriginalCovers();
		catalogReady = true;
		readyWaiters.splice(0).forEach((fn) => {
			try {
				fn();
			} catch (e) {}
		});
	}

	function loadJson(rel) {
		if (typeof fetch !== "function") return Promise.resolve(null);
		return fetch(assetUrl(rel))
			.then((r) => r.ok ? r.json() : null)
			.catch(() => null);
	}

	function loadCatalog() {
		if (catalogReady) return Promise.resolve(catalog);
		return Promise.all([
			loadJson("js/catalog.json"),
			loadJson("videos/drive-catalog.json"),
			loadJson("videos/youtube-catalog.json"),
			loadJson("data/drive_videos.json"),
			loadMediaManifest(),
			loadJson("videos/originals-catalog.json"),
		])
			.then((parts) => {
				setReelDriveVideos(parts[3]);
				var local = parts[0] && typeof parts[0] === "object" ? parts[0] : {};
				var drive = parts[1] || [];
				var youtube = parts[2] || [];
				var merged = mergeCatalogs(local, drive, []);
				merged = mergeCatalogs(merged, youtube, userCatalogList());
				driveItemsFrom(parts[5]).forEach((raw) => {
					addDriveItemToCatalog(merged, raw);
				});
				setCatalog(merged);
				return catalog;
			})
			.catch(() => {
				setCatalog({});
				return catalog;
			});
	}

	function ready(fn) {
		if (catalogReady) {
			fn();
			return;
		}
		readyWaiters.push(fn);
		loadCatalog();
	}

	// «ריצה 20 דקות» printed as «1 × 1200 שנ׳»: whole minutes read as «20 דק׳»
	// (like the booklet), «90 שנ׳» stays, and one set has no «1 ×».
	function printSeconds(seconds) {
		return seconds >= 60 && seconds % 60 === 0
			? seconds / 60 + " דק׳"
			: seconds + " שנ׳";
	}

	function formatPrintVolumeBit(ex) {
		if (ex.sets && ex.reps) return ex.sets + " × " + ex.reps;
		if (ex.sets > 1 && ex.duration_seconds) {
			return ex.sets + " × " + printSeconds(ex.duration_seconds);
		}
		if (ex.duration_seconds) return printSeconds(ex.duration_seconds);
		if (ex.reps) return ex.reps + " חזרות";
		// A distance or «עד כשל» row has sets without reps or seconds.
		if (ex.sets > 1) return ex.sets + " סטים";
		return "";
	}

	function exercisePrintRow(ex) {
		ex = ex || {};
		var bits = [];
		var volume = formatPrintVolumeBit(ex);
		if (volume) bits.push(volume);
		if (ex.rest_seconds) bits.push("מנוחה " + printSeconds(ex.rest_seconds));
		var name = ex.name || heName(ex.id) || "תרגיל";
		var row = {
			name: String(name).replace(/\.mp4/gi, "").trim(),
			detail: bits.join(" · "),
			id: ex.id || "",
		};
		var notes = ex.notes ? String(ex.notes).trim() : "";
		if (notes) row.notes = notes;
		return row;
	}

	function buildPrintPhases(workout) {
		var phases = (workout.phases || []).map((ph) => ({
				name: phaseLabel(ph.name),
				exercises: (ph.exercises || []).map(exercisePrintRow),
			}));
		// Empty phases are left out unless all are empty.
		var filled = phases.filter((ph) => ph.exercises.length);
		return filled.length ? filled : phases;
	}

	function workoutPrintModel(workout, opts) {
		opts = opts || {};
		workout = workout || {};
		var ent = entitlement();
		var requestedBrand = sanitizeBrand(opts.brand || ent.brand || "");
		var canBrand = Boolean(ent.canBrandedPdf && requestedBrand);
		var branded = canBrand && opts.branded !== false;
		var footer = branded
			? "הוכן על ידי " + requestedBrand + " בספריית התרגילים של TrainerHub."
			: "גרסת תרגול אישית — לא מיועדת למסירה ללקוח. שיתוף ממותג דורש מסלול מאמן.";
		return {
			title: String(workout.title || "אימון")
				.replace(/\.mp4/gi, "")
				.trim(),
			branded: branded,
			brand: branded ? requestedBrand : "",
			client: sanitizeBrand(opts.client || ""),
			phases: buildPrintPhases(workout),
			footer: footer,
			note: "אין כאן שמות קבצים. הדפסה או שמירה כ־PDF מהדפדפן, בלי שרת.",
		};
	}

	function printExerciseRowHtml(ex) {
		var note = ex.notes ? "<td>" + esc(ex.notes) + "</td>" : "";
		return (
			'<tr><th scope="row">' +
			esc(ex.name) +
			"</th><td>" +
			esc(ex.detail || "") +
			"</td>" +
			note +
			"</tr>"
		);
	}

	function printPhaseSectionHtml(ph) {
		var rows = (ph.exercises || []).map(printExerciseRowHtml).join("");
		return (
			'<section class="print-phase"><h2>' +
			esc(ph.name) +
			"</h2><table>" +
			(rows || "<tr><td>אין תרגילים בשלב הזה.</td></tr>") +
			"</table></section>"
		);
	}

	function workoutPrintHtml(model) {
		model = model || workoutPrintModel({}, {});
		var phases = (model.phases || []).map(printPhaseSectionHtml).join("");
		var brandLine =
			model.branded && model.brand
				? '<p class="print-brand">' + esc(model.brand) + "</p>"
				: "";
		var clientLine = model.client
			? '<p class="print-client">עבור: ' + esc(model.client) + "</p>"
			: "";
		var mark = model.branded
			? ""
			: '<p class="print-watermark">תרגול — לא למסירה ללקוח</p>';
		return (
			'<article class="print-sheet" dir="rtl" lang="he">' +
			brandLine +
			"<h1>" +
			esc(model.title) +
			"</h1>" +
			clientLine +
			phases +
			mark +
			'<footer class="print-footer"><p>' +
			esc(model.footer) +
			"</p><p>" +
			esc(model.note) +
			"</p></footer>" +
			"</article>"
		);
	}

	// ---- Monthly client report (printed by workout-print.html) -------------
	var HE_MONTHS = [
		"ינואר",
		"פברואר",
		"מרץ",
		"אפריל",
		"מאי",
		"יוני",
		"יולי",
		"אוגוסט",
		"ספטמבר",
		"אוקטובר",
		"נובמבר",
		"דצמבר",
	];

	function monthKey(v) {
		var m = /^(\d{4})-(\d{2})/.exec(String(v || ""));
		if (m) return m[1] + "-" + m[2];
		var d = v instanceof Date ? v : new Date();
		return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
	}

	function localMonthOf(at) {
		var d = new Date(at);
		if (isNaN(d.getTime())) return String(at || "").slice(0, 7);
		return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
	}

	function monthLogsSorted(client, month) {
		var raw = Array.isArray(client.logs) ? client.logs : [];
		return raw
			.filter((l) => localMonthOf(logTimestamp(l)) === month)
			.sort((a, b) => logTimestamp(a).localeCompare(logTimestamp(b)));
	}

	function computeAverageRpe(logs) {
		var rpes = logs
			.filter((l) => l.rpe != null && isFinite(Number(l.rpe)))
			.map((l) => Number(l.rpe));
		if (!rpes.length) return null;
		var sum = rpes.reduce((a, b) => a + b, 0);
		return Math.round((sum / rpes.length) * 10) / 10;
	}

	function countPlannedSessionsInMonth(client, y, mo, now) {
		var wd = Array.isArray(client.days) ? client.days.map(Number) : [];
		if (!wd.length) return 0;
		var daysInMonth = new Date(y, mo, 0).getDate();
		var today = now ? new Date(now) : new Date();
		var planned = 0;
		for (var d = 1; d <= daysInMonth; d++) {
			var dt = new Date(y, mo - 1, d);
			if (dt > today) break;
			if (wd.indexOf(dt.getDay()) !== -1) planned++;
		}
		return planned;
	}

	function monthWeightMeasurements(client, month) {
		var raw = Array.isArray(client.measurements) ? client.measurements : [];
		return raw
			.filter((m) => localMonthOf(m.at) === month && m.weightKg != null)
			.sort((a, b) => String(a.at).localeCompare(String(b.at)));
	}

	function isHigherWeightRecord(prev, w, reps) {
		if (!prev || w > prev.weightKg) return true;
		return w === prev.weightKg && reps > prev.reps;
	}

	function recordMonthlySetBest(best, st) {
		var w = Number(st.weightKg) || 0;
		var id = st.exerciseId || st.name;
		if (!id || !w) return;
		var reps = Number(st.reps) || 0;
		if (isHigherWeightRecord(best[id], w, reps)) {
			best[id] = { id: id, weightKg: w, reps: reps };
		}
	}

	function collectMonthlyBests(entries, month) {
		var best = {};
		(Array.isArray(entries) ? entries : []).forEach((e) => {
			var ts = e.doneAt || e.at || e.createdAt;
			if (localMonthOf(ts) !== month) return;
			(e.sets || []).forEach((st) => {
				recordMonthlySetBest(best, st);
			});
		});
		return Object.keys(best)
			.map((k) => best[k])
			.sort((a, b) => b.weightKg - a.weightKg)
			.slice(0, 8)
			.map((t) => ({
					name: exerciseLabel(t.id),
					weightKg: t.weightKg,
					reps: t.reps,
				}));
	}

	function formatMonthlyLogRow(l) {
		return {
			day: logTimestamp(l).slice(0, 10),
			title: l.title || "אימון",
			minutes: Number(l.minutes) || null,
			rpe: l.rpe != null ? Number(l.rpe) : null,
		};
	}

	// client: a journal client ({name, logs[], measurements[], days[], plan});
	// opts.entries: journal-storage entries for that client (sets with weightKg).
	function monthlyReportModel(client, opts) {
		client = client || {};
		opts = opts || {};
		var month = monthKey(opts.month);
		var y = Number(month.slice(0, 4));
		var mo = Number(month.slice(5, 7));
		var logs = monthLogsSorted(client, month);
		var minutes = logs.reduce((n, l) => n + (Number(l.minutes) || 0), 0);
		var planned = countPlannedSessionsInMonth(client, y, mo, opts.now);
		var adherence = planned
			? Math.min(100, Math.round((logs.length / planned) * 100))
			: null;
		var meas = monthWeightMeasurements(client, month);
		return {
			kind: "monthly",
			month: month,
			title: "דוח חודשי · " + HE_MONTHS[mo - 1] + " " + y,
			client: sanitizeBrand(client.name || "מתאמן"),
			plan: client.plan || "",
			sessions: logs.length,
			planned: planned,
			adherence: adherence,
			minutes: minutes,
			avgRpe: computeAverageRpe(logs),
			weightStart: meas.length ? meas[0].weightKg : null,
			weightEnd: meas.length ? meas[meas.length - 1].weightKg : null,
			bests: collectMonthlyBests(opts.entries, month),
			logs: logs.map(formatMonthlyLogRow),
		};
	}

	function exerciseLabel(id) {
		if (HE_NAMES[id]) return HE_NAMES[id];
		if (catalog[id] && catalog[id].he) return catalog[id].he;
		return String(id).replace(/_/g, " ");
	}

	function reportStatRow(label, val) {
		return (
			'<tr><th scope="row">' + esc(label) + "</th><td>" + esc(val) + "</td></tr>"
		);
	}

	function formatReportWeight(start, end) {
		if (start == null) return "—";
		if (start === end) return end + " ק״ג";
		var delta = Math.round((end - start) * 10) / 10;
		var sign = delta > 0 ? "+" : "";
		return start + " → " + end + " ק״ג (" + sign + delta + ")";
	}

	function reportSummaryHtml(model) {
		var sessionsText =
			model.sessions +
			(model.planned ? " מתוך " + model.planned + " מתוכננים" : "");
		var adherenceText = model.adherence == null ? "—" : model.adherence + "%";
		var minutesText = model.minutes == null ? "—" : String(model.minutes);
		var rpeText = model.avgRpe == null ? "—" : model.avgRpe + "/5";
		var weightText = formatReportWeight(model.weightStart, model.weightEnd);
		return (
			'<section class="print-phase" data-role="report-summary"><h2>סיכום</h2><table>' +
			reportStatRow("אימונים שבוצעו", sessionsText) +
			reportStatRow("התמדה", adherenceText) +
			reportStatRow("דקות אימון", minutesText) +
			reportStatRow("קושי ממוצע", rpeText) +
			reportStatRow("משקל גוף", weightText) +
			"</table></section>"
		);
	}

	function reportBestRowHtml(b) {
		var detail = b.weightKg + " ק״ג" + (b.reps ? " × " + b.reps : "");
		return reportStatRow(b.name, detail);
	}

	function reportBestsHtml(model) {
		var rows = model.bests.length
			? model.bests.map(reportBestRowHtml).join("")
			: "<tr><td>אין סטים עם משקל בחודש הזה.</td></tr>";
		return (
			'<section class="print-phase" data-role="report-bests"><h2>שיאי החודש</h2><table>' +
			rows +
			"</table></section>"
		);
	}

	function reportLogRowHtml(l) {
		var meta =
			(l.minutes ? l.minutes + " דק׳" : "") +
			(l.rpe != null ? " · קושי " + l.rpe + "/5" : "");
		return (
			'<tr><th scope="row">' +
			esc(l.day) +
			"</th><td>" +
			esc(l.title) +
			"</td><td>" +
			esc(meta) +
			"</td></tr>"
		);
	}

	function reportLogsHtml(model) {
		var rows = model.logs.length
			? model.logs.map(reportLogRowHtml).join("")
			: "<tr><td>לא יובאו ביצועים בחודש הזה.</td></tr>";
		return (
			'<section class="print-phase" data-role="report-logs"><h2>יומן החודש</h2><table>' +
			rows +
			"</table></section>"
		);
	}

	function monthlyReportHtml(model, opts) {
		model = model || monthlyReportModel({}, {});
		opts = opts || {};
		var ent = entitlement();
		var brand = sanitizeBrand(opts.brand || ent.brand || "");
		var branded = Boolean(ent.canBrandedPdf && brand);
		var brandLine = branded
			? '<p class="print-brand">' + esc(brand) + "</p>"
			: "";
		var watermark = branded
			? ""
			: '<p class="print-watermark">תרגול — לא למסירה ללקוח</p>';
		var footerMsg = branded
			? "הוכן על ידי " + brand + " ב-TrainerHub."
			: "גרסת תרגול — דוח ממותג ללקוח דורש מסלול מאמן.";
		var planSuffix = model.plan ? " · " + esc(model.plan) : "";
		return (
			'<article class="print-sheet" dir="rtl" lang="he" data-kind="monthly">' +
			brandLine +
			"<h1>" +
			esc(model.title) +
			"</h1>" +
			'<p class="print-client">עבור: ' +
			esc(model.client) +
			planSuffix +
			"</p>" +
			reportSummaryHtml(model) +
			reportBestsHtml(model) +
			reportLogsHtml(model) +
			watermark +
			'<footer class="print-footer"><p>' +
			esc(footerMsg) +
			"</p><p>הנתונים מהיומן בדפדפן הזה בלבד. הדפסה או שמירה כ־PDF מהדפדפן, בלי שרת.</p></footer>" +
			"</article>"
		);
	}

	// Same print key; a later preparePrint (workout) replaces the report.
	function prepareMonthlyReport(client, opts) {
		var prev = storeGet(KEYS.print, null) || {};
		var model = monthlyReportModel(client, opts);
		storeSet(KEYS.print, {
			workout: prev.workout || null,
			brand: prev.brand || "",
			client: model.client,
			report: model,
		});
		return { model: model, url: printUrl() };
	}

	// ---- Local reminders (Notification API, no server/push) -----------------
	function todayKey(now) {
		var d = now ? new Date(now) : new Date();
		return (
			d.getFullYear() +
			"-" +
			String(d.getMonth() + 1).padStart(2, "0") +
			"-" +
			String(d.getDate()).padStart(2, "0")
		);
	}

	function isClientDueToday(c, weekday, key) {
		if (!c || !Array.isArray(c.days)) return false;
		if (c.days.map(Number).indexOf(weekday) === -1) return false;
		return !(c.logs || []).some((l) => todayKey(logTimestamp(l)) === key);
	}

	function buildReminderItem(c) {
		var name = c.name || "מתאמן";
		var planPrefix = c.plan ? "«" + c.plan + "» · " : "";
		return {
			id: c.id,
			name: name,
			title: "היום אימון: " + name,
			body:
				planPrefix +
				"עוד לא יובא ביצוע היום. אפשר לשלוח תזכורת בוואטסאפ מהיומן.",
		};
	}

	// Clients with a training day today and no imported log today.
	function dueReminders(clients, now) {
		var d = now ? new Date(now) : new Date();
		var key = todayKey(d);
		var weekday = d.getDay();
		var list = Array.isArray(clients) ? clients : [];
		return list
			.filter((c) => isClientDueToday(c, weekday, key))
			.map(buildReminderItem);
	}

	function reminderPrefs() {
		var p = storeGet(KEYS.workoutPrefs, null) || {};
		return { on: !!p.remind, last: p.remindedOn || "" };
	}

	function setReminderPrefs(patch) {
		var p = storeGet(KEYS.workoutPrefs, null) || {};
		if (patch.on != null) p.remind = !!patch.on;
		if (patch.last != null) p.remindedOn = String(patch.last);
		storeSet(KEYS.workoutPrefs, p);
		return reminderPrefs();
	}

	function sendReminderNotification(N, r, key) {
		try {
			new N(r.title, {
				body: r.body,
				tag: "th-remind-" + r.id + "-" + key,
				lang: "he",
				dir: "rtl",
			});
		} catch (e) {
			/* mobile needs SW */
		}
	}

	// Shows at most one batch per day. Returns {shown, reason}.
	function runReminders(clients, opts) {
		opts = opts || {};
		var N = opts.Notification || root.Notification;
		var prefs = reminderPrefs();
		if (!prefs.on) return { shown: 0, reason: "off" };
		if (!N) return { shown: 0, reason: "unsupported" };
		if (N.permission !== "granted") return { shown: 0, reason: "permission" };
		var key = todayKey(opts.now);
		if (prefs.last === key && !opts.force) {
			return { shown: 0, reason: "already" };
		}
		var due = dueReminders(clients, opts.now);
		due.forEach((r) => {
			sendReminderNotification(N, r, key);
		});
		setReminderPrefs({ last: key });
		return { shown: due.length, reason: due.length ? "ok" : "none" };
	}

	// The name typed in «עדכן שם» on the print page is kept: every «דף להדפסה»
	// button calls this without a brand, and writing '' over it sent a trainer
	// whose access code carries no brand back to a watermarked sheet each time.
	// The client name (journal's «דף להדפסה / PDF עבור …») belongs to this one
	// workout, so unlike the brand it is not carried over to the next print.
	function preparePrint(workout, opts) {
		opts = opts || {};
		var prev = storeGet(KEYS.print, null);
		var brand = opts.brand != null ? opts.brand : (prev && prev.brand) || "";
		storeSet(KEYS.print, {
			workout: workout || {},
			brand: sanitizeBrand(brand),
			client: sanitizeBrand(opts.name || ""),
		});
		return { model: workoutPrintModel(workout, opts), url: printUrl() };
	}

	function createWorkoutSession(workoutPlan) {
		if (!SessionTracker || typeof SessionTracker.createSession !== "function")
			return null;
		return SessionTracker.createSession(workoutPlan);
	}

	function saveWorkoutSession(sessionState) {
		if (!sessionState || !Array.isArray(sessionState.exercises)) return false;
		return storeSet(KEYS.activeSession, sessionState);
	}

	function loadWorkoutSession() {
		return storeGet(KEYS.activeSession, null);
	}

	function painOf(log) {
		if (!log) return false;
		var p = log.pain;
		if (p === true) return true;
		if (typeof p === "number") return p >= 3;
		if (typeof p === "string")
			return /^(1|true|yes|כן)$/i.test(p.trim()) || Number(p) >= 3;
		return false;
	}

	// Per-exercise RPE from an imported TH1 detail (log.ex, 1–10 scale).
	function exerciseRpeMap(log) {
		var map = {};
		(log && Array.isArray(log.ex) ? log.ex : []).forEach((e) => {
			if (e && e.id && e.rpe != null && isFinite(Number(e.rpe)))
				map[e.id] = Number(e.rpe);
		});
		return map;
	}

	function classifyLogSignals(lastLog) {
		var pain = painOf(lastLog);
		var hasRpe = lastLog.rpe != null;
		var rpeNum = Number(lastLog.rpe);
		var skipped = Number(lastLog.skipped) || 0;
		var hard = pain || (hasRpe && rpeNum >= 4) || skipped >= 2;
		var easy = !pain && hasRpe && rpeNum <= 2 && !skipped;
		return {
			pain: pain,
			hard: hard,
			easy: easy,
			hasSessionRpe: hasRpe,
			exRpe: exerciseRpeMap(lastLog),
		};
	}

	function exerciseDecisionWhy(ex, prevSets, r, pain) {
		var label = ex.n || ex.id;
		if (pain) return "דווח על כאב — לא מעלים נפח ב«" + label + "»";
		if (r >= 9) return "קושי " + r + "/10 ב«" + label + "» — סט אחד פחות";
		if (ex.s > prevSets) {
			return "קושי " + r + "/10 ב«" + label + "» — יש מקום לסט נוסף";
		}
		return "קושי " + r + "/10 ב«" + label + "» — נשאר אותו נפח";
	}

	function nextSetCountForLog(s, r, signals) {
		var down = signals.hard || (r != null && r >= 9);
		if (down) return Math.min(s, Math.max(2, s - 1));
		var exEasy = r != null && r <= 5 && !signals.hasSessionRpe;
		if (signals.easy || exEasy) return Math.max(s, Math.min(5, s + 1));
		return s;
	}

	function adjustMainExerciseFromLog(ex, signals, decisions) {
		if (!ex || ex.s == null) return;
		var s = Number(ex.s);
		var r = ex.id != null ? signals.exRpe[ex.id] : undefined;
		ex.s = nextSetCountForLog(s, r, signals);
		if (r != null || signals.pain) {
			decisions.push({
				id: ex.id || ex.n,
				from: s,
				to: ex.s,
				why: exerciseDecisionWhy(ex, s, r, signals.pain),
			});
		}
	}

	function suggestSummaryWhy(signals) {
		if (signals.pain) return "הורדתי סט — דווח על כאב";
		if (signals.hard) return "הורדתי סט — היו דילוגים או קושי גבוה";
		if (signals.easy) return "הוספתי סט — הביצוע היה קל ונקי";
		return "השארתי נפח — אין אות ברור";
	}

	function cloneCompactPlan(compact) {
		try {
			return JSON.parse(JSON.stringify(compact || {}));
		} catch (e) {
			return {};
		}
	}

	// opts (optional): { plan, week } — a periodization plan from periodizePlan
	// and the 1-based week just trained; the result then carries the adjusted plan.
	function suggestNextFromLog(compact, lastLog, opts) {
		lastLog = lastLog || {};
		opts = opts || {};
		var signals = classifyLogSignals(lastLog);
		var decisions = [];
		var next = cloneCompactPlan(compact);
		if (!Array.isArray(next.p)) next.p = [];
		next.p.forEach((ph) => {
			if (!ph || ph.n !== "Main") return;
			// The floor of 2 and cap of 5 only stop the step; they never move a
			// set count the other way.
			(ph.e || []).forEach((ex) => {
				adjustMainExerciseFromLog(ex, signals, decisions);
			});
		});
		next.t =
			String(next.t || "אימון").replace(/(\s*·\s*שבוע הבא)+\s*$/, "") +
			" · שבוע הבא";
		var out = {
			compact: next,
			workout: expandPlan(next),
			adjusted: signals.hard ? "down" : signals.easy ? "up" : "same",
			why: suggestSummaryWhy(signals),
			decisions: decisions,
		};
		if (opts.plan && opts.week) {
			out.plan = adjustNextWeek(opts.plan, opts.week, {
				rpe: lastLog.rpe,
				skipped: lastLog.skipped,
				pain: signals.pain,
			});
		}
		return out;
	}

	// ---- Periodization (4–12 weeks) ----------------------------------------
	// Weekly blocks of three loading weeks and one deload. The plan only holds
	// numbers per week; applyPlanWeek turns a week into the same phases workout.
	var MOVE_OF_MUSCLE = {
		chest: "push",
		shoulders: "push",
		triceps: "push",
		back: "pull",
		biceps: "pull",
		legs: "legs",
	};

	function movementFromPool(id) {
		for (var i = 0; i < PROGRAM_POOL.length; i++) {
			if (PROGRAM_POOL[i].id !== id) continue;
			var ms = PROGRAM_POOL[i].muscles || [];
			for (var j = 0; j < ms.length; j++) {
				if (MOVE_OF_MUSCLE[ms[j]]) return MOVE_OF_MUSCLE[ms[j]];
			}
			return "other";
		}
		return null;
	}

	function movementFromText(t) {
		if (
			/squat|lunge|deadlift|leg|calf|glute|step|סקוואט|לאנג|רגל|ישבן|דדליפט/i.test(
				t,
			)
		) {
			return "legs";
		}
		if (/row|pull|chin|curl|חתיר|משיכ|מתח|כפיפ/i.test(t)) return "pull";
		if (/push|press|bench|dip|fly|לחיצ|שכיב|מקבילים/i.test(t)) return "push";
		return "other";
	}

	function movementOf(ex) {
		var id = ex && (ex.id || ex.name);
		if (!id) return "other";
		var fromPool = movementFromPool(id);
		if (fromPool) return fromPool;
		return movementFromText(String(id) + " " + String(ex.name || ""));
	}

	var MOVE_LABELS = { push: "דחיפה", pull: "משיכה", legs: "רגליים" };

	function tallyMainPhaseMovements(ph, tally) {
		if (!/^main$/i.test(String(ph.name || ""))) return;
		(ph.exercises || []).forEach((ex) => {
			var m = movementOf(ex);
			if (tally[m] != null) tally[m] += Number(ex.sets) || 1;
		});
	}

	function formatPplBalanceWhy(tally, max, low) {
		if (!max) return "אין תרגילי כוח מרכזיים למדידת איזון.";
		if (!low.length) {
			return (
				"איזון טוב: דחיפה " +
				tally.push +
				" · משיכה " +
				tally.pull +
				" · רגליים " +
				tally.legs +
				" סטים בשבוע."
			);
		}
		var lowWithCounts = low
			.map((k) => MOVE_LABELS[k] + " (" + tally[k] + ")")
			.join(", ");
		var lowNames = low
			.map((k) => MOVE_LABELS[k])
			.join(" / ");
		return (
			"חוסר איזון: " +
			lowWithCounts +
			" מתחת ל-60% מהקבוצה המובילה (" +
			max +
			" סטים). מומלץ להוסיף סט לתרגילי " +
			lowNames +
			" או להחליף תרגיל."
		);
	}

	// Sets per movement across every day's main phase of a weekly program.
	function pplBalance(program) {
		var tally = { push: 0, pull: 0, legs: 0 };
		((program && program.dailyWorkouts) || []).forEach((d) => {
			(d.phases || []).forEach((ph) => {
				tallyMainPhaseMovements(ph, tally);
			});
		});
		var max = Math.max(tally.push, tally.pull, tally.legs);
		var low = ["push", "pull", "legs"].filter((k) => max > 0 && tally[k] < max * 0.6);
		return {
			push: tally.push,
			pull: tally.pull,
			legs: tally.legs,
			balanced: Boolean(max && !low.length),
			low: low,
			why: formatPplBalanceWhy(tally, max, low),
		};
	}

	function planWeek(spec) {
		return {
			week: spec.week,
			kind: spec.kind,
			loadPct: spec.loadPct,
			setsDelta: spec.setsDelta,
			why: spec.why,
			adjusted: false,
		};
	}

	function buildLoadWeekWhy(n, step, extra) {
		if (n === 1) return "שבוע בסיס: 100% עומס — מודדים את נקודת הפתיחה.";
		var suffix = extra
			? " וסט נוסף — שבוע שיא לפני פריקה."
			: " לעומת השבוע הקודם.";
		return "העמסה הדרגתית: +" + step + "% עומס" + suffix;
	}

	function periodizePlan(opts) {
		opts = opts || {};
		var weeks = Math.min(12, Math.max(4, Math.floor(Number(opts.weeks) || 4)));
		var step = opts.goal === "endurance" ? 2.5 : 5;
		var out = [];
		var level = 100;
		for (var n = 1; n <= weeks; n++) {
			var inBlock = (n - 1) % 4; // 0,1,2 load · 3 deload
			if (inBlock === 3) {
				out.push(
					planWeek({
						week: n,
						kind: "deload",
						loadPct: 60,
						setsDelta: -0.4,
						why: "שבוע פריקה: 60% עומס ו-40% פחות סטים — התאוששות אחרי 3 שבועות העמסה.",
					}),
				);
				continue;
			}
			if (n > 1) level += step;
			var extra = inBlock === 2 ? 1 : 0;
			out.push(
				planWeek({
					week: n,
					kind: "load",
					loadPct: level,
					setsDelta: extra,
					why: buildLoadWeekWhy(n, step, extra),
				}),
			);
		}
		return { weeks: out, total: weeks, step: step };
	}

	function applyPainDeloadWeek(next, week, step) {
		next.kind = "deload";
		next.loadPct = 60;
		next.setsDelta = -0.4;
		next.why =
			"דווח על כאב בשבוע " +
			week +
			" — הוקדם שבוע פריקה (60%) ומומלץ לבדוק את מקור הכאב לפני שחוזרים להעמיס.";
		return -(step || 5);
	}

	function applyRepeatLoadWeek(next, cur, ctx) {
		var shift = cur.loadPct - next.loadPct;
		next.loadPct = cur.loadPct;
		next.setsDelta = 0;
		var cause =
			ctx.skipped >= 2
				? ctx.skipped + " אימונים דולגו"
				: "קושי " + ctx.rpe + "/5";
		next.why =
			cause +
			" בשבוע " +
			ctx.week +
			" — חוזרים על אותו עומס (" +
			next.loadPct +
			"%) במקום להעלות.";
		return shift;
	}

	function applyEasyBumpWeek(next, week, rpe) {
		next.loadPct += 2.5;
		next.why =
			"שבוע " +
			week +
			" היה קל ונקי (קושי " +
			rpe +
			"/5) — מעלים 2.5% נוספים ל-" +
			next.loadPct +
			"%.";
		return 2.5;
	}

	function propagateBlockShift(weeks, startIdx, shift) {
		if (!shift) return;
		for (var i = startIdx; i < weeks.length; i++) {
			if (weeks[i].kind === "deload") break; // the block's deload resets the shift
			weeks[i].loadPct = Math.max(60, weeks[i].loadPct + shift);
		}
	}

	function parseActualRpe(actual) {
		var hasRpe = actual.rpe != null && actual.rpe !== "";
		return hasRpe ? Number(actual.rpe) : null;
	}

	function shouldRepeatLoad(cur, ctx) {
		if (cur.kind === "deload") return false;
		return ctx.skipped >= 2 || (ctx.rpe != null && ctx.rpe >= 4);
	}

	function shouldBumpLoad(ctx) {
		return ctx.rpe != null && ctx.rpe <= 2 && !ctx.skipped;
	}

	function computeNextWeekShift(next, cur, ctx) {
		if (ctx.pain) return applyPainDeloadWeek(next, ctx.week, ctx.step);
		if (next.kind === "deload") {
			if (ctx.rpe != null || ctx.skipped) next.why += " (נשמר לפי התוכנית)";
			return 0;
		}
		if (shouldRepeatLoad(cur, ctx)) return applyRepeatLoadWeek(next, cur, ctx);
		if (shouldBumpLoad(ctx)) return applyEasyBumpWeek(next, ctx.week, ctx.rpe);
		next.why += " (לפי התוכנית — הביצוע תאם)";
		return 0;
	}

	// actual: { rpe (1–5), skipped, pain } for the week just trained (1-based).
	function adjustNextWeek(plan, week, actual) {
		var p = JSON.parse(JSON.stringify(plan || { weeks: [] }));
		actual = actual || {};
		var idx = Math.floor(Number(week) || 0); // index of the next week (0-based) === week
		var next = p.weeks[idx];
		if (!next) return p;
		var cur = p.weeks[idx - 1] || { loadPct: 100 };
		var ctx = {
			week: week,
			step: p.step,
			pain: painOf(actual),
			skipped: Number(actual.skipped) || 0,
			rpe: parseActualRpe(actual),
		};
		var shift = computeNextWeekShift(next, cur, ctx);
		next.adjusted = true;
		propagateBlockShift(p.weeks, idx + 1, shift);
		return p;
	}

	function applyWeekToMainExercise(ex, wk) {
		if (ex.sets == null) return;
		var s = Number(ex.sets) || 1;
		ex.sets =
			wk.setsDelta < 0
				? Math.max(1, Math.round(s * (1 + wk.setsDelta)))
				: s + (wk.setsDelta || 0);
		var note = "שבוע " + wk.week + ": " + wk.loadPct + "% עומס";
		ex.notes = ex.notes ? ex.notes + " · " + note : note;
	}

	// Same phases schema: only main-phase sets/notes change.
	function applyPlanWeek(workout, wk) {
		var w = JSON.parse(JSON.stringify(workout || {}));
		if (!wk) return w;
		(w.phases || []).forEach((ph) => {
			if (!/^main$/i.test(String(ph.name || ""))) return;
			(ph.exercises || []).forEach((ex) => {
				applyWeekToMainExercise(ex, wk);
			});
		});
		w.title =
			String(w.title || "אימון").replace(/\s*·\s*שבוע \d+$/, "") +
			" · שבוע " +
			wk.week;
		return w;
	}

	// The workout rules live in their own module. Resolved on call, not on load,
	// because core.js is the first script on the page.
	function rulesModule() {
		if (root.THRules) return root.THRules;
		if (typeof module === "object" && module.exports)
			return require("./rules-with-sources.js");
		return null;
	}

	function rulesWithSources(input) {
		var mod = rulesModule();
		return mod
			? mod.rulesWithSources(input)
			: { description: "", request: null, rules: [], sources: [] };
	}

	function findRule(input, query) {
		var mod = rulesModule();
		return mod ? mod.findRule(input, query) : null;
	}

	function rulesMarkup(input, opts) {
		var mod = rulesModule();
		return mod ? mod.rulesMarkup(input, opts) : "";
	}

	function findLastMatching(list, predicate) {
		var hit = null;
		for (var i = 0; i < list.length; i++) {
			if (list[i] && predicate(list[i])) hit = list[i];
		}
		return hit;
	}

	function findOrCreateWorkoutClient(clients, tid, name, title) {
		var c = null;
		if (tid) {
			c = findLastMatching(clients, (item) => item.id === tid);
		}
		if (!c && name) {
			c = findLastMatching(clients, (item) => item.name === name);
		}
		if (!c && !tid) {
			c = findLastMatching(clients, (item) => item.id === "t_device");
		}
		if (c) return c;
		c = {
			id: tid || "t_device",
			name: name || "אימון אישי",
			phone: "",
			plan: title,
			logs: [],
		};
		clients.unshift(c);
		return c;
	}

	function buildFinishedLogEntry(result, doneAt, title) {
		var log = {
			at: doneAt,
			title: title,
			minutes: Number(result.minutes) || 0,
			exercises: Number(result.exercises) || 0,
			sets: Number(result.sets) || 0,
			skipped: Number(result.skipped) || 0,
			rpe: valOrDefault(result.rpe, null),
		};
		if (Array.isArray(result.log) && result.log.length) log.ex = result.log;
		return log;
	}

	function upsertClientWorkoutLog(client, result, doneAt, title) {
		if (!Array.isArray(client.logs)) client.logs = [];
		var known = findLastMatching(client.logs, (l) => l.at === doneAt && l.title === title);
		if (!known) {
			client.logs.push(buildFinishedLogEntry(result, doneAt, title));
			return;
		}
		known.exercises = Number(result.exercises) || 0;
		known.sets = Number(result.sets) || 0;
		if (Array.isArray(result.log) && result.log.length) known.ex = result.log;
		if (result.rpe != null) known.rpe = result.rpe;
	}

	// The finish screen used to leave the session only in the copy-paste code.
	// This writes the same client log the journal import writes, once.
	function recordFinishedWorkout(result) {
		result = result || {};
		var rawClients = storeGet(KEYS.clients, []);
		var clients = Array.isArray(rawClients) ? rawClients : [];
		var tid = String(result.tid || "");
		var name = String(result.name || "").trim();
		var title = String(result.title || "אימון").trim() || "אימון";
		var doneAt = String(result.doneAt || new Date().toISOString());
		var c = findOrCreateWorkoutClient(clients, tid, name, title);
		upsertClientWorkoutLog(c, result, doneAt, title);
		if (result.plan) {
			c.lastPlan = result.plan;
			c.lastWorkout = expandPlan(result.plan);
			c.plan = (c.lastWorkout && c.lastWorkout.title) || title;
		}
		storeSet(KEYS.clients, clients);
		return c;
	}

	var api = {
		KEYS: KEYS,
		PHASE_LABELS: PHASE_LABELS,
		MUSCLE_LABELS: MUSCLE_LABELS,
		EQ_LABELS: EQ_LABELS,
		TAG_LABELS: TAG_LABELS,
		esc: esc,
		durationLabel: durationLabel,
		store: { get: storeGet, set: storeSet, remove: storeRemove },
		assetUrl: assetUrl,
		heName: heName,
		aliasId: aliasId,
		isOnline: isOnline,
		findExercise: findExercise,
		setReelDriveVideos: setReelDriveVideos,
		catalogSrc: catalogSrc,
		phaseLabel: phaseLabel,
		toPhasesWorkout: toPhasesWorkout,
		workoutVolume: workoutVolume,
		compactPlan: compactPlan,
		expandPlan: expandPlan,
		recordFinishedWorkout: recordFinishedWorkout,
		encodeLink: encodeLink,
		shareToClient: shareToClient,
		gateMarkup: gateMarkup,
		copyText: copyText,
		copyOrShow: copyOrShow,
		offerUrl: offerUrl,
		printUrl: printUrl,
		hashAccessCode: hashAccessCode,
		sanitizeBrand: sanitizeBrand,
		entitlement: entitlement,
		setEntitlement: setEntitlement,
		clearEntitlement: clearEntitlement,
		redeemAccessCode: redeemAccessCode,
		workoutPrintModel: workoutPrintModel,
		workoutPrintHtml: workoutPrintHtml,
		monthlyReportModel: monthlyReportModel,
		monthlyReportHtml: monthlyReportHtml,
		prepareMonthlyReport: prepareMonthlyReport,
		dueReminders: dueReminders,
		reminderPrefs: reminderPrefs,
		setReminderPrefs: setReminderPrefs,
		runReminders: runReminders,
		preparePrint: preparePrint,
		createWorkoutSession: createWorkoutSession,
		saveWorkoutSession: saveWorkoutSession,
		loadWorkoutSession: loadWorkoutSession,
		SessionTracker: SessionTracker,
		suggestNextFromLog: suggestNextFromLog,
		periodizePlan: periodizePlan,
		adjustNextWeek: adjustNextWeek,
		applyPlanWeek: applyPlanWeek,
		pplBalance: pplBalance,
		rulesWithSources: rulesWithSources,
		findRule: findRule,
		rulesMarkup: rulesMarkup,
		decodeHash: decodeHash,
		encodeResult: encodeResult,
		qrMatrix: qrMatrix,
		qrSvg: qrSvg,
		shareQrMarkup: shareQrMarkup,
		decodeResult: decodeResult,
		waShareUrl: waShareUrl,
		generateWorkoutProgram: generateWorkoutProgram,
		loadCatalog: loadCatalog,
		setCatalog: setCatalog,
		ready: ready,
		muscleLabel: muscleLabel,
		eqLabel: eqLabel,
		tagLabel: tagLabel,
		catalogTags: catalogTags,
		catalogStats: catalogStats,
		catalogList: catalogList,
		filterCatalog: filterCatalog,
		matchCatalog: matchCatalog,
		attachCatalogIds: attachCatalogIds,
		hasClip: hasClip,
		substitutesFor: substitutesFor,
		swapExercise: swapExercise,
		swapExerciseById: swapExerciseById,
		encodeClip: encodeClip,
		decodeClipHash: decodeClipHash,
		clipToWorkout: clipToWorkout,
		clipShareMessage: clipShareMessage,
		nudgeMessage: nudgeMessage,
		daysSinceLast: daysSinceLast,
		draftGet: draftGet,
		draftAdd: draftAdd,
		draftHas: draftHas,
		draftClear: draftClear,
		isPlayable: isPlayable,
		playableKind: playableKind,
		drivePreviewUrl: drivePreviewUrl,
		posterUrl: posterUrl,
		youtubeEmbedUrl: youtubeEmbedUrl,
		mediaMarkup: mediaMarkup,
		activateMediaFrame: activateMediaFrame,
		registerFrameSrc: registerFrameSrc,
		setMediaManifest: setMediaManifest,
		loadMediaManifest: loadMediaManifest,
		mp4Sources: mp4Sources,
		mediaFallback: mediaFallback,
		driveThumbUrl: driveThumbUrl,
		mergeCatalogs: mergeCatalogs,
		normalizeEntry: normalizeEntry,
		userCatalogList: userCatalogList,
		addUserEntry: addUserEntry,
		removeUserEntry: removeUserEntry,
		exportUserCatalog: exportUserCatalog,
		parseRepsNumber: parseRepsNumber,
		workoutPrefs: workoutPrefs,
		setWorkoutPrefs: setWorkoutPrefs,
		nextExerciseSpeech: nextExerciseSpeech,
		speakHebrew: speakHebrew,
		restEndCue: restEndCue,
		primeAudio: primeAudio,
		getLibraryProfile: getLibraryProfile,
		CLIENT_GOALS: CLIENT_GOALS,
		CLIENT_LEVELS: CLIENT_LEVELS,
		WEEKDAYS_HE: WEEKDAYS_HE,
		normalizeClientDetails: normalizeClientDetails,
		setClientDetails: setClientDetails,
		addMeasurement: addMeasurement,
		clientDetailsText: clientDetailsText,
		collectBackup: collectBackup,
		encryptBackup: encryptBackup,
		decryptBackup: decryptBackup,
		restoreBackup: restoreBackup,
		get catalog() {
			return catalog;
		},
	};

	root.TH = api;
	root.ThLink = {
		encodeLink: encodeLink,
		shareToClient: shareToClient,
		decodeHash: decodeHash,
		encodeResult: encodeResult,
		qrMatrix: qrMatrix,
		qrSvg: qrSvg,
		shareQrMarkup: shareQrMarkup,
		decodeResult: decodeResult,
		compactPlan: compactPlan,
		expandPlan: expandPlan,
		waShareUrl: waShareUrl,
		encodeClip: encodeClip,
		decodeClipHash: decodeClipHash,
		clipToWorkout: clipToWorkout,
		clipShareMessage: clipShareMessage,
	};
	root.esc = esc;

	function readyWorkouts() {
		return root.THReadyWorkouts || null;
	}
	api.readyWorkouts = readyWorkouts;
	api.filterJournalSessions = (sessions, queryOptions) => {
		var mod =
			root.THJournalSearch ||
			(typeof require === "function" ? require("./journal-search.js") : null);
		if (mod && typeof mod.filterJournalSessions === "function") {
			return mod.filterJournalSessions(sessions, queryOptions);
		}
		return Array.isArray(sessions) ? sessions.slice() : [];
	};

	if (typeof module === "object" && module.exports) {
		try {
			api.readyWorkouts = require("./ready-workouts.js");
		} catch (e) {}
		Object.defineProperty(api, "journalStorage", {
			enumerable: true,
			get: () => require("./journal-storage.js"),
		});
		Object.defineProperty(api, "journalSearch", {
			enumerable: true,
			get: () => require("./journal-search.js"),
		});
		module.exports = api;
	}

	if (typeof document !== "undefined") loadCatalog();
	bindFacadeClicks();
})(
	typeof window !== "undefined"
		? window
		: typeof globalThis !== "undefined"
			? globalThis
			: this,
);
