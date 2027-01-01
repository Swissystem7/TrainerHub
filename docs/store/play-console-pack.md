# TrainerHub — חבילת Play Console (הכנה להעלאה)

הכול כאן נגזר מהקוד במאסטר 4ee9934 (כולל #793 ו־#834), לא מהמצאה. כל טענה עם הפניה לקובץ ולשורה. שום החלטת תוכן לא התקבלה במסמך הזה — מה שדורש החלטת בעלים מסומן במפורש בסוף.

---

## 1. Data safety — מה נאסף, מה נשמר, ולאן

### 1.1 נשלח מהמכשיר החוצה — רק דוחות תקלה (Sentry)

| מה | לאן | הפניה |
|---|---|---|
| דוחות שגיאות JavaScript (מחסנית קריאה, סביבת הרצה לפי שם־המארח, תג pilot אם קיים ב־URL) | Sentry, ingest אירופי: `o4512214280568832.ingest.de.sentry.io`, פרויקט 4512214799286352 | `js/sentry-init.js:13` (ה־DSN מוגדר שם; ההערה בשורה 12 מציינת שהוא DSN ציבורי לדפדפן) |
| ספריית ה־SDK עצמה נטענת מ־CDN | `browser.sentry-cdn.com/8.55.0` | `js/sentry-init.js:14` |
| הטוען כלול בכל עמודי האפליקציה הראשיים | — | למשל `index.html:137` |

מה **לא** נשלח ל־Sentry, לפי הגדרות האתחול (`js/sentry-init.js:60-75`):
- `sendDefaultPii: false` (שורה 67) — בלי פרטים אישיים כברירת מחדל.
- `tracesSampleRate: 0` (שורה 64) — אין מעקב ביצועים/טרנזקציות.
- `replaysSessionSampleRate: 0`, `replaysOnErrorSampleRate: 0` — אין הקלטות מסך.
- `beforeSend: scrubEvent` (שורה 68): מוחק cookies מהבקשה, מסיר את חלק ה־hash מה־URLs ומה־Referer, ומצמצם את המשתמש ל־id בלבד (`js/sentry-init.js:44-59`). אותו ניקוי חל על breadcrumbs (`beforeBreadcrumb`, שורה 69).

**תשובת Play:** סוג הנתונים היחיד ש"נאסף" (יוצא מהמכשיר) הוא **Diagnostics — crash logs / app diagnostics**, למטרת ניהול תקלות בלבד, לא לפרסום ולא לשיווק, ולא "משותף" עם צד שלישי למטרותיו — Sentry הוא מעבד (processor) של הבעלים.

### 1.2 נשמר על המכשיר בלבד (localStorage) — לא נאסף ולא נשלח

כל מצב האפליקציה נשמר ב־localStorage של הדפדפן, דרך שכבת האחסון של `js/core.js` (קריאה `js/core.js:390`, כתיבה `js/core.js:402`, מחיקה `js/core.js:411`). אין שרת ואין חשבונות: ה"סיסמה" היחידה בקוד היא הצפנת קובץ הגיבוי המקומי שהמשתמש מייצא בעצמו (WebCrypto, `js/core.js:548`).

| מפתח | תוכן | מוגדר ב־ |
|---|---|---|
| `trainerhub_workouts` | האימונים שהמשתמש בנה | `js/core.js:17` |
| `trainerhub_active_workout` / `trainerhub_active_session` / `trainerhub_draft_workout` | אימון פעיל וטיוטות | `js/core.js` |
| `trainerhub_user`, `trainerhub_client_profiles`, `trainerhub_clients` | פרופילים מקומיים שהמשתמש הזין | `js/core.js` |
| `trainerhub_coach_trainees` | שמות מתאמנים שהמאמן הזין במכשיר שלו | `js/coach-profiles.js:21` |
| `trainerhub_group_v1`, `trainerhub_group_board` | נוכחות ומצב קבוצה מקומיים | `js/group-attendance.js:6` |
| `trainerhub_benchmarks` | תוצאות מבחני כושר | `js/benchmark-checkin.js:10` |
| `trainerhub_srpe_log`, `trainerhub_journal_entries`, `trainerhub_live_journal` | יומן אימונים ודירוגי מאמץ | `js/core.js` |
| `trainerhub_custom_templates` | תבניות אימון אישיות | `js/custom-templates.js:5` |
| `trainerhub_reserves_progress`, `trainerhub_miluim_results` | התקדמות במסלולי מילואים | `js/core.js` |
| `trainerhub_workout_prefs`, `trainerhub_rest_sound_preference`, `trainerhub_mesocycle_start`, `trainerhub_content_access`, `trainerhub_pilot`, `trainerhub_pilot_feedback`, `trainerhub_film_wishlist`, `trainerhub_ingest_patterns`, `trainerhub_reel_draft`, `trainerhub_reel_workouts`, `trainerhub_print_workout`, `trainerhub_user_catalog` | העדפות, טיוטות ומצבי ממשק | `js/core.js` ומודולי הפיצ'רים |

**תשובת Play:** נתוני בריאות וכושר (אימונים, יומנים, תוצאות מבחנים), שמות שהמשתמש מקליד ותוכן שהמשתמש יוצר — **כולם נשארים על המכשיר**; בהגדרות Play הם אינם "נאספים" כי אינם מועברים החוצה. מחיקת נתוני האתר מוחקת הכול.

### 1.3 תעבורת רשת נוספת — הורדת תוכן בלבד, בלי שליחת נתוני משתמש

| יעד | מה | הפניה |
|---|---|---|
| `swissystem7.github.io/TrainerHub-media/` או מראת jsdelivr של אותו ריפו | סרטוני ההדגמה של התרגילים (הורדה בלבד) | `js/core.js:3426` |
| אותו מקור (same-origin) | קבצי תוכן JSON פנימיים של האפליקציה | `js/booklet.js:23`, `js/group-page.js:204`, `js/core.js:4461` |
| `cdn.jsdelivr.net` | מודלי ML (TensorFlow.js + coco-ssd) לעמוד הסריקה; ההסקה רצה על המכשיר | `scan.html:236-237` |
| מצלמה | `getUserMedia` לעיבוד מקומי בלבד; אין בקוד נתיב העלאת תמונות/פריימים | `scan.html:348` |
| `fonts.googleapis.com` / `fonts.gstatic.com` | גופן Heebo | `booklet.html:9-11` |

אין בקוד האפליקציה קריאות `fetch`/`XMLHttpRequest`/`sendBeacon` ליעד חיצוני כלשהו מלבד ערוץ ה־Sentry שלמעלה (ה־fetch־ים הקיימים הם לכתובות יחסיות באותו מקור). אין שימוש ב־geolocation בשום מקום בקוד.

### 1.4 ערוצים שהמשתמש יוזם (לא איסוף)

- **משוב:** כפתור המשוב פותח טופס Google Forms בקישור קבוע. הקישור אינו נושא שום נתון מהאפליקציה — לא מזהה, לא אימון, לא localStorage (`js/feedback.js:8`, כתובת הטופס `js/feedback.js:25-26`).
- **שיתוף:** שיתוף אימון/משוב יוצא רק בפעולת משתמש, דרך WhatsApp (`wa.me`, `js/pilot.js:187`) או גיליון השיתוף של מערכת ההפעלה. אין שרת שיתוף ואין פרסום פומבי בתוך האפליקציה.

---

## 2. Content rating — תשובות לשאלון (IARC)

| שאלה | תשובה | נימוק מהקוד |
|---|---|---|
| אלימות | לא | תוכן הדרכת כושר בלבד: סרטוני/אנימציות תרגילים והסברים. אין נשק, דם או פגיעה. |
| תוכן מיני | לא | אין. דמויות האנימציה הן איורי תרגול סכמטיים. |
| שפה גסה | לא | טקסטי הממשק הם עברית הדרכתית. |
| הימורים (אמיתי או מדומה) | לא | אין שום מנגנון הגרלה, הימור או שלל אקראי בקוד. |
| סמים/אלכוהול/טבק | לא | אין אזכור או תוכן כזה בממשק. |
| פרסומות | לא | אין שום SDK או רשת פרסום בקוד (חיפוש adsbygoogle/doubleclick/admob/googlesyndication — אפס תוצאות). |
| רכישות בתוך האפליקציה / תשלומים | לא | אין קוד תשלום כלל (אין Stripe/PayPal/billing); האפליקציה חינמית ואין בה חנות. |
| אינטראקציה בין משתמשים | מוגבלת ויזומה | אין צ'אט, רשת חברתית או פרסום פומבי בתוך האפליקציה. שיתוף יוצא רק ביוזמת המשתמש לאפליקציות חיצוניות (WhatsApp / גיליון שיתוף). לוח קבוצה ונוכחות הם מקומיים למכשיר (סעיף 1.2). |
| מיקום | לא נאסף | אין geolocation בקוד. |
| מידע אישי | לא נאסף לשרת | שמות/פרופילים שהמשתמש מקליד נשמרים ב־localStorage בלבד (סעיף 1.2). |
| חשבון משתמש | אין | אין מערכת התחברות או הרשמה; אין שרת. |

---

## 3. נכסים להעלאה — מצב

| נכס | דרישה | מצב |
|---|---|---|
| אייקון | 512×512 PNG | **קיים:** `icons/icon-512.png` (אומת 512×512). יש גם `icon-192.png` ו־`icon-maskable-512.png`, ו־`manifest.webmanifest`. |
| Feature graphic | 1024×500 | **נוצר מה־UI האמיתי:** `docs/store/assets/feature-graphic.png` — צילום חי של עמוד הבית ברוחב 1024×500 (הלוגו, הניווט וה־hero האמיתיים), לא מוקאפ. |
| צילום מסך 1 | 1080×1920 | **נוצר:** `docs/store/assets/screenshot-1-home.png` — מסך הבית (האימון היומי וכפתור ההתחלה). |
| צילום מסך 2 | 1080×1920 | **נוצר:** `docs/store/assets/screenshot-2-library.png` — ספריית הסרטונים. |
| צילום מסך 3 | 1080×1920 | **נוצר:** `docs/store/assets/screenshot-3-exercises.png` — ספריית התרגילים. |

הצילומים צולמו מהאפליקציה הרצה מקומית (Playwright, מסגרת טלפון 360×640 ב־deviceScaleFactor 3 = פלט 1080×1920), בלי נתוני דמו שהוזרקו ובלי עריכה.

## 4. נשאר להחלטת הבעלים (לא הוכרע כאן)

- הצהרת קהל יעד וגיל (Target audience) — עובדתית האפליקציה בנויה למאמנים, מתאמנים וחיילי מילואים, אבל ההצהרה עצמה היא החלטה.
- כתובת דוא"ל ליצירת קשר ברישום החנות, וכתובת URL למדיניות פרטיות מתארחת.
- האם להעלות גם צילומי מסך נוספים (אימון פעיל, אימון מתמונה) מעבר לשלושת אלה.
