export interface Act {
  n: 1 | 2 | 3
  label: string
  title: string
  /**
   * Keep to ~3 rendered lines in the panel, and no word longer than ~9
   * characters — at clamp(2.2rem, 5.6vw, 5rem) a longer one overruns the
   * container and clips off the edge.
   */
  headline: string
  /** Constrained to max-w-md so the prose column clears the rocket. */
  body: string
  /** Drives --tone-color for the eyebrow label. */
  tone: 'ember' | 'data' | 'hot'
  align: 'left' | 'right' | 'center'
}

/*
  The business is the payload; Syntra is the vehicle. Each act reports the
  state the render and the telemetry HUD are in at that scroll position
  (stacked on the pad → full stage firing → nominal on orbit), in launch
  grammar: short, factual, one named build per act.
*/
export const acts: Act[] = [
  {
    n: 1,
    label: 'Stage one · Off the ground',
    title: 'Scoped with you first',
    headline: 'Scoped with you first.',
    body:
      'A website, a full back end or anything between. We map what it needs to do and who uses it, and you see the plan and the price before work starts.',
    tone: 'ember',
    align: 'left',
  },
  {
    n: 2,
    label: 'Stage two · Full power',
    title: 'All in one place',
    headline: 'All in one place.',
    body:
      'Orders, bookings and customer details land in one system, so your whole team works from the same live record instead of retyping between apps.',
    tone: 'data',
    align: 'right',
  },
  {
    n: 3,
    label: 'Stage three · It flies itself',
    title: 'AI runs the routine',
    headline: 'AI runs the routine.',
    body:
      'Agents sort inquiries, read documents and draft replies. Your team approves what matters, every action is logged, and the code is yours.',
    tone: 'hot',
    align: 'left',
  },
]
