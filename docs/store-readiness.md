# מוכנות לחנות — TrainerHub

בדיקת מוכנות בלבד, 2.1.2027, על master נקי (`bbc6ba2`). שום קוד לא שונה במסמך הזה. כל שורה מגובה בקובץ או בבדיקה שרצה בפועל.

| בדיקה | תוצאה |
|---|---|
| פרויקט TWA | יש — `twa-manifest.json` בשורש הריפו (Bubblewrap; לא בתיקיית android/). תהליך הבנייה מתועד ב־`scripts/build-twa.md`, וחמשת צעדי השחרור ב־`docs/play-release.md`. פרויקט האנדרואיד שנוצר ממנו וה־keystore אינם ב־repo |
| שם חבילה | `com.swissystem.trainerhub` (מתוך twa-manifest; זהה לרשומה החיה ב־assetlinks) |
| גרסה / versionCode | appVersion ‏`"1.0.0"` / appVersionCode ‏`1` |
| webManifestUrl | `https://swissystem7.github.io/TrainerHub/manifest.webmanifest` — מצביע על המאניפסט החי |
| host / startUrl | `swissystem7.github.io` / `/TrainerHub/` |
| מפתח חתימה ב־twa-manifest | `signingKey` מצביע על `./android.keystore` מקומי (alias ‏`android`) — קובץ ה־keystore לא ב־repo |
| עמוד פרטיות | `privacy.html` קיים וחי (200) ב־`https://swissystem7.github.io/TrainerHub/privacy.html` |
| מסמכי חנות | הושלמו — `docs/store-listing.md` (‏#855) ו־`docs/play-submission.md` (‏#856) ב־master. מסמך ההגשה כולל את טבלת ה־Data safety המלאה (Sentry פעיל עם DSN אמיתי ו־Vercel Analytics) ואת אימייל איש הקשר aviran2606@gmail.com |
| רשת וטלמטריה — במדויק | **Sentry פעיל באמת** (בניגוד ל־AlbumScan ול־ReservistGapGuide, שבהם הטוען כבוי עם DSN מציין־מקום): ‏`js/sentry-init.js` טוען את חבילת Sentry ‏8.55.0 מ־browser.sentry-cdn.com עם DSN ציבורי אמיתי ששמור בריפו, ושולח אירועי שגיאה בלבד — ‏tracesSampleRate ‏0, אין session replay, ‏`sendDefaultPii: false`, ו־scrubEvent מוחק עוגיות, מסיר hash מכתובות ומצמצם את המשתמש ל־id בלבד. כך גם נרשם ב־Data safety של `docs/play-submission.md`: ‏Crash logs נאספים. **פונטים:** מקומיים ב־@font-face בכל האפליקציה (Secular One ו־Rubik Digits מ־`assets/fonts`) — **למעט `scan.html`**, העמוד היחיד שטוען Heebo מ־Google Fonts (וטוען גם TensorFlow.js ו־COCO-SSD מ־jsDelivr) |
| assetlinks | **קיים** — בקובץ החי `swissystem7.github.io/.well-known/assetlinks.json` יש רשומה ל־`com.swissystem.trainerhub` עם טביעת מפתח ההעלאה המשותף (`95:A9:71:14:…:E3:CB`), אחת מ־12 רשומות (נבדק 2.1.2027). הערה מ־`docs/play-release.md`: בהעלאה הראשונה מפעילים Play App Signing, ואז מעדכנים את הרשומה לטביעה של Play מ־App integrity |
| AAB | **לא נמצא** — אין קובץ AAB בריפו או בתיקיית חזרת הבנייה במכונה הזו (נבדק היום). הבנייה מתועדת ב־`scripts/build-twa.md` כצעד שמריצים בסביבת הבנייה |
| סוויטת בדיקות | `npm test` (node --test) — **2,303 בדיקות, 2,302 עוברות, 0 נכשלות** (אחת מדולגת) על master נקי (נמדד היום) |

## מה שנשאר לבעלים

1. **בניית ה־AAB וההגשה** — בניית ה־bundle מה־twa-manifest לפי `scripts/build-twa.md`, 12 בודקי הטסט הסגור וההגשה ב־Play Console הם פעולות בעלים, לפי `docs/play-submission.md` וחמשת הצעדים ב־`docs/play-release.md`.
2. **Play App Signing והטביעה** — בהעלאה הראשונה: הפעלת החתימה ועדכון רשומת ה־assetlinks לטביעת ה־SHA-256 מ־App integrity, דרך ריפו השורש. **נדרש מאבירן** — לא הומצאה ולא שונתה שום טביעה במסמך הזה.
3. **אישורי מסמך ההגשה** — קבוצת הגיל 18+ ונקודת התשלום החוץ־אפליקטיבי על מסלול המאמן (₪59) מסומנים ב־`docs/play-submission.md` כפריטי בעלים.
4. העלאת `appVersionCode` בכל עדכון אחרי ההעלאה הראשונה.
