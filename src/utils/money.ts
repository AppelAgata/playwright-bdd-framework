/** "$14.15" -> 14.15 */
export const money = (text: string): number => Number(text.replace(/[^0-9.]/g, ''));
