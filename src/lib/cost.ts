export type Price = {
  /** US dollars per million tokens. */
  inputPerMillion: number;
  outputPerMillion: number;
  /** US dollars per thousand web searches. */
  perThousandSearches: number;
};

export type Usage = { tokensIn: number; tokensOut: number; searches: number };

/** The database keeps six decimals, a ten-thousandth of a cent. */
const PRECISION = 1_000_000;

export function costUsd(usage: Usage, price: Price): number {
  const exact =
    (usage.tokensIn * price.inputPerMillion + usage.tokensOut * price.outputPerMillion) / 1e6 +
    (usage.searches * price.perThousandSearches) / 1e3;
  return Math.round(exact * PRECISION) / PRECISION;
}
