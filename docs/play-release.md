# TrainerHub — שחרור ל־Play: חמשת הצעדים של אבירן

האפליקציה היא PWA ‏(manifest.webmanifest + ‏sw.js) על GitHub Pages; אין בריפו שום אריזת Android (לא Capacitor, לא Bubblewrap, לא פרויקט Gradle). האריזה ל־Play היא TWA, והיא נוצרת מחוץ לריפו. חבילת התוכן ל־Play Console כבר מוכנה ב־`docs/store/play-console-pack.md`. המסמך הזה הוא רק החוליה שבין האריזה לחשבון.

## חמשת הצעדים (כל אחד עושה אבירן בעצמו ב־Play Console)

1. **אימות זהות** — ב־Play Console, עם מסמך מזהה אישי. אין מה להעתיק מהקוד. **שאלה:** האם כבר בוצע לחשבון הזה?
2. **אימות מכשיר** — אימות טלפון/Android לפי מה שה־Console מבקש באותו רגע. אין מה להעתיק מהקוד. **שאלה:** האם כבר בוצע?
3. **12 בודקים ל־Closed test** — ‏Testing ← Closed testing: יוצרים רשימת בודקים ומדביקים את כתובות האימייל שאבירן מספק. **שאלה:** מהי רשימת האימיילים? (לא קיימת בקוד; צריך 12 לפחות.)
4. **הפעלת Play App Signing** — בהעלאת ה־AAB הראשונה ה־Console מציע להפעיל; אחרי ההפעלה מעתיקים את טביעת ה־SHA-256 מ־Release ← Setup ← App integrity ← Play app signing, ומדביקים אותה ב־`play.config.json` בשדה `sha256Fingerprint` (או במשתנה הסביבה `PLAY_SHA256_FINGERPRINT`). בלי הערך הזה `/.well-known/assetlinks.json` נשאר 404 בכוונה — המחולל `scripts/assetlinks.js` מסרב לייצר קובץ מטביעה חסרה או לא תקינה.
5. **העלאת ה־AAB** — ‏Release ← Production (או Closed testing קודם): מעלים את קובץ ה־AAB שהאריזה (Bubblewrap/PWABuilder) ייצרה. **שאלה:** שם החבילה (package name) עדיין לא נקבע — הוא לא מופיע בשום מקום בקוד. כשהוא נקבע, רושמים אותו ב־`play.config.json` בשדה `packageName` לפני שמריצים את המחולל.

## איפה קובץ ה־assetlinks חייב לשבת

Digital Asset Links נבדק מול **שורש הדומיין**: ‏`https://swissystem7.github.io/.well-known/assetlinks.json`. האתר של TrainerHub יושב בנתיב פרויקט (`/TrainerHub/`), וקובץ בתוך הריפו הזה **לא** יאומת משם. שתי אפשרויות, לבחירת אבירן:

- לפרסם את הקובץ שהמחולל מייצר בריפו של אתר־המשתמש (Swissystem7.github.io), בשורש.
- או לעבור לדומיין מותאם ל־TrainerHub — ואז הקובץ כן יכול לחיות בריפו הזה.

המחולל מוכן לשתי האפשרויות: `node scripts/assetlinks.js` מדפיס את ה־JSON, ו־`--write` כותב אותו ל־`.well-known/assetlinks.json` — רק כשההגדרה מלאה ותקינה.
