import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import type { ApplicationStatus } from './constants.js';
import { Application } from './models/Application.js';
import { User } from './models/User.js';
import { logger } from './utils/logger.js';

export const DEMO_USER = {
  name: 'Alex Rivera',
  email: 'demo@applytrack.dev',
  password: 'DemoPassword123',
} as const;

interface SeedApplicationInput {
  company: string;
  role: string;
  location?: string;
  jobUrl?: string;
  source?: string;
  salary?: string;
  status: ApplicationStatus;
  appliedDaysAgo?: number;
  followUpOffsetDays?: number;
  notes?: string;
}

function offsetDate(daysOffset: number): Date {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + daysOffset);
  return date;
}

const DEMO_APPLICATIONS: SeedApplicationInput[] = [
  {
    company: 'Linear',
    role: 'Senior Frontend Engineer',
    location: 'Remote',
    jobUrl: 'https://linear.app/careers',
    source: 'Company site',
    salary: '$185k',
    status: 'interviewing',
    appliedDaysAgo: 12,
    followUpOffsetDays: 2,
    notes: 'Completed technical screen; system design panel scheduled next week.',
  },
  {
    company: 'Vercel',
    role: 'Product Engineer',
    location: 'San Francisco, CA',
    jobUrl: 'https://vercel.com/careers',
    source: 'Referral',
    salary: '$180k - $205k',
    status: 'offer',
    appliedDaysAgo: 32,
    notes: 'Received verbal offer; reviewing equity and start date.',
  },
  {
    company: 'Stripe',
    role: 'Full-Stack Software Engineer',
    location: 'Seattle, WA',
    jobUrl: 'https://stripe.com/jobs',
    source: 'LinkedIn',
    salary: '$190k',
    status: 'applied',
    appliedDaysAgo: 9,
    followUpOffsetDays: -2,
    notes: 'Submitted application with referral note from former teammate.',
  },
  {
    company: 'Atlassian',
    role: 'Software Engineer, Web Platform',
    location: 'New York, NY',
    jobUrl: 'https://www.atlassian.com/company/careers',
    source: 'Company site',
    salary: '$175k - $195k',
    status: 'interviewing',
    appliedDaysAgo: 18,
    followUpOffsetDays: 0,
    notes: 'Recruiter check-in today to confirm final-round loop.',
  },
  {
    company: 'Figma',
    role: 'Design Systems Engineer',
    location: 'San Francisco, CA',
    jobUrl: 'https://www.figma.com/careers',
    source: 'LinkedIn',
    status: 'applied',
    appliedDaysAgo: 6,
    followUpOffsetDays: 4,
  },
  {
    company: 'Raycast',
    role: 'TypeScript Engineer',
    location: 'Remote (Europe/US)',
    jobUrl: 'https://www.raycast.com/jobs',
    source: 'Hacker News',
    status: 'wishlist',
    notes: 'Prepare short demo video before applying.',
  },
  {
    company: 'Supabase',
    role: 'Developer Experience Engineer',
    location: 'Remote',
    jobUrl: 'https://supabase.com/careers',
    source: 'Company site',
    salary: '$170k',
    status: 'applied',
    appliedDaysAgo: 15,
    followUpOffsetDays: -4,
    notes: 'Need to follow up with hiring manager on GitHub sample.',
  },
  {
    company: 'Datadog',
    role: 'Senior UI Engineer',
    location: 'Boston, MA',
    source: 'LinkedIn',
    salary: '$165k',
    status: 'rejected',
    appliedDaysAgo: 29,
    notes: 'Rejected after coding screen; strong feedback on React architecture.',
  },
  {
    company: 'Cloudflare',
    role: 'Systems UI Engineer',
    location: 'Austin, TX',
    jobUrl: 'https://www.cloudflare.com/careers',
    source: 'Company site',
    status: 'withdrawn',
    appliedDaysAgo: 38,
    notes: 'Withdrew after deciding to focus on product-focused teams.',
  },
  {
    company: 'PostHog',
    role: 'Product Engineer',
    location: 'Remote',
    jobUrl: 'https://posthog.com/careers',
    source: 'Hacker News',
    salary: '$175k',
    status: 'interviewing',
    appliedDaysAgo: 21,
    followUpOffsetDays: 5,
    notes: 'SuperDay project prompt arrives Friday.',
  },
  {
    company: 'Anthropic',
    role: 'Frontend Engineer, Developer Tools',
    location: 'San Francisco, CA',
    jobUrl: 'https://www.anthropic.com/careers',
    source: 'Company site',
    status: 'wishlist',
    notes: 'Tailor portfolio case study around accessibility and performance.',
  },
  {
    company: 'PlanetScale',
    role: 'Full-Stack Engineer',
    location: 'Remote',
    source: 'Referral',
    status: 'rejected',
    appliedDaysAgo: 45,
    notes: 'Role closed due to internal transfer.',
  },
  {
    company: 'Retool',
    role: 'Software Engineer, Frontend',
    location: 'San Francisco, CA',
    source: 'LinkedIn',
    salary: '$180k',
    status: 'applied',
    appliedDaysAgo: 3,
    followUpOffsetDays: 6,
  },
  {
    company: 'Fly.io',
    role: 'UI Engineer',
    location: 'Remote',
    jobUrl: 'https://fly.io/jobs',
    source: 'Company site',
    status: 'wishlist',
  },
  {
    company: 'Sentry',
    role: 'Senior Frontend Engineer',
    location: 'Toronto, Canada',
    jobUrl: 'https://sentry.io/careers',
    source: 'LinkedIn',
    salary: '$160k',
    status: 'applied',
    appliedDaysAgo: 25,
    followUpOffsetDays: 1,
    notes: 'Follow up after holiday freeze ends.',
  },
];

export async function seedDemoData(): Promise<{ email: string; count: number }> {
  let user = await User.findOne({ email: DEMO_USER.email });
  if (!user) {
    user = await User.create({
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      password: DEMO_USER.password,
    });
  }

  await Application.deleteMany({ user: user._id });

  for (const item of DEMO_APPLICATIONS) {
    const appliedDate =
      item.appliedDaysAgo !== undefined ? offsetDate(-item.appliedDaysAgo) : undefined;
    const followUpDate =
      item.followUpOffsetDays !== undefined ? offsetDate(item.followUpOffsetDays) : undefined;

    const app = new Application({
      user: user._id,
      company: item.company,
      role: item.role,
      location: item.location,
      jobUrl: item.jobUrl,
      source: item.source,
      salary: item.salary,
      status: item.status,
      appliedDate,
      followUpDate,
      notes: item.notes,
      statusHistory: [
        {
          status: item.status,
          changedAt: appliedDate ?? new Date(),
        },
      ],
    });
    await app.save();
  }

  return {
    email: DEMO_USER.email,
    count: DEMO_APPLICATIONS.length,
  };
}

async function main(): Promise<void> {
  await connectDatabase();
  try {
    const result = await seedDemoData();
    logger.info(result, 'Seeded demo user and applications');
    console.log(
      `Seeded ${result.count} applications for ${result.email} (password: ${DEMO_USER.password})`,
    );
  } finally {
    await disconnectDatabase();
  }
}

const isDirectRun =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  main().catch((err) => {
    logger.error({ err }, 'Seed failed');
    process.exit(1);
  });
}
