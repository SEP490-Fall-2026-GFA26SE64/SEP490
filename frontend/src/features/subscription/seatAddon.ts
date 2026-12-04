import type { Plan } from './subscriptionApi'

/** `amountVnd` is the server price of the desired seats at the next same-plan renewal. */
export type RenewalAddon = { planId: string; seats: number; amountVnd: number }

/** Renewal add-on for a plan: same-plan renewals keep the additional seats at the server-quoted price; other plans reset them. */
export function renewalAddon(plan: Plan, addon?: RenewalAddon): { seats: number; amountVnd: number } | null {
  if (!addon) return null
  return addon.planId === plan.planId && addon.seats > 0 ? { seats: addon.seats, amountVnd: addon.amountVnd } : { seats: 0, amountVnd: 0 }
}
