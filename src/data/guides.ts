import { RoutePath } from '../router';
import { TrainPhoto } from '../utils/routines';

/** Short guides for Discover. Written for ATROVA, general information only. */
export type GuideCategory = 'Training' | 'Form' | 'Nutrition' | 'Recovery';

export type Block = { h: string } | { p: string } | { ul: string[] };

export interface Guide {
  id: string;
  category: GuideCategory;
  title: string;
  summary: string;
  minutes: number;
  photo: TrainPhoto;
  body: Block[];
  cta?: { label: string; path: RoutePath };
}

export const CATEGORIES: GuideCategory[] = ['Training', 'Form', 'Nutrition', 'Recovery'];

export const GUIDES: Guide[] = [
  {
    id: 'progressive-overload',
    category: 'Training',
    title: 'Progressive overload, explained',
    summary: 'The one idea behind almost every result in the gym.',
    minutes: 3,
    photo: 'push',
    body: [
      { p: 'Your body changes only when the work asks for it. Progressive overload means asking for a little more over time. Not every session, just often enough that the last month is harder than the one before.' },
      { h: 'Three ways to do more' },
      { ul: ['Add a rep to each set until you reach the top of your rep range.', 'Then add a small amount of weight and start again at the bottom of the range.', 'Or keep weight and reps the same and make each rep cleaner and slower.'] },
      { h: 'Keep it small' },
      { p: 'Two and a half kilos on a lift is plenty. Jumping too far too fast breaks form first, then progress.' },
      { h: 'Write it down' },
      { p: 'If you cannot remember last week’s numbers, you cannot beat them. ATROVA shows your previous set while you train, so beat that and move on.' },
    ],
    cta: { label: 'Start a workout', path: '/train' },
  },
  {
    id: 'weekly-sets',
    category: 'Training',
    title: 'How many sets per muscle each week',
    summary: 'A simple range that works for most people.',
    minutes: 3,
    photo: 'upper',
    body: [
      { p: 'Research on muscle growth points to a range of roughly 10 to 20 hard sets per muscle per week for most lifters. Beginners grow on fewer. Start at the low end and add only when progress slows.' },
      { h: 'How to count' },
      { ul: ['A hard set is one that ends close to failure, with 1 to 3 reps left.', 'Warm-up sets do not count.', 'Compound lifts count for the muscles they train, so a bench press counts for chest, shoulders and triceps.'] },
      { h: 'Spread it out' },
      { p: 'Training a muscle twice a week with fewer sets per day usually beats one long session. It keeps each set fresher.' },
    ],
    cta: { label: 'Build your plan', path: '/build' },
  },
  {
    id: 'how-hard',
    category: 'Training',
    title: 'How hard should a set feel?',
    summary: 'Reps in reserve, without the jargon.',
    minutes: 2,
    photo: 'pull',
    body: [
      { p: 'Most of your sets should stop with one to three reps still in the tank. That is hard enough to grow, and you can recover and train again in two days.' },
      { h: 'A quick scale' },
      { ul: ['Could do 4 or more more reps: too easy, add weight.', 'Could do 1 to 3 more: the zone to live in.', 'Could do none: failure. Use it on the last set of an exercise, and only on safe lifts like machines and dumbbells.'] },
      { p: 'Heavy squats and deadlifts are best left a rep or two short of failure. A failed rep there costs far more than it gives.' },
    ],
  },
  {
    id: 'rest-between-sets',
    category: 'Training',
    title: 'Rest between sets',
    summary: 'Longer than you think for the big lifts.',
    minutes: 2,
    photo: 'full',
    body: [
      { p: 'Rushing rest makes the next set weaker, which means less work for the same time in the gym.' },
      { ul: ['Squat, deadlift, bench, rows: 2 to 3 minutes.', 'Smaller lifts like curls and raises: 60 to 90 seconds.', 'Circuits and fat-burn routines: short rests are the point, keep them short.'] },
      { p: 'Use the rest timer in the player and use the time for a sip of water and a look at your next set, not your phone.' },
    ],
  },
  {
    id: 'warm-up',
    category: 'Training',
    title: 'A warm-up that takes five minutes',
    summary: 'Enough to feel ready, short enough to actually do.',
    minutes: 2,
    photo: 'conditioning',
    body: [
      { ul: ['2 minutes of easy movement: brisk walk, bike or skipping.', 'A few slow bodyweight reps of what you train today: squats, push-ups, hip hinges.', '2 or 3 lighter sets of your first exercise, rising to your working weight.'] },
      { p: 'Stretching a muscle for a long time before lifting can make it feel weaker. Save long stretches for after.' },
    ],
  },
  {
    id: 'squat-setup',
    category: 'Form',
    title: 'Squat setup in four steps',
    summary: 'Get the first ten seconds right and the rep follows.',
    minutes: 3,
    photo: 'legs',
    body: [
      { ul: ['Feet about shoulder width, toes turned out a little.', 'Take a big breath into your belly and tighten your midsection like you are about to be poked.', 'Sit down between your hips, not back onto your heels. Knees track in line with your toes.', 'Go as deep as you can keep your back flat, then drive the floor away.'] },
      { h: 'Common slips' },
      { ul: ['Knees caving in: push them out, lower the weight.', 'Heels lifting: try a slightly wider stance or flat shoes.', 'Hips shooting up first: slow the way up so your chest and hips rise together.'] },
    ],
  },
  {
    id: 'bench-press',
    category: 'Form',
    title: 'Bench press: shoulders first',
    summary: 'A stable upper back is the whole lift.',
    minutes: 3,
    photo: 'push',
    body: [
      { ul: ['Lie down with your eyes under the bar. Pull your shoulder blades together and down, and keep them there.', 'Feet flat on the floor, pushing back into it.', 'Grip a little wider than your shoulders, wrists stacked over elbows.', 'Lower the bar to the lower chest with control, then press up and slightly back toward the rack.'] },
      { p: 'If your shoulders hurt, check your grip width and lower the bar a bit lower on the chest before you change anything else.' },
    ],
  },
  {
    id: 'deadlift-close',
    category: 'Form',
    title: 'Deadlift: keep the bar close',
    summary: 'The bar should brush your legs the whole way.',
    minutes: 3,
    photo: 'full',
    body: [
      { ul: ['Bar over mid-foot, feet hip width.', 'Hinge back until you can grip the bar, shins nearly vertical.', 'Pull the slack out and squeeze your armpits, as if you are holding oranges there.', 'Push the floor away. When the bar passes the knees, stand tall and squeeze your glutes. Do not lean back.'] },
      { p: 'Reset on the floor between every rep. A deadlift is not a bounce.' },
    ],
  },
  {
    id: 'protein',
    category: 'Nutrition',
    title: 'Protein: how much you need',
    summary: 'A number to aim for and where to find it.',
    minutes: 3,
    photo: 'upper',
    body: [
      { p: 'If you lift and want to build or keep muscle, aim for about 1.6 to 2.2 grams of protein per kilogram of body weight a day. A 70 kg person lands at around 110 to 150 g.' },
      { h: 'Easy sources' },
      { ul: ['Eggs, chicken, fish and lean beef or mutton.', 'Daal, chana, rajma and lobia.', 'Dahi, milk, paneer and whey if you use it.'] },
      { p: 'Spread it over three or four meals instead of one big dinner. Your calorie and protein targets are in Nutrition.' },
    ],
    cta: { label: 'Open Nutrition', path: '/nutrition' },
  },
  {
    id: 'lose-fat',
    category: 'Nutrition',
    title: 'Losing fat and keeping your muscle',
    summary: 'A small deficit, high protein and heavy lifting.',
    minutes: 3,
    photo: 'conditioning',
    body: [
      { ul: ['Eat about 300 to 500 kcal under what you burn. Bigger cuts mostly cost muscle and mood.', 'Aim to lose around 0.5 to 1 percent of your body weight per week.', 'Keep protein high and keep lifting heavy. That tells your body what to keep.', 'Walk more. Steps are the easiest calories to add.'] },
      { p: 'Weight bounces by a kilo or more day to day from water and food. Judge the trend over two or three weeks, not one morning.' },
    ],
    cta: { label: 'Open Nutrition', path: '/nutrition' },
  },
  {
    id: 'gain-muscle',
    category: 'Nutrition',
    title: 'Eating to gain muscle',
    summary: 'You need a surplus, a small one.',
    minutes: 3,
    photo: 'pull',
    body: [
      { ul: ['Eat about 200 to 300 kcal above maintenance.', 'Aim to gain around 0.25 to 0.5 percent of your body weight per week. Faster than that is mostly fat.', 'Train hard and add weight or reps often. Food alone does not build muscle.'] },
      { p: 'If the scale does not move for two weeks, add a little, such as a glass of milk and a banana, and check again.' },
    ],
    cta: { label: 'Open Nutrition', path: '/nutrition' },
  },
  {
    id: 'sleep',
    category: 'Recovery',
    title: 'Sleep is part of the program',
    summary: 'The cheapest recovery tool there is.',
    minutes: 2,
    photo: 'legs',
    body: [
      { p: 'Most adults do best on 7 to 9 hours. Short sleep leaves you hungrier, weaker and slower to recover, whatever your plan says.' },
      { ul: ['Go to bed and wake up at about the same time, including weekends.', 'Stop caffeine 8 hours before bed. Tea and cola count.', 'Keep the room dark and cool, and keep the phone away from the pillow.'] },
    ],
  },
  {
    id: 'deload',
    category: 'Recovery',
    title: 'Deload: when and why',
    summary: 'A lighter week, on purpose, so the next block goes better.',
    minutes: 2,
    photo: 'full',
    body: [
      { p: 'Fatigue builds up over weeks of hard training. A deload lets it clear while you keep the habit.' },
      { h: 'Take one when' },
      { ul: ['Your weights have stalled for two or more weeks and you feel tired.', 'Joints ache and warm-ups do not help.', 'It has been 6 to 8 weeks since your last easy week.'] },
      { h: 'How' },
      { p: 'Keep the same exercises, but do about half the sets and stop well short of failure. Come back the next week and try to beat your old numbers.' },
    ],
  },
  {
    id: 'routine-that-lasts',
    category: 'Recovery',
    title: 'A routine that lasts',
    summary: 'Consistency beats the perfect plan.',
    minutes: 2,
    photo: 'upper',
    body: [
      { ul: ['Start with fewer days than you think you can do. Three solid days beat five that fall apart.', 'Pick fixed days and a fixed time, and treat them like a meeting.', 'Miss one, never two. If a day goes wrong, a 20 minute session still counts.', 'Let the streak work for you, but if you are ill, mark it as a sick day and rest.'] },
    ],
    cta: { label: 'Pick a routine', path: '/routines' },
  },
];
