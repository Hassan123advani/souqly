import { DEFAULT_RETURN_DAYS, PLANS, PLATFORM_COMMISSION_BPS, type KnowledgeAudience } from '@souqly/shared';
import { AssistantKnowledge } from '../modules/assistant/assistant.model';

const rs = (minor: number) => `Rs ${(minor / 100).toLocaleString('en-PK')}`;
const commissionPct = PLATFORM_COMMISSION_BPS / 100;

/** Starter answers for the Souqly Assistant. Admins edit or extend them at /admin/assistant. */
const STARTER: { question: string; answer: string; audience: KnowledgeAudience }[] = [
  {
    question: 'How do returns work and how many days do I have?',
    answer: `Most items can be returned within ${DEFAULT_RETURN_DAYS} days of delivery (some products show their own return policy on the product page). Open /account/orders, choose the order and tap "Return". Track the request at /account/returns. The refund is issued after the seller receives and checks the item.`,
    audience: 'buyer',
  },
  {
    question: 'Is cash on delivery available? What payment methods can I use?',
    answer: 'Yes. Cash on delivery (COD) is available on products that show the COD badge. Other methods (JazzCash, EasyPaisa, card) appear at checkout when they are switched on. Your Souqly wallet balance, coins and vouchers can also reduce the price at checkout.',
    audience: 'buyer',
  },
  {
    question: 'How can I track my order?',
    answer: 'Open /account/orders and tap the order to see every step (placed, confirmed, packed, shipped, out for delivery, delivered). When a rider is on the way you can see live tracking on the same page. You also get notifications at each step.',
    audience: 'buyer',
  },
  {
    question: 'Can I cancel my order?',
    answer: 'You can cancel an order yourself until the seller starts packing it: open the order in /account/orders and tap "Cancel". After that, message the seller from the order page or open a support ticket at /account/support.',
    audience: 'buyer',
  },
  {
    question: 'Why do I see several orders after one checkout?',
    answer: 'Souqly is a marketplace with many shops. If your cart has items from different stores, each store gets its own order and ships separately, so you may get more than one delivery.',
    audience: 'buyer',
  },
  {
    question: 'How do I contact a seller or get help?',
    answer: 'Use the "Chat" button on a product or store page to message the seller (/chat). For problems with an order, payment or your account, open a support ticket at /account/support. The help centre is at /help.',
    audience: 'all',
  },
  {
    question: 'How do I start selling on Souqly?',
    answer: 'Go to /sell and tap "Start selling". The wizard asks for your store name, categories, pickup address, contact and payout details. After a quick review your store goes live and you manage it from the Seller Center (/seller).',
    audience: 'all',
  },
  {
    question: 'What does it cost to sell on Souqly? Commission and plans',
    answer: `Souqly charges a flat ${commissionPct}% commission on delivered orders. Plans: ${PLANS.free.name} (${rs(PLANS.free.priceMinor)}/month, up to ${PLANS.free.limits.products} products), ${PLANS.pro.name} (${rs(PLANS.pro.priceMinor)}/month, up to ${PLANS.pro.limits.products} products, POS, bulk upload, advanced analytics) and ${PLANS.premium.name} (${rs(PLANS.premium.priceMinor)}/month, unlimited products, priority support). See /seller/billing/plans.`,
    audience: 'seller',
  },
  {
    question: 'How do I add a product?',
    answer: 'In the Seller Center open /seller/products and tap "Add product". Add a clear title, photos, category, price, stock and variants (size/colour), then publish. New products are reviewed before they go live. To add many at once use CSV upload at /seller/products/bulk (Pro plan).',
    audience: 'seller',
  },
  {
    question: 'How do I process a new order?',
    answer: 'Open /seller/orders. Confirm the order, pack it, print the invoice/label from the order page, then mark it shipped or assign one of your riders (/seller/riders). Buyers are notified at every step. Ship quickly to keep your store health score high.',
    audience: 'seller',
  },
  {
    question: 'When do I get paid?',
    answer: `Money from delivered orders (minus the ${commissionPct}% commission and your monthly plan fee) is settled through your monthly billing statement. See your invoices, commissions and payouts at /seller/billing.`,
    audience: 'seller',
  },
];

export async function seedAssistantKnowledge(): Promise<number> {
  let created = 0;
  for (const k of STARTER) {
    const r = await AssistantKnowledge.updateOne({ question: k.question }, { $setOnInsert: { ...k, active: true, hits: 0 } }, { upsert: true });
    created += r.upsertedCount;
  }
  return created;
}
