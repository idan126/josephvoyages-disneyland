// The choices the site offers. Admin pricing keys rooms as "<hotel>|<room id>".
const DLH_ROOMS = [['classic', 'חדר קלאסיק'], ['deluxe', 'חדר דלוקס'], ['deluxe-family', 'דלוקס משפחתי']];
const GEN_ROOMS = [['standard', 'חדר רגיל'], ['family', 'חדר משפחתי'], ['suite', 'סוויטה']];
const HOTELS = ['Disneyland Hotel', 'Disney Hotel New York The Art of Marvel', 'Disney Newport Bay Club', 'Disney Sequoia Lodge',
  'Disney Hotel Cheyenne', 'Disney Hotel Santa Fe', 'Disney Davy Crockett Ranch'];
const UNDECIDED = 'עוד לא החלטנו, תמליצו לנו';
const roomsOf = h => (h === 'Disneyland Hotel' ? DLH_ROOMS : GEN_ROOMS);
const EXTRAS = ['ארוחה עם הנסיכות', 'Royal Banquet', 'מדריך VIP אישי', 'ספא Clarins'];
const FLIGHTS = { yes: 'כן, אשמח להצעה לטיסות', no: 'לא, רק מלון וחוויות' };
const INTENTS = { days: 'בימים הקרובים', two_weeks: 'בשבועיים הקרובים', month: 'במהלך החודש הקרוב', browsing: 'כרגע אנחנו רק בודקים אפשרויות' };
const STYLES = { premium: 'חוויה יוקרתית מלאה, בלי פשרות', balanced: 'שילוב נכון של יוקרה ותמורה', value: 'החבילה המשתלמת ביותר' };
const SCORES = { hot: 'ליד חם', warm: 'ליד פושר', cold: 'ליד קר' };
const STATUSES = { new: 'חדש', working: 'בטיפול', offer: 'נשלחה הצעה', won: 'נסגרה עסקה', lost: 'לא רלוונטי' };

function roomLabel(hotel, id) {
  if (id === 'recommend') return 'תמליצו לנו';
  const r = roomsOf(hotel).find(x => x[0] === id); return r ? r[1] : '';
}

module.exports = { DLH_ROOMS, GEN_ROOMS, HOTELS, UNDECIDED, roomsOf, roomLabel, EXTRAS, INTENTS, FLIGHTS, STYLES, SCORES, STATUSES };
