// Frame previews for compilation exercises (prototype for a product decision).
//
// 47 library items are compilations: sets or combos of several movements.
// No single owned clip demonstrates such an item, so their cards show
// "coming soon". For 43 of them, an owned clip does demonstrate ONE of
// the item's component movements; a single still frame from that clip is
// extracted to assets/frames/<exerciseId>.jpg and shown on the card with
// an honest label: it is a still from a related clip, not a video of the
// item. The 4 compilations with no identifiable/available component clip
// are NOT in this map and keep the plain coming-soon face:
//   ig-DeQzQzyNg8P (8 outdoor exercises — no components named, no steps)
//   ig-DclaHnEtQtJ (8 exercises with a purple band — no components named)
//   ig-Dcv4lAKitq9 (ACL band set — side leg raises have no owned clip)
//   ig-Ddt0bQRsEQe (prone Y/T/W mobility — no owned clip shows it)
//
// Every source clip is an owned original (videos/originals-catalog.json)
// that is available and not withheld. Frames were extracted with ffmpeg
// at 40% of the clip duration and visually verified against the movement.
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.THFramePreviews = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var PREVIEWS = {
    'ig-DVvjbFwkhpk': { frame: 'assets/frames/ig-DVvjbFwkhpk.jpg', clipId: 'metaai-06-02', clipName: 'סקוואט בלי כאבי ברכיים', movement: 'סקוואט עמוק' },
    'ig-Dart5bjomQ5': { frame: 'assets/frames/ig-Dart5bjomQ5.jpg', clipId: 'metaai-05-07', clipName: 'מטפס הרים', movement: 'מטפס הרים' },
    'ig-Db-6LUKoluR': { frame: 'assets/frames/ig-Db-6LUKoluR.jpg', clipId: 'metaai-e04-11', clipName: 'רוסי טוויסט', movement: 'טוויסט רוסי' },
    'ig-Db_0bHxi0vk': { frame: 'assets/frames/ig-Db_0bHxi0vk.jpg', clipId: 'metaai-e02-11', clipName: 'לחיצת חזה', movement: 'לחיצת חזה' },
    'ig-Db_prUBsVP_': { frame: 'assets/frames/ig-Db_prUBsVP_.jpg', clipId: 'metaai-e03-01', clipName: 'דדליפט רומני', movement: 'דדליפט רומני' },
    'ig-Dbn7nvntdhB': { frame: 'assets/frames/ig-Dbn7nvntdhB.jpg', clipId: 'metaai-e03-05', clipName: 'סופרמן', movement: 'סופרמן' },
    'ig-Dc-20XLhaO2': { frame: 'assets/frames/ig-Dc-20XLhaO2.jpg', clipId: 'metaai-05-07', clipName: 'מטפס הרים', movement: 'מטפס הרים' },
    'ig-DcBdCyrRDDq': { frame: 'assets/frames/ig-DcBdCyrRDDq.jpg', clipId: 'metaai-e01-02', clipName: 'הרחקת כתף', movement: 'הרחקת כתף' },
    'ig-DceCjqNtz9d': { frame: 'assets/frames/ig-DceCjqNtz9d.jpg', clipId: 'metaai-05-01', clipName: 'פלאנק על האמות', movement: 'פלאנק על האמות' },
    'ig-DcxqrUuM1xB': { frame: 'assets/frames/ig-DcxqrUuM1xB.jpg', clipId: 'metaai-e03-05', clipName: 'סופרמן', movement: 'סופרמן' },
    'ig-DdAofnSsWdO': { frame: 'assets/frames/ig-DdAofnSsWdO.jpg', clipId: 'metaai-05-g13', clipName: 'אימון הבטן של רונאלדו: וי-אפ, כפיפות בטן והרמת רג', movement: 'וי-אפ' },
    'ig-DdKNMkQTnA6': { frame: 'assets/frames/ig-DdKNMkQTnA6.jpg', clipId: 'metaai-e04-05', clipName: 'הרמת רגליים לבטן תחתונה', movement: 'הרמת רגליים' },
    'ig-DdbhN0kxQG8': { frame: 'assets/frames/ig-DdbhN0kxQG8.jpg', clipId: 'metaai-03-g48', clipName: 'משיכת מגבת בשכיבה על הבטן', movement: 'משיכה בשכיבה על הבטן' },
    'ig-De-B03DRTf9': { frame: 'assets/frames/ig-De-B03DRTf9.jpg', clipId: 'metaai-05-g06', clipName: 'V-אפ עם העברת כדורגל', movement: 'וי-אפ עם כדור' },
    'ig-De1E2tzI1WY': { frame: 'assets/frames/ig-De1E2tzI1WY.jpg', clipId: 'metaai-06-02', clipName: 'סקוואט בלי כאבי ברכיים', movement: 'סקוואט עמוק' },
    'ig-De2ZKEaKxYf': { frame: 'assets/frames/ig-De2ZKEaKxYf.jpg', clipId: 'metaai-05-05', clipName: 'פלאנק עם נגיעת כתף', movement: 'פלאנק עם נגיעת כתף' },
    'ig-De3E0IcqzLH': { frame: 'assets/frames/ig-De3E0IcqzLH.jpg', clipId: 'metaai-e02-05', clipName: 'פרפר בחזה', movement: 'פרפר חזה' },
    'ig-De4nsvDTBkL': { frame: 'assets/frames/ig-De4nsvDTBkL.jpg', clipId: 'metaai-06-02', clipName: 'סקוואט בלי כאבי ברכיים', movement: 'סקוואט במשקל גוף' },
    'ig-De4yvaCxfZT': { frame: 'assets/frames/ig-De4yvaCxfZT.jpg', clipId: 'metaai-e02-02', clipName: 'שכיבת סמיכה רגילה', movement: 'שכיבת סמיכה' },
    'ig-DeAAHz3zTcx': { frame: 'assets/frames/ig-DeAAHz3zTcx.jpg', clipId: 'metaai-e02-02', clipName: 'שכיבת סמיכה רגילה', movement: 'שכיבת סמיכה' },
    'ig-DeAGCs_sc-e': { frame: 'assets/frames/ig-DeAGCs_sc-e.jpg', clipId: 'metaai-e03-13', clipName: 'חתול פרה', movement: 'חתול-פרה' },
    'ig-DeLmr2qt1Du': { frame: 'assets/frames/ig-DeLmr2qt1Du.jpg', clipId: 'metaai-e04-11', clipName: 'רוסי טוויסט', movement: 'טוויסט רוסי' },
    'ig-Deemlz3juAA': { frame: 'assets/frames/ig-Deemlz3juAA.jpg', clipId: 'metaai-08-g04', clipName: 'מתיחת כופפי ירך בברך', movement: 'מתיחת כופפי ירך' },
    'ig-DeglA_wt3Sv': { frame: 'assets/frames/ig-DeglA_wt3Sv.jpg', clipId: 'metaai-e04-05', clipName: 'הרמת רגליים לבטן תחתונה', movement: 'הרמת רגליים' },
    'ig-DekhvfkoCfN': { frame: 'assets/frames/ig-DekhvfkoCfN.jpg', clipId: 'metaai-07-01', clipName: 'אינטרוול ברך גבוהה במקום', movement: 'ברך גבוהה במקום' },
    'ig-DeoNSIcsWia': { frame: 'assets/frames/ig-DeoNSIcsWia.jpg', clipId: 'metaai-e04-05', clipName: 'הרמת רגליים לבטן תחתונה', movement: 'הרמת רגליים' },
    'ig-DetoBxqRI6O': { frame: 'assets/frames/ig-DetoBxqRI6O.jpg', clipId: 'metaai-e04-03', clipName: 'כפיפות בטן בבית', movement: 'כפיפות בטן' },
    'ig-DeuHcU9o8A1': { frame: 'assets/frames/ig-DeuHcU9o8A1.jpg', clipId: 'metaai-e04-04', clipName: 'גשר אגן', movement: 'גשר אגן' },
    'ig-DeuTsX3xdUf': { frame: 'assets/frames/ig-DeuTsX3xdUf.jpg', clipId: 'metaai-05-g88', clipName: 'פלאנק עם העברת כדור טניס', movement: 'פלאנק עם העברת כדור' },
    'ig-DeziUrQNeiZ': { frame: 'assets/frames/ig-DeziUrQNeiZ.jpg', clipId: 'metaai-04-04', clipName: 'חתירה בעמידה עם גומייה', movement: 'חתירה עם גומייה' },
    'ig-DfAVEWdsnKg': { frame: 'assets/frames/ig-DfAVEWdsnKg.jpg', clipId: 'metaai-e02-02', clipName: 'שכיבת סמיכה רגילה', movement: 'שכיבת סמיכה' },
    'ig-DfB3oKkB-Vu': { frame: 'assets/frames/ig-DfB3oKkB-Vu.jpg', clipId: 'metaai-e04-03', clipName: 'כפיפות בטן בבית', movement: 'כפיפות בטן' },
    'ig-DfBRl7Ksmyt': { frame: 'assets/frames/ig-DfBRl7Ksmyt.jpg', clipId: 'metaai-06-02', clipName: 'סקוואט בלי כאבי ברכיים', movement: 'סקוואט במשקל גוף' },
    'ig-DfBp7o0sv18': { frame: 'assets/frames/ig-DfBp7o0sv18.jpg', clipId: 'metaai-05-05-06', clipName: 'פלאנק הורדת אגן', movement: 'פלאנק צדדי — הורדת אגן' },
    'ig-DfCCPegA5tj': { frame: 'assets/frames/ig-DfCCPegA5tj.jpg', clipId: 'metaai-e04-03', clipName: 'כפיפות בטן בבית', movement: 'כפיפות בטן' },
    'ig-DfCmQ2uOLpM': { frame: 'assets/frames/ig-DfCmQ2uOLpM.jpg', clipId: 'metaai-e04-03', clipName: 'כפיפות בטן בבית', movement: 'כפיפות בטן' },
    'ig-DfCxqpMDrS6': { frame: 'assets/frames/ig-DfCxqpMDrS6.jpg', clipId: 'metaai-05-g59', clipName: 'כפיפות בטן בישיבה: הרמת ברכיים לחזה ועליות בטן', movement: 'כפיפות בטן בישיבה — ברכיים לחזה' },
    'ig-DfDEp8PRL3f': { frame: 'assets/frames/ig-DfDEp8PRL3f.jpg', clipId: 'metaai-05-05', clipName: 'פלאנק עם נגיעת כתף', movement: 'פלאנק עם נגיעת כתף' },
    'ig-DfDF7NHBZsM': { frame: 'assets/frames/ig-DfDF7NHBZsM.jpg', clipId: 'metaai-e04-03', clipName: 'כפיפות בטן בבית', movement: 'כפיפות בטן' },
    'ig-DfP_ydqR6sh': { frame: 'assets/frames/ig-DfP_ydqR6sh.jpg', clipId: 'metaai-e02-11', clipName: 'לחיצת חזה', movement: 'לחיצת חזה' },
    'ig-DfPkRhZsHhT': { frame: 'assets/frames/ig-DfPkRhZsHhT.jpg', clipId: 'metaai-05-05', clipName: 'פלאנק עם נגיעת כתף', movement: 'פלאנק עם נגיעת כתף' },
    'ig-DfQed76J_73': { frame: 'assets/frames/ig-DfQed76J_73.jpg', clipId: 'metaai-07-01', clipName: 'אינטרוול ברך גבוהה במקום', movement: 'ברך גבוהה במקום' },
    'ig-DfShsyuRDCW': { frame: 'assets/frames/ig-DfShsyuRDCW.jpg', clipId: 'metaai-e04-05', clipName: 'הרמת רגליים לבטן תחתונה', movement: 'הרמת רגליים ישרות' }
  };

  function framePreviewFor(id) {
    if (typeof id !== 'string') return null;
    return Object.prototype.hasOwnProperty.call(PREVIEWS, id) ? PREVIEWS[id] : null;
  }

  // The label states both limits plainly: a still image, and only one
  // movement out of the set — never a video of the whole item.
  function frameLabel(preview) {
    return 'הדגמה בתמונה: פריים מתוך «' + preview.clipName + '» — ' + preview.movement + ', תנועה אחת מהסט. אין סרטון לפריט המלא.';
  }

  return { PREVIEWS: PREVIEWS, framePreviewFor: framePreviewFor, frameLabel: frameLabel };
});
