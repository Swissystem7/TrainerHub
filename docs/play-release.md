# TrainerHub — שחרור ל־Play: חמשת הצעדים של אבירן

האפליקציה היא PWA ‏(manifest.webmanifest + ‏sw.js) על GitHub Pages; אין בריפו שום אריזת Android (לא Capacitor, לא Bubblewrap, לא פרויקט Gradle). האריזה ל־Play היא TWA, והיא נוצרת מחוץ לריפו. חבילת התוכן ל־Play Console כבר מוכנה ב־`docs/store/play-console-pack.md`. המסמך הזה הוא רק החוליה שבין האריזה לחשבון.

## חמשת הצעדים (כל אחד עושה אבירן בעצמו ב־Play Console)

1. **אימות זהות** — ב־Play Console, עם מסמך מזהה אישי. אין מה להעתיק מהקוד. **שאלה:** האם כבר בוצע לחשבון הזה?
2. **אימות מכשיר** — אימות טלפון/Android לפי מה שה־Console מבקש באותו רגע. אין מה להעתיק מהקוד. **שאלה:** האם כבר בוצע?
3. **12 בודקים ל־Closed test** — ‏Testing ← Closed testing: יוצרים רשימת בודקים ומדביקים את כתובות האימייל שאבירן מספק. **שאלה:** מהי רשימת האימיילים? (לא קיימת בקוד; צריך 12 לפחות.)
4. **הפעלת Play App Signing** — בהעלאת ה־AAB הראשונה ה־Console מציע להפעיל; אחרי ההפעלה מעתיקים את טביעת ה־SHA-256 מ־Release ← Setup ← App integrity ← Play app signing, ומדביקים אותה **בריפו השורש** (Swissystem7.github.io), בקובץ `apps/assetlinks.config.json`, ברשומה של trainerhub, בשדה `sha256Fingerprint`. (העתק מקומי למסך בלבד: גם ב־`play.config.json` של TrainerHub, באותו שדה.) עד אז הרשומה pending: המחולל בשורש מדלג עליה ובדיקת ה־GATE שם נשארת אדומה — בכוונה.
5. **העלאת ה־AAB** — ‏Release ← Production (או Closed testing קודם): מעלים את קובץ ה־AAB שהאריזה (Bubblewrap/PWABuilder) ייצרה. שם החבילה נקבע: **`com.swissystem7.trainerhub`** — רשום ב־`play.config.json` וברשומת השורש.

## איפה קובץ ה־assetlinks חייב לשבת

Digital Asset Links נבדק מול **שורש הדומיין**: ‏`https://swissystem7.github.io/.well-known/assetlinks.json`. האתר של TrainerHub יושב בנתיב פרויקט (`/TrainerHub/`), וקובץ בתוך הריפו הזה **לא** יאומת משם. הקובץ חי בריפו **Swissystem7/swissystem7.github.io** ונבנה שם מקונפיג:

1. `apps/assetlinks.config.json` בריפו השורש — רשומה לכל אפליקציה (`app`, ‏`packageName`, ‏`sha256Fingerprint`). של TrainerHub כבר שם עם שם החבילה; הטביעה נכנסת לשם בצעד 4.
2. `node tools/build-assetlinks.js` שם — בונה את `.well-known/assetlinks.json` מכל הרשומות המושלמות. רשומה פגומה = שגיאה קשה, לא נכתב כלום.
3. **אפליקציה שנייה:** מוסיפים רשומה נוספת באותו קונפיג (שם חבילה + הטביעה שלה), מריצים שוב את המחולל, ועושים commit לקונפיג ולפלט יחד. קובץ אחד בשורש משרת את כל האפליקציות של הדומיין.

המחולל המקומי של TrainerHub ‏(`scripts/assetlinks.js`) נשאר כלי בדיקה/תצוגה מקדימה לאפליקציה הבודדת; המקור המחייב לאתר הוא קובץ השורש.
