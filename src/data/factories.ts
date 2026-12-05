import { randomUUID } from 'node:crypto';

/** Address accepted by the shop's address validator (taken from /postcode-lookup). */
export const VALID_ADDRESS = {
  street: 'Lesingel',
  house_number: '8',
  city: 'Steensel',
  state: 'Noord-Holland',
  country: 'NL',
  postal_code: '1012AB',
} as const;

export type NewUser = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  dob: string;
  phone: string;
  address: typeof VALID_ADDRESS;
};

export const uniqueId = () => `${Date.now()}${randomUUID().slice(0, 6)}`;

/** Every test gets its own customer, so tests never share state on the public demo. */
export function buildUser(overrides: Partial<NewUser> = {}): NewUser {
  return {
    first_name: 'Qa',
    last_name: 'Portfolio',
    email: `qa.portfolio.${uniqueId()}@example.com`,
    password: 'Str0ng!Passw0rd#2026',
    dob: '1990-01-01',
    phone: '123456789',
    address: VALID_ADDRESS,
    ...overrides,
  };
}

export const buildMessageText = (topic: string) =>
  `${topic} [automated portfolio test ${uniqueId()}, please ignore]`;
