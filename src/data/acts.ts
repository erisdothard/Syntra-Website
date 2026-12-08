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
    title: 'Made to fit your business',
    headline: 'Made to fit your business.',
    body:
      'Your website, the tools your team uses and the information behind them work as one, shaped around the way you already operate.',
    tone: 'data',
    align: 'right',
  },
  {
    n: 3,
    label: 'Stage three · It flies itself',
    title: 'Busywork, handled',
    headline: 'Busywork, handled.',
    body:
      'Requests get sorted, paperwork gets filed and replies come back ready to send. Your people keep the final say on everything.',
    tone: 'hot',
    align: 'left',
  },
]
