// In-app legal text. It describes what the app really does today. Have a lawyer review it
// before a public launch, and update it whenever the app starts collecting anything new.

export const LEGAL_UPDATED = '11 December 2026';

export interface LegalSection {
  title: string;
  body: string[];
}

export const PRIVACY: LegalSection[] = [
  {
    title: 'The short version',
    body: [
      'Atrova keeps your data on your own phone. There is no account, no ads and no tracking, and we do not receive your workouts, food, body measurements or photos.',
    ],
  },
  {
    title: 'What the app stores on your phone',
    body: [
      'Your name, age, sex, height, weight, goal and training choices from setup.',
      'Your workouts, sets, streak, sick days and achievements.',
      'Your food log and your weight and waist entries.',
      'Your settings, including theme and your wallpaper photo if you pick one.',
      'Exercise video clips you record with the camera, if you use that feature.',
      'All of this sits in your browser or app storage on this device. It stays there until you delete it.',
    ],
  },
  {
    title: 'What we do not do',
    body: [
      'We do not run an account system, advertising or analytics in the app.',
      'We do not sell or share your personal data, because we do not have it.',
      'The camera and microphone are used only when you start a recording, and the clip is saved only on your phone.',
    ],
  },
  {
    title: 'Hosting',
    body: [
      'The app is delivered over the internet by a hosting provider. Like any website, the host can see technical details such as your IP address and the time of a request when the app loads. This is outside the app and is handled under the host\'s own policy.',
    ],
  },
  {
    title: 'Backups and your control',
    body: [
      'You can export a backup file from Profile, Settings. The file goes where you save it. We never see it.',
      'To erase everything, use Reset all data in Profile, Settings, or clear this site\'s data in your browser. If you clear browser data without a backup, the information cannot be recovered.',
    ],
  },
  {
    title: 'Health information',
    body: [
      'Body weight, measurements and food entries are personal health information. They stay on your device. If you share your phone or a backup file, you are sharing this information.',
    ],
  },
  {
    title: 'Children',
    body: ['Atrova is not made for children under 13. If you are under 18, use it with a parent or guardian.'],
  },
  {
    title: 'Changes',
    body: ['If the app starts to collect or send any data, this page will change first and the app will tell you.'],
  },
];

export const TERMS: LegalSection[] = [
  {
    title: 'Using Atrova',
    body: [
      'Atrova is a personal training log and planner. By using it you agree to these terms. If you do not agree, please do not use the app.',
    ],
  },
  {
    title: 'Your responsibility',
    body: [
      'You choose whether and how to exercise, and you do so at your own risk. Pick weights and effort that are safe for you, and stop if something feels wrong.',
    ],
  },
  {
    title: 'No guarantees',
    body: [
      'The app and its plans are provided as they are, without promises that they will suit you, give a particular result or always work without errors.',
      'To the extent the law allows, the makers of Atrova are not responsible for injury, loss or damage that comes from using the app.',
    ],
  },
  {
    title: 'Your data',
    body: ['Your data belongs to you and stays on your device. Keep your own backups. We cannot restore data that is lost from your phone.'],
  },
  {
    title: 'Content and credits',
    body: [
      'The Atrova name, mark and design belong to their owner. Exercise instructions include public domain data from Free Exercise DB.',
      'Exercise illustrations by Greg Priday (Everkinetic), https://github.com/everkinetic/data. Atrova adjusts thumbnail contrast and inverts drawings in dark mode with added brightness for thumbnails. Originals and adaptations are licensed under CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/. Some newer drawings and renders were made for Atrova with AI image tools.',
      '3D exercise animations © 2026 SportsReflector Research, https://sportsreflector.com/animations, licensed under CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Atrova cuts and resizes still frames for previews.',
      'Welcome photo by cottonbro studio, https://www.pexels.com/photo/4753987/. Cropped and displayed in black and white under the Pexels License (https://www.pexels.com/license/).',
      'Home photography under the Pexels License (https://www.pexels.com/license/). Barbell photos by Victor Freitas, https://www.pexels.com/photo/841130/ and https://www.pexels.com/photo/703012/. Kettlebells by Pixabay, https://www.pexels.com/photo/416717/.',
      'Routine covers cropped and adjusted in black and white. Pixabay (CC0, https://creativecommons.org/publicdomain/zero/1.0/) — Push Pull Legs https://www.pexels.com/photo/416754/ and Bodyweight Home https://www.pexels.com/photo/416778/.',
      'Routine covers under the Pexels License (https://www.pexels.com/license/). Leon Mart — Upper / Lower https://www.pexels.com/photo/1552108/, Full Body Starter https://www.pexels.com/photo/1552252/ and Glute Focus https://www.pexels.com/photo/1552249/. Victor Freitas — Classic 5 Day Split https://www.pexels.com/photo/949126/.',
      'Photos you add, such as a wallpaper, are your responsibility. Use only pictures you have the right to use.',
    ],
  },
  {
    title: 'Changes to these terms',
    body: ['These terms may change as the app grows. Continued use after a change means you accept the new terms.'],
  },
];

export const HEALTH: LegalSection[] = [
  {
    title: 'Not medical advice',
    body: [
      'Atrova gives general fitness and nutrition information. It is not medical advice and does not replace a doctor, physiotherapist or dietitian.',
    ],
  },
  {
    title: 'Talk to a doctor first if',
    body: [
      'You have a heart, blood pressure, joint, back or other health condition.',
      'You are pregnant or have recently given birth, are recovering from injury or surgery, or have not exercised for a long time.',
      'You feel chest pain, dizziness, shortness of breath or sharp pain while training. Stop and get medical help.',
    ],
  },
  {
    title: 'Estimates only',
    body: [
      'Calorie and protein targets, BMI and training plans are estimates from simple formulas. They do not know your full health, and real needs differ from person to person.',
      'BMI does not measure muscle or body shape. If you have, or have had, an eating disorder, please do not use calorie targets and speak to a health professional.',
    ],
  },
  {
    title: 'Sick days and rest',
    body: ['Rest when you are ill. The sick day feature keeps your streak safe so that you never feel pushed to train unwell.'],
  },
];
