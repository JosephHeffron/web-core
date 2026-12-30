// Money is taken by a giving service, never by this site. Put its https address here (Givebutter,
// PayPal, Stripe, Tithe.ly or your own). Until then the page asks people to get in touch.
export const giving: { link: string | null; taxNote: string | null; gifts: Gift[] } = {
  link: null,
  /** Only what is true for you, such as your registration number. */
  taxNote: null,
  gifts: [
    { amount: '$25', does: 'seeds and compost for one bed' },
    { amount: '$75', does: 'tools for one new volunteer' },
    { amount: '$300', does: 'a season of Saturday classes' },
  ],
}

interface Gift {
  amount: string
  does: string
}
