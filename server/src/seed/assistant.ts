import { DEFAULT_RETURN_DAYS, PLANS, PLATFORM_COMMISSION_BPS, type KnowledgeAudience, type KnowledgeTopic } from '@souqly/shared';
import { AssistantKnowledge } from '../modules/assistant/assistant.model';
import { getSetting, setSetting } from '../modules/settings/settings.service';

const rs = (minor: number) => `Rs ${(minor / 100).toLocaleString('en-PK')}`;
const commissionPct = PLATFORM_COMMISSION_BPS / 100;

type Starter = { question: string; answer: string; audience: KnowledgeAudience; topic: KnowledgeTopic };

/**
 * Starter answers for the Souqly Assistant and the Help Center (/help). Admins edit or extend them at
 * /admin/assistant. Bump STARTER_VERSION when adding entries so existing databases receive the new ones.
 */
export const STARTER_VERSION = 2;
const STARTER: Starter[] = [
  // ---- orders ----
  {
    topic: 'orders',
    audience: 'buyer',
    question: 'How can I track my order?',
    answer: 'Open /account/orders and tap the order to see every step (placed, confirmed, packed, shipped, out for delivery, delivered). When a rider is on the way you can see live tracking on the same page. You also get notifications at each step.',
  },
  {
    topic: 'orders',
    audience: 'buyer',
    question: 'Can I cancel my order?',
    answer: 'You can cancel an order yourself until the seller starts packing it: open the order in /account/orders and tap "Cancel" (or ask the assistant "cancel my order"). After that, message the seller from the order page or open a support ticket at /account/support.',
  },
  {
    topic: 'orders',
    audience: 'buyer',
    question: 'Why do I see several orders after one checkout?',
    answer: 'Souqly is a marketplace with many shops. If your cart has items from different stores, each store gets its own order and ships separately, so you may get more than one delivery.',
  },
  {
    topic: 'orders',
    audience: 'buyer',
    question: 'Can I order the same items again?',
    answer: 'Yes. Open a delivered order in /account/orders and tap "Buy again", or ask the assistant "order again". The items go straight back into your cart.',
  },
  // ---- delivery ----
  {
    topic: 'delivery',
    audience: 'buyer',
    question: 'How long does delivery take and how much does it cost?',
    answer: 'Every product page shows the expected delivery dates for your city and the delivery fee before you buy ("Deliver to" box). Many products have free shipping. You can change your city or address at checkout or in /account/addresses.',
  },
  {
    topic: 'delivery',
    audience: 'buyer',
    question: 'What is the delivery code (OTP) for?',
    answer: 'For some deliveries the rider asks for a short code shown on your order page. Share it only when you have received your parcel: it proves the order reached you.',
  },
  // ---- returns ----
  {
    topic: 'returns',
    audience: 'buyer',
    question: 'How do returns work and how many days do I have?',
    answer: `Most items can be returned within ${DEFAULT_RETURN_DAYS} days of delivery (some products show their own return policy on the product page). Open /account/orders, choose the order and tap "Return". Track the request at /account/returns. The refund is issued after the seller receives and checks the item.`,
  },
  {
    topic: 'returns',
    audience: 'buyer',
    question: 'The item I received is damaged or wrong. What should I do?',
    answer: 'Take clear photos, then open the order in /account/orders and request a return with the reason "damaged" or "wrong item". If the seller does not help, open a support ticket at /account/support and our team will step in.',
  },
  // ---- payments ----
  {
    topic: 'payments',
    audience: 'buyer',
    question: 'Is cash on delivery available? What payment methods can I use?',
    answer: 'Yes. Cash on delivery (COD) is available on products that show the COD badge. Other methods (JazzCash, EasyPaisa, card) appear at checkout when they are switched on. Your Souqly wallet balance, coins and vouchers can also reduce the price at checkout.',
  },
  {
    topic: 'payments',
    audience: 'buyer',
    question: 'What are Souq Coins and how do I use them?',
    answer: 'You earn 1 coin for every Rs 100 you spend, plus coins from the daily check-in. At checkout, 100 coins = Rs 10 off (up to 20% of an order). See your balance and history at /account/coins.',
  },
  {
    topic: 'payments',
    audience: 'buyer',
    question: 'How do vouchers and gift cards work?',
    answer: 'Collect store vouchers on product and store pages, then apply them at checkout. Gift card codes are added to your Souqly wallet (/account/wallet) and can be spent on any order.',
  },
  // ---- account ----
  {
    topic: 'account',
    audience: 'all',
    question: 'How do I contact a seller or get help?',
    answer: 'Use the "Chat" button on a product or store page to message the seller (/chat). For problems with an order, payment or your account, open a support ticket at /account/support. The help centre is at /help.',
  },
  {
    topic: 'account',
    audience: 'all',
    question: 'How do I keep my account secure?',
    answer: 'Use a strong password, turn on two-step verification and check the devices that are signed in at /account/security. Souqly will never ask for your password or a one-time code by phone or chat.',
  },
  {
    topic: 'account',
    audience: 'buyer',
    question: 'How do I get alerts when a price drops?',
    answer: 'Tap "Alert me on price drop" on any product page, or save it to your wishlist (/wishlist). We notify you when the price goes down.',
  },
  {
    topic: 'account',
    audience: 'buyer',
    question: 'How do referrals work?',
    answer: 'Share your referral code from /account/referrals. When a friend signs up with it and their first order is delivered, you get money in your wallet and your friend gets coins.',
  },
  // ---- selling ----
  {
    topic: 'selling',
    audience: 'all',
    question: 'How do I start selling on Souqly?',
    answer: 'Go to /sell and tap "Start selling". The wizard asks for your store name, categories, pickup address, contact and payout details. After a quick review your store goes live and you manage it from the Seller Center (/seller).',
  },
  {
    topic: 'selling',
    audience: 'seller',
    question: 'What does it cost to sell on Souqly? Commission and plans',
    answer: `Souqly charges a flat ${commissionPct}% commission on delivered orders. Plans: ${PLANS.free.name} (${rs(PLANS.free.priceMinor)}/month, up to ${PLANS.free.limits.products} products), ${PLANS.pro.name} (${rs(PLANS.pro.priceMinor)}/month, up to ${PLANS.pro.limits.products} products, POS, bulk upload, advanced analytics) and ${PLANS.premium.name} (${rs(PLANS.premium.priceMinor)}/month, unlimited products, priority support). See /seller/billing/plans.`,
  },
  {
    topic: 'selling',
    audience: 'seller',
    question: 'How do I add a product?',
    answer: 'In the Seller Center open /seller/products and tap "Add product". Add a clear title, photos, category, price, stock and variants (size/colour), then publish. New products are reviewed before they go live. To add many at once use CSV upload at /seller/products/bulk (Pro plan).',
  },
  {
    topic: 'selling',
    audience: 'seller',
    question: 'How do I process a new order?',
    answer: 'Open /seller/orders. Confirm the order, pack it, print the invoice/label from the order page, then mark it shipped or assign one of your riders (/seller/riders). Buyers are notified at every step. Tip: ask the assistant "confirm all new orders" to do it in one tap.',
  },
  {
    topic: 'selling',
    audience: 'seller',
    question: 'When do I get paid?',
    answer: `Money from delivered orders (minus the ${commissionPct}% commission and your monthly plan fee) is settled through your monthly billing statement. See your invoices, commissions and payouts at /seller/billing.`,
  },
  {
    topic: 'selling',
    audience: 'seller',
    question: 'How can I get more sales?',
    answer: 'Use clear photos and complete details, reply to questions and chats quickly, ship on time (it raises your store health score), and run vouchers or promotions from /seller/marketing. Check /seller/analytics to see which products people view and buy.',
  },
  {
    topic: 'selling',
    audience: 'seller',
    question: 'Can my staff help run the store?',
    answer: 'Yes. Invite team members at /seller/staff and give each a role (manager, inventory, orders, marketing, cashier, rider) or a custom role, so everyone only sees what they need.',
  },
];

/** Inserts starter answers that are missing (by question) and fills `topic` on older copies. Never overwrites admin edits. */
export async function seedAssistantKnowledge(): Promise<number> {
  let created = 0;
  for (const k of STARTER) {
    const r = await AssistantKnowledge.updateOne({ question: k.question }, { $setOnInsert: { ...k, active: true, hits: 0 } }, { upsert: true });
    created += r.upsertedCount;
    if (!r.upsertedCount) await AssistantKnowledge.updateOne({ question: k.question, topic: { $exists: false } }, { $set: { topic: k.topic } });
  }
  await setSetting('assistantStarterVersion', STARTER_VERSION);
  return created;
}

/** Runs the starter sync once per STARTER_VERSION (so answers an admin deleted do not come back every boot). */
export async function syncStarterKnowledge(): Promise<void> {
  const v = (await getSetting<number>('assistantStarterVersion')) ?? 0;
  if (v < STARTER_VERSION) await seedAssistantKnowledge();
}
