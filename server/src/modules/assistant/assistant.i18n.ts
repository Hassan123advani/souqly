import type { AssistantVoice } from '@souqly/shared';

/**
 * Reply templates for the built-in "smart" engine and action cards. Three voices: English, Roman Urdu
 * (Urdu in Latin letters, how most Pakistani users type) and Urdu script. Arabic UI falls back to English.
 */
export type Lang = AssistantVoice;

const ROMAN_URDU = /\b(kya|kia|hai|hain|hy|mera|meri|mere|mujhe|muje|kahan|kahaan|kab|kaise|kaisay|chahiye|chahye|chaiye|dikhao|batao|karo|kardo|kar do|nahi|nai|hoga|wala|wali|aaj|kitne|kitna|se kam|tak|aur|lekin|bhai|plz|krdo|krna|karna)\b/i;

/** Urdu/Arabic script → Urdu; common Roman-Urdu words → Roman Urdu; else the UI language (Arabic → English). */
export function detectLang(text: string, locale: 'en' | 'ur' | 'ar'): Lang {
  if (/[؀-ۿ]/.test(text)) return locale === 'ar' ? 'en' : 'ur';
  if (ROMAN_URDU.test(text)) return 'rur';
  return locale === 'ur' ? 'ur' : 'en';
}

type Vars = Record<string, string | number>;
type Entry = Record<Lang, string>;

const T = {
  greeting: {
    en: 'Hello! How can I help you today?',
    rur: 'Assalam-o-Alaikum! Bataiye, main aap ki kya madad karoon?',
    ur: 'السلام علیکم! بتائیے، میں آپ کی کیا مدد کروں؟',
  },
  thanks: { en: "You're welcome! Anything else?", rur: 'Koi baat nahi! Aur kuch?', ur: 'کوئی بات نہیں! اور کچھ؟' },
  notUnderstood: {
    en: "Sorry, I didn't understand that yet. I've noted your question so the Souqly team can teach me. You can try one of the suggestions, visit /help or open a ticket at /account/support.",
    rur: 'Maazrat, ye baat abhi mujhe samajh nahi aayi. Maine sawal note kar liya hai taake Souqly team mujhe sikha sake. /help dekhein ya /account/support par ticket banayein.',
    ur: 'معذرت، یہ بات ابھی سمجھ نہیں آئی۔ میں نے سوال نوٹ کر لیا ہے تاکہ ٹیم مجھے سکھا سکے۔ /help دیکھیں یا /account/support پر ٹکٹ بنائیں۔',
  },
  loginFirst: {
    en: 'Please log in first (/login) so I can see your orders.',
    rur: 'Pehle login karein (/login), phir main aap ke orders dekh sakta hoon.',
    ur: 'پہلے لاگ اِن کریں (/login)، پھر میں آپ کے آرڈر دیکھ سکتا ہوں۔',
  },
  noOrders: { en: "You don't have any orders yet.", rur: 'Aap ka abhi koi order nahi hai.', ur: 'آپ کا ابھی کوئی آرڈر نہیں ہے۔' },
  ordersHeader: { en: 'Your recent orders:', rur: 'Aap ke haal ke orders:', ur: 'آپ کے حالیہ آرڈر:' },
  orderNotFound: {
    en: "I couldn't find order {{number}} on your account. Please check the number at /account/orders.",
    rur: 'Order {{number}} aap ke account mein nahi mila. Number /account/orders par check karein.',
    ur: 'آرڈر {{number}} آپ کے اکاؤنٹ میں نہیں ملا۔ نمبر /account/orders پر چیک کریں۔',
  },
  orderLine: { en: '• {{number}} ({{store}}): {{status}}, {{total}}', rur: '• {{number}} ({{store}}): {{status}}, {{total}}', ur: '• {{number}} ({{store}}): {{status}}، {{total}}' },
  orderDetail: {
    en: 'Order {{number}} from {{store}} is {{status}}. Total {{total}}.',
    rur: 'Order {{number}} ({{store}}) abhi "{{status}}" hai. Total {{total}}.',
    ur: 'آرڈر {{number}} ({{store}}) ابھی "{{status}}" ہے۔ کل رقم {{total}}۔',
  },
  cannotCancel: {
    en: 'This order can no longer be cancelled (it is already {{status}}). After delivery you can request a return.',
    rur: 'Ye order ab cancel nahi ho sakta (ye {{status}} ho chuka hai). Delivery ke baad return request de sakte hain.',
    ur: 'یہ آرڈر اب منسوخ نہیں ہو سکتا ({{status}})۔ ڈیلیوری کے بعد واپسی کی درخواست دے سکتے ہیں۔',
  },
  pickCancel: {
    en: 'These orders can still be cancelled. Tap Confirm on the one you want to cancel:',
    rur: 'Ye orders abhi cancel ho sakte hain. Jise cancel karna hai us par Confirm dabayein:',
    ur: 'یہ آرڈر ابھی منسوخ ہو سکتے ہیں۔ جسے منسوخ کرنا ہے اس پر "تصدیق کریں" دبائیں:',
  },
  noneCancellable: { en: 'None of your orders can be cancelled right now.', rur: 'Abhi aap ka koi order cancel nahi ho sakta.', ur: 'ابھی آپ کا کوئی آرڈر منسوخ نہیں ہو سکتا۔' },
  pickReorder: { en: 'Tap Confirm to put the same items back in your cart:', rur: 'Wahi cheezen dobara cart mein daalne ke liye Confirm dabayein:', ur: 'وہی چیزیں دوبارہ کارٹ میں ڈالنے کے لیے "تصدیق کریں" دبائیں:' },
  productsFound: { en: 'Here is what I found:', rur: 'Ye cheezen mili hain:', ur: 'یہ چیزیں ملی ہیں:' },
  productsNone: {
    en: "I couldn't find matching products. Try other words, or browse /categories.",
    rur: 'Is se milti cheez nahi mili. Doosre alfaaz try karein ya /categories dekhein.',
    ur: 'اس سے ملتی چیز نہیں ملی۔ دوسرے الفاظ آزمائیں یا /categories دیکھیں۔',
  },
  sellerSummary: {
    en: 'Last 30 days for {{store}}: sales {{sales}}, {{orders}} orders, health score {{health}}/100.\nToday: {{toConfirm}} to confirm, {{toPack}} to pack, {{toShip}} to ship, {{returns}} return requests, {{lowStock}} low-stock items, {{questions}} unanswered questions.',
    rur: '{{store}} ke pichle 30 din: sales {{sales}}, {{orders}} orders, health score {{health}}/100.\nAaj ke kaam: {{toConfirm}} confirm karne hain, {{toPack}} pack, {{toShip}} ship, {{returns}} return requests, {{lowStock}} cheezen kam stock, {{questions}} sawalon ka jawab baqi.',
    ur: '{{store}} کے پچھلے 30 دن: سیلز {{sales}}، {{orders}} آرڈر، ہیلتھ اسکور {{health}}/100۔\nآج: {{toConfirm}} کنفرم، {{toPack}} پیک، {{toShip}} شپ، {{returns}} واپسی، {{lowStock}} کم اسٹاک، {{questions}} سوال باقی۔',
  },
  lowStockHeader: { en: 'Running low:', rur: 'Ye cheezen khatam ho rahi hain:', ur: 'یہ چیزیں ختم ہو رہی ہیں:' },
  lowStockNone: { en: 'Good news: nothing is running low.', rur: 'Achhi khabar: koi cheez kam stock mein nahi.', ur: 'اچھی خبر: کوئی چیز کم اسٹاک میں نہیں۔' },
  lowStockLine: { en: '• {{title}}: {{available}} left', rur: '• {{title}}: {{available}} baqi', ur: '• {{title}}: {{available}} باقی' },
  storeOrdersCounts: {
    en: 'Orders: {{placed}} new, {{confirmed}} confirmed, {{packed}} packed, {{shipped}} shipped.',
    rur: 'Orders: {{placed}} naye, {{confirmed}} confirmed, {{packed}} packed, {{shipped}} shipped.',
    ur: 'آرڈر: {{placed}} نئے، {{confirmed}} کنفرم، {{packed}} پیک، {{shipped}} شپ۔',
  },
  confirmOffer: {
    en: '{{count}} new orders are waiting. I can confirm them all at once:',
    rur: '{{count}} naye orders intezar mein hain. Main sab ek saath confirm kar sakta hoon:',
    ur: '{{count}} نئے آرڈر انتظار میں ہیں۔ میں سب ایک ساتھ کنفرم کر سکتا ہوں:',
  },
  packOffer: {
    en: '{{count}} confirmed orders can be marked packed:',
    rur: '{{count}} confirmed orders ko packed mark kar sakta hoon:',
    ur: '{{count}} کنفرم آرڈر پیک مارک ہو سکتے ہیں:',
  },
  nothingToConfirm: { en: 'No new orders waiting for confirmation.', rur: 'Koi naya order confirm karne ke liye nahi.', ur: 'کوئی نیا آرڈر کنفرم کرنے کے لیے نہیں۔' },
  nothingToPack: { en: 'No confirmed orders waiting to be packed.', rur: 'Koi confirmed order pack karne ke liye nahi.', ur: 'کوئی کنفرم آرڈر پیک کرنے کے لیے نہیں۔' },
  adminOverview: {
    en: 'Waiting: {{stores}} stores and {{products}} products to review, {{tickets}} open tickets, {{reports}} reports.\nLast 24h: {{orders24}} orders, GMV {{gmv24}}. Last 30 days: {{orders30}} orders, GMV {{gmv30}}.',
    rur: 'Intezar mein: {{stores}} stores aur {{products}} products review ke liye, {{tickets}} tickets, {{reports}} reports.\nPichle 24 ghante: {{orders24}} orders, GMV {{gmv24}}. 30 din: {{orders30}} orders, GMV {{gmv30}}.',
    ur: 'انتظار میں: {{stores}} اسٹور اور {{products}} پروڈکٹس ریویو کے لیے، {{tickets}} ٹکٹ، {{reports}} رپورٹس۔\nپچھلے 24 گھنٹے: {{orders24}} آرڈر، GMV {{gmv24}}۔ 30 دن: {{orders30}} آرڈر، GMV {{gmv30}}۔',
  },
  approveOffer: {
    en: 'Check each one, then tap Confirm to approve (rejections need a reason, do those in the admin panel):',
    rur: 'Har ek check karein, phir approve ke liye Confirm dabayein (reject ke liye wajah chahiye, wo admin panel se karein):',
    ur: 'ہر ایک چیک کریں، پھر منظوری کے لیے "تصدیق کریں" دبائیں (مسترد کرنے کی وجہ ایڈمن پینل میں لکھیں):',
  },
  nothingPending: { en: 'Nothing is waiting for review. 🎉', rur: 'Review ke liye kuch nahi ruka. 🎉', ur: 'ریویو کے لیے کچھ نہیں رکا۔ 🎉' },
  storesFound: { en: 'Stores I found:', rur: 'Ye stores mile:', ur: 'یہ اسٹور ملے:' },
  storesNone: { en: 'No store matches "{{name}}".', rur: '"{{name}}" naam ka koi store nahi mila.', ur: '"{{name}}" نام کا کوئی اسٹور نہیں ملا۔' },
  storeLine: { en: '• {{name}}: {{status}}', rur: '• {{name}}: {{status}}', ur: '• {{name}}: {{status}}' },

  // ---- action cards ----
  actCancelTitle: { en: 'Cancel order {{number}}', rur: 'Order {{number}} cancel karein', ur: 'آرڈر {{number}} منسوخ کریں' },
  actCancelDetail: { en: '{{items}} · {{total}}', rur: '{{items}} · {{total}}', ur: '{{items}} · {{total}}' },
  actReorderTitle: { en: 'Order {{number}} again', rur: 'Order {{number}} dobara mangwayein', ur: 'آرڈر {{number}} دوبارہ منگوائیں' },
  actConfirmTitle: { en: 'Confirm {{count}} new orders', rur: '{{count}} naye orders confirm karein', ur: '{{count}} نئے آرڈر کنفرم کریں' },
  actPackTitle: { en: 'Mark {{count}} orders as packed', rur: '{{count}} orders packed mark karein', ur: '{{count}} آرڈر پیک مارک کریں' },
  actApproveStoreTitle: { en: 'Approve store "{{name}}"', rur: 'Store "{{name}}" approve karein', ur: 'اسٹور "{{name}}" منظور کریں' },
  actApproveProductTitle: { en: 'Approve product "{{name}}"', rur: 'Product "{{name}}" approve karein', ur: 'پروڈکٹ "{{name}}" منظور کریں' },

  // ---- action results ----
  doneCancel: { en: 'Done. Order {{number}} is cancelled.', rur: 'Ho gaya. Order {{number}} cancel kar diya.', ur: 'ہو گیا۔ آرڈر {{number}} منسوخ کر دیا گیا۔' },
  doneReorder: { en: 'Done. The items are in your cart.', rur: 'Ho gaya. Cheezen aap ke cart mein hain.', ur: 'ہو گیا۔ چیزیں آپ کے کارٹ میں ہیں۔' },
  doneBulk: { en: 'Done. {{updated}} of {{total}} orders updated.', rur: 'Ho gaya. {{total}} mein se {{updated}} orders update ho gaye.', ur: 'ہو گیا۔ {{total}} میں سے {{updated}} آرڈر اپڈیٹ ہو گئے۔' },
  doneApprove: { en: 'Done. "{{name}}" is approved and live.', rur: 'Ho gaya. "{{name}}" approve ho kar live hai.', ur: 'ہو گیا۔ "{{name}}" منظور ہو کر لائیو ہے۔' },
} satisfies Record<string, Entry>;

export type TKey = keyof typeof T;

export function tr(lang: Lang, key: TKey, vars: Vars = {}): string {
  return T[key][lang].replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(vars[k] ?? ''));
}

/** Order status words in each voice. */
const STATUS: Record<string, Entry> = {
  pending_payment: { en: 'awaiting payment', rur: 'payment ka intezar', ur: 'ادائیگی کا انتظار' },
  placed: { en: 'placed', rur: 'place ho gaya', ur: 'موصول' },
  confirmed: { en: 'confirmed', rur: 'confirm ho gaya', ur: 'کنفرم' },
  packed: { en: 'packed', rur: 'pack ho gaya', ur: 'پیک' },
  shipped: { en: 'shipped', rur: 'ship ho gaya', ur: 'روانہ' },
  out_for_delivery: { en: 'out for delivery', rur: 'delivery ke liye nikal gaya', ur: 'ڈیلیوری کے لیے روانہ' },
  delivered: { en: 'delivered', rur: 'deliver ho gaya', ur: 'ڈیلیور' },
  cancelled: { en: 'cancelled', rur: 'cancel', ur: 'منسوخ' },
  returned: { en: 'returned', rur: 'wapas', ur: 'واپس' },
  pending: { en: 'pending review', rur: 'review mein', ur: 'ریویو میں' },
  approved: { en: 'approved', rur: 'approved', ur: 'منظور' },
  rejected: { en: 'rejected', rur: 'rejected', ur: 'مسترد' },
  suspended: { en: 'suspended', rur: 'suspended', ur: 'معطل' },
};
export const statusWord = (lang: Lang, s: string) => STATUS[s]?.[lang] ?? s.replace(/_/g, ' ');

export const rs = (minor: number) => `Rs ${Math.round(minor / 100).toLocaleString('en-PK')}`;
