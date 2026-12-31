# בניית ה־TWA של TrainerHub ל־Play — הוראות לאבירן

החבילה מוכנה בריפו: `twa-manifest.json` (packageId ‏`com.swissystem7.trainerhub`, ‏host ‏`swissystem7.github.io`, ‏startUrl ‏`/TrainerHub/`, שם/צבעים/אייקונים מה־`manifest.webmanifest` החי). מה שנשאר זה להריץ את הבנייה על המחשב שלך ולהעלות ל־Play. **ה־keystore והבנייה לא נכנסים לריפו** — עובדים בתיקייה נפרדת.

הפקודות נבדקו מול התיעוד הרשמי של Bubblewrap CLI (‏GoogleChromeLabs/bubblewrap, ‏packages/cli/README).

## 0. הכנה

```bash
npm install -g @bubblewrap/cli
mkdir ~/trainerhub-twa && cd ~/trainerhub-twa
```

העתק לכאן את `twa-manifest.json` מהריפו. בהרצה ראשונה Bubblewrap מתקין JDK וכלי Android SDK תחת `~/.bubblewrap` ומבקש לאשר רישיונות — אשר אותם. דרישה: Node.js 18 ומעלה.

## 1. יצירת keystore (מפתח ההעלאה — פעם אחת, לשמור היטב)

```bash
keytool -genkeypair -v -keystore android.keystore -alias android -keyalg RSA -keysize 2048 -validity 10000
```

keytool ישאל סיסמה ופרטי שם — מלא ושמור את הסיסמה ב־1Password. הקובץ `android.keystore` נשאר בתיקיית העבודה הזו בלבד. איבוד שלו = תהליך איפוס מפתח העלאה מול Google, אז לגבות אותו למקום בטוח.

## 2. שליפת טביעת ה־SHA-256 של המפתח המקומי

```bash
keytool -list -v -keystore android.keystore -alias android
```

בפלט, תחת "Certificate fingerprints", השורה `SHA256:` — זו טביעת **מפתח ההעלאה**. לאיזו מטרה היא משמשת — ראה סעיף 5, זה תלוי ב־Play App Signing.

## 3. יצירת פרויקט האנדרואיד מהמניפסט המחויב

```bash
bubblewrap init --manifest=./twa-manifest.json
```

init בונה את פרויקט האנדרואיד מהערכים שב־`twa-manifest.json` ומבקש לאשר אותם. כשנשאלת על מפתח החתימה — הצבע על `./android.keystore`, ‏alias ‏`android` (בדיוק מה שרשום במניפסט תחת `signingKey`).

## 4. בנייה

```bash
bubblewrap build
```

שני פלטים בתיקיית העבודה:

- **`app-release-bundle.aab`** — זה הקובץ שמעלים ל־Play Console.
- `app-release-signed.apk` — לבדיקה על מכשיר (חתום במפתח המקומי).

לגרסאות הבאות: מעלים את `appVersionCode` ב־`twa-manifest.json`, מריצים `bubblewrap update` (מחדש את הפרויקט מהמניפסט) ואז שוב `bubblewrap build`.

## 5. הנקודה הקריטית — איזו טביעה נכנסת ל־assetlinks

ה־TWA נפתח במסך מלא רק אם הטביעה בקובץ `/.well-known/assetlinks.json` שבשורש הדומיין היא של המפתח שחתם בפועל על האפליקציה כפי שהמשתמש מקבל אותה. יש שני מצבים, **ואסור להניח באיזה מהם אתה** — בודקים ב־Console:

- **Play App Signing מופעל** (Play מציע/מפעיל אותו בהעלאה הראשונה): Google חותמת מחדש על האפליקציה במפתח שלה. הטביעה שנכנסת ל־assetlinks היא של **מפתח החתימה של Google**, לא של ה־keystore שלך. מעתיקים אותה מ־Play Console ‏← Release ← Setup ← App integrity ← ‏"Play app signing" ← ‏SHA-256 certificate fingerprint. טביעת מפתח ההעלאה במצב הזה **לא** תגרום לעותק שמותקן מ־Play להתאמת — האפליקציה תיפתח עם סרגל דפדפן.
- **Play App Signing כבוי:** האפליקציה נחתמת במפתח המקומי שלך, והטביעה היא זו מסעיף 2 (`keytool -list -v`, שורת `SHA256:`).

בשני המצבים היעד זהה: ריפו השורש `Swissystem7.github.io` ← ‏`apps/assetlinks.config.json` ← הרשומה של trainerhub ← שדה `sha256Fingerprint`, ואז `npm run build:assetlinks` ו־commit לשני הקבצים (הסבר מלא: `docs/play-release.md`). בדיקת ה־GATE שם הופכת לירוקה רק עם הטביעה האמיתית.

שתי הערות:

- `bubblewrap fingerprint generateAssetLinks` מייצר assetlinks מה־keystore המקומי — נוח לבדיקה מקומית, אבל הוא משקף את מפתח ההעלאה בלבד; אם Play App Signing מופעל, זו לא הטביעה שצריך לפרסם.
- אם רוצים שגם ה־APK שמותקן ידנית (סעיף 4) ייפתח במסך מלא במכשיר בדיקה, צריך לרשום ב־assetlinks **גם** את טביעת מפתח ההעלאה לצד זו של Google. הקונפיג בשורש תומך כרגע בטביעה אחת לאפליקציה — הרחבה לשתיים היא שינוי קטן אם תרצה אותו.

## 6. העלאה

מעלים את `app-release-bundle.aab` לפי חמשת הצעדים ב־`docs/play-release.md` (אימותים, 12 בודקים, Play App Signing, העלאה). שום דבר מהשלבים כאן לא מעלה, חותם או מפרסם מעצמו.
