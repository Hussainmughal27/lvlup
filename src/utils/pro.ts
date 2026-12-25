/** What is free and what is Pro. One place, so the rules are easy to change. */

/** Ready-made routines everyone can open. The rest need Pro. */
export const FREE_ROUTINE_COUNT = 6;

export type ProFeature =
  | 'routines'
  | 'plan'
  | 'theme'
  | 'font'
  | 'startPage'
  | 'icon';

export const PRO_PERKS: { title: string; sub: string }[] = [
  { title: 'Every ready-made routine', sub: 'Free includes the first 6' },
  { title: 'Build your plan', sub: 'Goal, days and calories set up for you' },
  { title: 'All themes and fonts', sub: 'Blue, Pink, Gold, Space Grotesk and Poppins' },
  { title: 'Choose your start page', sub: 'Open straight into Workout, Analytics and more' },
  { title: 'No ads', sub: 'Small ads show on the free plan' },
];
