const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cartTotalFromPlans, toPaise } = require('../utilities/checkoutPricing');
const {
  confirmCheckoutPayment,
  reconcileStaleCheckouts,
} = require('../utilities/confirmCheckout');

test('price and discount use the selected plan', () => {
  const total = cartTotalFromPlans([
    { plan: { price: 150, discount: 20 }, quantity: 2 },
    { plan: { price: 99, discount: 10 }, quantity: 1 },
  ]);

  assert.equal(toPaise(total), 32910);
});

test('sequential confirmation of the same checkout emits one duplicate and one booking update', async () => {
  const order = { user: 'anon', bookingIds: ['booking1'], status: 'pending' };
  const events = [];
  const payments = [];
  const updates = [];
  const deps = {
    CheckoutOrder: {
      findOne: async () => order,
      updateOne: async (_query, data) => Object.assign(order, data.$set),
    },
    Payment: {
      findOne: async () => payments[0],
      create: async payment => payments.push(payment),
    },
    PaymentEvent: {
      create: async event => events.push(event),
    },
    Booking: {
      updateMany: async (_query, data) => updates.push(data.$set),
    },
    runTransaction: async operation => operation(null),
  };
  const input = {
    requestUserId: 'anon',
    razorpayOrderId: 'order1',
    razorpayPaymentId: 'payment1',
  };

  assert.equal((await confirmCheckoutPayment(deps, input)).duplicate, false);
  assert.equal((await confirmCheckoutPayment(deps, input)).duplicate, true);
  assert.equal(payments.length, 1);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].status, 'confirmed');
  assert.equal(events.filter(event => event.kind === 'duplicate').length, 1);
});

test('reconciliation skips a paid order without a payment id', async () => {
  const deps = {
    CheckoutOrder: {
      find: async () => [{ razorpayOrderId: 'order2' }],
    },
    fetchOrder: async () => ({ status: 'paid' }),
    fetchPayments: async () => ({ items: [] }),
  };

  const results = await reconcileStaleCheckouts(deps);

  assert.equal(results[0].action, 'skipped');
});
