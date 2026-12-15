import { DEMO_PASSWORD, demoAccounts } from "../../lib/auth/demo.ts";

export type DemoRole = keyof typeof demoAccounts;

/** Signed-in browser state per demo account, written by auth.setup.ts. */
export const storageState = (role: DemoRole) => `e2e/.auth/${role}.json`;

export { DEMO_PASSWORD, demoAccounts };
