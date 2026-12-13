import Stripe from "stripe";

/** Made up for tests. They open nothing. */
export const TEST_SECRETS = { secretKey: "sk_test_" + "x", webhookSecret: "whsec_" + "test" };

let count = 0;

/** A Stripe event with a real signature made with the test secret. */
export function signed(type: string, object: unknown, secret = TEST_SECRETS.webhookSecret) {
  count += 1;
  const body = JSON.stringify({ id: `evt_${count}`, object: "event", type, data: { object } });
  const signature = new Stripe(TEST_SECRETS.secretKey).webhooks.generateTestHeaderString({
    payload: body,
    secret,
  });
  return { body, signature };
}
