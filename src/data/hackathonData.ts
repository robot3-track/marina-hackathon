export const HACKATHON_URLS = {
  devpost: 'https://marina-stem-winter-2027.devpost.com/',
  devpostRules: 'https://marina-stem-winter-2027.devpost.com/rules',
  devpostParticipants: 'https://marina-stem-winter-2027.devpost.com/participants',
  website: 'https://hackathon.marinahackclub.com',
  instagram: 'https://www.instagram.com/hackclub.marina',
  donate: 'https://hcb.hackclub.com/donations/start/hackclub-marina-chapter',
  hackclubHq: 'https://hackclub.com',
  email: 'yohanychang@gmail.com',
} as const;

export const HACKATHON_ASSETS = {
  bannerWide: '/assets/aistudio/Screenshot_2026-12-30_105028_0e3d9781.png',
  bannerSquare: '/assets/aistudio/Screenshot_2026-12-30_105939_44fccab0.png',
  promoVideo: '/assets/aistudio/submit_by_March_20th__2027___devpost_66cdff75.mp4',
  clubLogo: '/hackclub-marina-logo.png',
  marinaLogo: '/marina-hs-logo-transparent.png',
} as const;

export const WHY_PARTICIPATE = [
  {
    index: '01',
    title: 'Truly Open-Ended Problem Solving',
    description:
      'You choose the problem and the tech stack. Build with Python, web frameworks, machine learning, data science, or simulation tools.',
  },
  {
    index: '02',
    title: 'Ship Real Projects',
    description:
      'Inspired by Hack Club’s maker culture, we value working prototypes and live demos over slide decks. Leave with a tangible project for your portfolio, GitHub, and college applications.',
  },
  {
    index: '03',
    title: 'Accessible & Beginner-Friendly',
    description:
      'Whether this is your first hackathon or your tenth, compete solo or collaborate with peers to build something impactful.',
  },
  {
    index: '04',
    title: 'Student-Led & Transparent',
    description:
      'Organized by Hack Club Marina, a student-led chapter dedicated to accessible computer science and engineering education.',
  },
];

export const FOCUS_AREAS = [
  {
    title: 'Sustainability & Coastal Resilience',
    description:
      'Environmental monitoring, energy optimization, or climate adaptation tools.',
    accent: '#33d6a6',
  },
  {
    title: 'Health & Accessibility',
    description:
      'Assistive technologies, public health data analysis, or medical information tools.',
    accent: '#4f73f6',
  },
  {
    title: 'Civic Systems & Infrastructure',
    description:
      'Smart transit, disaster response routing, or open government data tools.',
    accent: '#f1c40f',
  },
  {
    title: 'Scientific & Educational Tools',
    description:
      'Interactive physics or chemistry sandboxes, research pipelines, or citizen science platforms.',
    accent: '#ec3750',
  },
];

export const EVENT_SCHEDULE = [
  {
    date: 'Jan 1, 2027',
    time: '12:00 AM PST',
    title: 'Hacking Officially Begins',
    note: 'Build window opens worldwide.',
  },
  {
    date: 'Feb 10, 2027',
    time: 'Optional',
    title: 'Mid-Point Progress Check-In',
    note: 'Share progress via Devpost Updates.',
  },
  {
    date: 'Mar 20, 2027',
    time: '11:59 PM PST',
    title: 'Project Submission Deadline',
    note: 'All final materials due on Devpost.',
  },
  {
    date: 'Mar 21 – Mar 27, 2027',
    time: 'Judging Week',
    title: 'Judging Period',
    note: 'Projects evaluated across four 25% criteria.',
  },
  {
    date: 'Mar 28, 2027',
    time: 'Results Day',
    title: 'Winners Announced on Devpost',
    note: 'Official certificates released for claim.',
  },
];

export const ELIGIBILITY_POINTS = [
  'Ages 13+ only — students only (high school and college students worldwide).',
  'Companies and professional organizations are excluded from participation.',
  'All countries and territories welcome, excluding standard exceptions.',
  'Compete solo or in teams of up to 4 members (use the Devpost Participants tab to find teammates).',
  'All code, models, and designs must be created between January 1 and March 20, 2027.',
  'Open-source libraries, public datasets, and APIs are encouraged when properly credited.',
];

export const SUBMISSION_REQUIREMENTS = [
  {
    number: '1',
    title: 'Public Code Repository',
    description:
      'Link to a public GitHub, GitLab, or Replit repo with your source code and a clear README.md explaining how to run it.',
  },
  {
    number: '2',
    title: 'Demo Video (Required, 2–3 Mins Max)',
    description:
      'A public or unlisted YouTube, Vimeo, or Loom video showing your working prototype in action (not just slides) and explaining the problem and your technical approach.',
  },
  {
    number: '3',
    title: 'Live Demo Link (Recommended)',
    description:
      'A hosted web app link (Vercel, Streamlit, Hugging Face) or downloadable build so judges can test your project.',
  },
  {
    number: '4',
    title: 'Project Description',
    description:
      'Briefly explain the real-world problem, how you built your solution (tech stack, datasets, STEM concepts), and next steps.',
  },
  {
    number: '5',
    title: 'Team Members',
    description:
      'Add all teammates (up to 4 total) to your Devpost submission before the deadline.',
  },
];

export const PRIZES = [
  {
    tier: '1st Overall Place Award',
    reward: '$25 eAmazon Giftcard',
    winners: '1 winner',
    detail: 'Top overall submission across all tracks and judging criteria, plus official Grand Winner certificate.',
    accent: '#f1c40f',
    featured: true,
  },
  {
    tier: 'Top 10 Recognition Awards',
    reward: 'Recognition Certificate',
    winners: '10 winners',
    detail: 'The top 10 submissions receive an official Top 10 Recognition certificate for their work. No cash/giftcards are handed out for this award.',
    accent: '#4f73f6',
    featured: false,
  },
  {
    tier: 'All Participants Prizes',
    reward: 'Participant Certificate',
    winners: '499 winners',
    detail: 'All valid submissions receive a verifiable participant certificate for their work. No cash/giftcards are handed out for this award.',
    accent: '#7ecbf2',
    featured: false,
  },
];

export const JUDGING_CRITERIA = [
  {
    title: 'Problem Relevance & Real-World Impact',
    weight: 25,
    description:
      'Does the project identify a clear, meaningful real-world STEM bottleneck? Judges evaluate how practical, useful, and impactful the solution is for its intended users or domain.',
    color: '#ec3750',
  },
  {
    title: 'Technical Execution & Complexity',
    weight: 25,
    description:
      'How well-engineered is the working prototype? Judges look at code quality, effective use of algorithms, data science, modeling, software architecture, and reliability.',
    color: '#4f73f6',
  },
  {
    title: 'Originality & Innovation',
    weight: 25,
    description:
      'How creative, novel, or thoughtful is the approach? Judges reward fresh perspectives, clever use of open datasets or APIs, and unique solutions rather than basic tutorials or clones.',
    color: '#f1c40f',
  },
  {
    title: 'Demo Quality & Clarity',
    weight: 25,
    description:
      'Does the 2–3 minute demo video clearly show a working prototype in action? Judges evaluate how clearly the team communicates the problem, technical implementation, and results in both video and README.',
    color: '#33d6a6',
  },
];
