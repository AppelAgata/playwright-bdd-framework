/** "$14.15" -> 14.15 */
export const money = (text: string): number => Number(text.replace(/[^0-9.]/g, ''));

/**
 * Largest accepted difference between an amount and our own calculation of it.
 * The shop rounds the eco discount and the total separately, so they can be a cent apart (BUG-005).
 */
export const ONE_CENT = 0.01 + 1e-9;
