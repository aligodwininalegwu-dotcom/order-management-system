const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const { releaseStock } = require('./stock');

/**
 * Cancels orders that were never paid for and returns their reserved stock.
 * Without this, anyone could place many unpaid orders and tie up the stock.
 *
 * An order is expired only when it is still pending and unpaid, is older than
 * the hold time, and has no payment attempt started within the last two hours
 * (so a customer who is paying right now is never cut off).
 */
const expireStaleOrders = async (holdHours = Number(process.env.ORDER_HOLD_HOURS) || 24) => {
  const cutoff = new Date(Date.now() - holdHours * 60 * 60 * 1000);
  const recentAttempt = new Date(Date.now() - 2 * 60 * 60 * 1000);

  const candidates = await Order.find({
    status: 'pending',
    paymentStatus: { $ne: 'paid' },
    createdAt: { $lt: cutoff },
  });

  let expired = 0;
  for (const order of candidates) {
    const active = await Transaction.exists({
      order: order._id,
      status: { $in: ['pending', 'success'] },
      createdAt: { $gt: recentAttempt },
    });
    if (active) continue;

    // Claim the order atomically so concurrent sweeps cannot release its stock twice.
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, status: 'pending', paymentStatus: { $ne: 'paid' } },
      { status: 'cancelled' },
      { new: true }
    );
    if (!claimed) continue;

    await releaseStock(claimed.orderItems);
    expired += 1;
  }

  if (expired > 0) console.info(`Expired ${expired} unpaid order(s) older than ${holdHours}h and returned their stock`);
  return expired;
};

module.exports = { expireStaleOrders };
