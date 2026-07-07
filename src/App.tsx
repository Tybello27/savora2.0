import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type ChallengeStatus = 'Active' | 'In Progress' | 'Completed' | 'Paused' | 'Missed Deposit' | 'Archived';
type Priority = 'Low' | 'Medium' | 'High' | 'Critical';
type Frequency = 'Daily' | 'Weekly' | 'Monthly' | 'Custom';
type Tab = 'dashboard' | 'challenges' | 'calendar' | 'analytics' | 'history' | 'profile';

type Challenge = {
  id: string;
  name: string;
  template: string;
  goal: number;
  saved: number;
  startDate: string;
  endDate: string;
  frequency: Frequency;
  status: ChallengeStatus;
  priority: Priority;
  icon: string;
  color: string;
  category: string;
  reminder: string;
  notes: string;
  streak: number;
  milestones: string[];
};

type Deposit = {
  id: string;
  challengeId: string;
  amount: number;
  date: string;
  note: string;
};

type Reminder = {
  id: string;
  challengeId: string;
  date: string;
  title: string;
  status: 'Upcoming' | 'Done' | 'Missed';
};

type Activity = {
  id: string;
  challengeId?: string;
  date: string;
  icon: string;
  title: string;
  description: string;
  type: 'Deposit' | 'Milestone' | 'Challenge' | 'Reminder' | 'Goal';
};

type SavoraData = {
  version: 1;
  challenges: Challenge[];
  deposits: Deposit[];
  reminders: Reminder[];
  activities: Activity[];
};

type Template = {
  name: string;
  frequency: Frequency;
  icon: string;
  description: string;
  defaultGoal: number;
  priority: Priority;
  color: string;
};

const STORAGE_KEY = 'savora.data.v1';
const ONBOARDING_KEY = 'savora.onboarding.v1';
const THEME_KEY = 'savora.theme.v1';

const templates: Template[] = [
  { name: '52-Week Savings Challenge', frequency: 'Weekly', icon: '📆', description: 'Save a little more every week for a powerful yearly habit.', defaultGoal: 250000, priority: 'High', color: 'from-emerald-600 to-green-400' },
  { name: 'Daily Savings Challenge', frequency: 'Daily', icon: '💚', description: 'Small daily deposits that build consistency and momentum.', defaultGoal: 150000, priority: 'Medium', color: 'from-teal-600 to-emerald-300' },
  { name: 'Weekly Savings Challenge', frequency: 'Weekly', icon: '🗓️', description: 'Predictable weekly deposits for steady financial growth.', defaultGoal: 300000, priority: 'Medium', color: 'from-green-600 to-lime-300' },
  { name: 'Monthly Savings Challenge', frequency: 'Monthly', icon: '🌙', description: 'Monthly contributions for big planned goals.', defaultGoal: 500000, priority: 'High', color: 'from-emerald-800 to-emerald-400' },
  { name: 'No-Spend Challenge', frequency: 'Custom', icon: '🚫', description: 'Reduce spending and redirect wins into savings.', defaultGoal: 100000, priority: 'Medium', color: 'from-slate-700 to-emerald-400' },
  { name: 'Vacation Fund', frequency: 'Monthly', icon: '🏝️', description: 'Plan dreamy escapes without financial stress.', defaultGoal: 500000, priority: 'High', color: 'from-cyan-600 to-emerald-300' },
  { name: 'Emergency Fund', frequency: 'Weekly', icon: '🛡️', description: 'Create a safety net for peace of mind.', defaultGoal: 250000, priority: 'Critical', color: 'from-emerald-900 to-green-400' },
  { name: 'Custom Savings Challenge', frequency: 'Custom', icon: '✨', description: 'Design a personal savings journey your way.', defaultGoal: 200000, priority: 'Low', color: 'from-amber-500 to-emerald-400' },
];

const statusStyles: Record<ChallengeStatus, string> = {
  Active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200',
  'In Progress': 'bg-mint-50 text-emerald-700 dark:bg-emerald-300/10 dark:text-emerald-200',
  Completed: 'bg-gold-400/30 text-amber-700 dark:bg-gold-400/15 dark:text-gold-400',
  Paused: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  'Missed Deposit': 'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-200',
  Archived: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
};

const priorityStyles: Record<Priority, string> = {
  Low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  Medium: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200',
  High: 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-200',
  Critical: 'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-200',
};

const onboardingScreens = [
  {
    eyebrow: 'Savora',
    title: 'Your journey to consistent saving.',
    copy: 'Create beautiful savings challenges, track deposits, unlock rewards, and build a habit that compounds.',
    art: 'vault',
  },
  {
    eyebrow: 'Discover Challenges',
    title: '52-Week, Daily, Weekly, Monthly, and more.',
    copy: 'Start with premium templates or customize your own goal, reminders, priority, and completion plan.',
    art: 'planner',
  },
  {
    eyebrow: 'Stay Rewarded',
    title: 'Milestones, streaks, analytics, and celebrations.',
    copy: 'Watch your savings grow with premium charts, calendar reminders, achievement badges, and confetti moments.',
    art: 'analytics',
  },
];

const achievements = [
  { name: 'First Deposit', icon: '🌱', description: 'Recorded your first deposit', test: (data: SavoraData) => data.deposits.length > 0 },
  { name: '7-Day Streak', icon: '🔥', description: 'Maintained a 7-day saving streak', test: (data: SavoraData) => Math.max(...data.challenges.map((c) => c.streak), 0) >= 7 },
  { name: '30-Day Streak', icon: '⚡', description: 'Maintained a 30-day saving streak', test: (data: SavoraData) => Math.max(...data.challenges.map((c) => c.streak), 0) >= 30 },
  { name: 'Goal Completed', icon: '🏁', description: 'Completed at least one savings goal', test: (data: SavoraData) => data.challenges.some((c) => c.status === 'Completed' || c.saved >= c.goal) },
  { name: '₦100,000 Saved', icon: '💰', description: 'Saved at least ₦100,000 overall', test: (data: SavoraData) => data.challenges.reduce((sum, c) => sum + c.saved, 0) >= 100000 },
  { name: 'Challenge Master', icon: '🏆', description: 'Managed five or more challenges', test: (data: SavoraData) => data.challenges.length >= 5 },
  { name: 'Super Saver', icon: '⭐', description: 'Saved over ₦1,000,000 total', test: (data: SavoraData) => data.challenges.reduce((sum, c) => sum + c.saved, 0) >= 1000000 },
];

const todayIso = () => new Date().toISOString().slice(0, 10);
const uid = (prefix: string) => `${prefix}-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
const naira = (value: number) => `₦${Math.round(value).toLocaleString('en-NG')}`;
const shortDate = (date: string) => new Intl.DateTimeFormat('en-NG', { month: 'short', day: 'numeric' }).format(new Date(date));
const longDate = (date: string) => new Intl.DateTimeFormat('en-NG', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(date));
const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
const subDays = (days: number) => addDays(-days);
const progressOf = (challenge: Challenge) => Math.min(100, Math.round((challenge.saved / challenge.goal) * 100));

function createSeedData(): SavoraData {
  const challenges: Challenge[] = [
    {
      id: 'challenge-emergency',
      name: 'Emergency Fund',
      template: 'Emergency Fund',
      goal: 250000,
      saved: 185000,
      startDate: subDays(76),
      endDate: addDays(54),
      frequency: 'Weekly',
      status: 'Active',
      priority: 'Critical',
      icon: '🛡️',
      color: 'from-emerald-900 to-green-400',
      category: 'Safety Net',
      reminder: 'Every Friday at 9:00 AM',
      notes: 'Three months of essentials for peace of mind.',
      streak: 21,
      milestones: ['First Deposit', '25% Saved', '50% Saved'],
    },
    {
      id: 'challenge-vacation',
      name: 'Vacation Fund',
      template: 'Vacation Fund',
      goal: 500000,
      saved: 280000,
      startDate: subDays(95),
      endDate: addDays(120),
      frequency: 'Monthly',
      status: 'In Progress',
      priority: 'High',
      icon: '🏝️',
      color: 'from-cyan-600 to-emerald-300',
      category: 'Travel',
      reminder: '1st day of each month',
      notes: 'Flights, hotel, activities, and spending buffer.',
      streak: 14,
      milestones: ['First Deposit', '25% Saved', '50% Saved'],
    },
    {
      id: 'challenge-laptop',
      name: 'New Laptop Fund',
      template: 'Custom Savings Challenge',
      goal: 800000,
      saved: 340000,
      startDate: subDays(61),
      endDate: addDays(150),
      frequency: 'Weekly',
      status: 'Active',
      priority: 'High',
      icon: '💻',
      color: 'from-slate-700 to-emerald-400',
      category: 'Tools',
      reminder: 'Every Tuesday at 8:30 AM',
      notes: 'MacBook replacement fund for work and creative projects.',
      streak: 9,
      milestones: ['First Deposit', '25% Saved'],
    },
    {
      id: 'challenge-business',
      name: 'Business Startup Fund',
      template: 'Monthly Savings Challenge',
      goal: 1000000,
      saved: 425000,
      startDate: subDays(122),
      endDate: addDays(210),
      frequency: 'Monthly',
      status: 'Active',
      priority: 'Critical',
      icon: '🚀',
      color: 'from-emerald-800 to-amber-300',
      category: 'Business',
      reminder: 'Every month on the 15th',
      notes: 'Capital for inventory, registration, launch campaign, and tools.',
      streak: 30,
      milestones: ['First Deposit', '25% Saved'],
    },
    {
      id: 'challenge-christmas',
      name: 'Christmas Savings',
      template: 'Weekly Savings Challenge',
      goal: 300000,
      saved: 120000,
      startDate: subDays(46),
      endDate: addDays(165),
      frequency: 'Weekly',
      status: 'Missed Deposit',
      priority: 'Medium',
      icon: '🎄',
      color: 'from-green-700 to-gold-400',
      category: 'Holiday',
      reminder: 'Every Sunday at 6:00 PM',
      notes: 'Gifts, food, travel, and celebration costs.',
      streak: 6,
      milestones: ['First Deposit', '25% Saved'],
    },
    {
      id: 'challenge-rent',
      name: 'Rent Savings',
      template: 'Monthly Savings Challenge',
      goal: 700000,
      saved: 520000,
      startDate: subDays(134),
      endDate: addDays(40),
      frequency: 'Monthly',
      status: 'Active',
      priority: 'Critical',
      icon: '🏠',
      color: 'from-emerald-700 to-lime-300',
      category: 'Housing',
      reminder: 'Every month on the 25th',
      notes: 'Annual rent renewal with agency and service charge buffer.',
      streak: 27,
      milestones: ['First Deposit', '25% Saved', '50% Saved', '75% Saved'],
    },
  ];

  const deposits: Deposit[] = [
    { id: 'dep-1', challengeId: 'challenge-emergency', amount: 50000, date: subDays(74), note: 'Opened emergency savings pocket' },
    { id: 'dep-2', challengeId: 'challenge-emergency', amount: 40000, date: subDays(47), note: 'Transferred freelance surplus' },
    { id: 'dep-3', challengeId: 'challenge-emergency', amount: 30000, date: subDays(22), note: 'Weekly contribution' },
    { id: 'dep-4', challengeId: 'challenge-emergency', amount: 25000, date: subDays(12), note: 'Salary split automation' },
    { id: 'dep-5', challengeId: 'challenge-emergency', amount: 25000, date: subDays(5), note: 'Kept streak alive' },
    { id: 'dep-6', challengeId: 'challenge-emergency', amount: 15000, date: subDays(1), note: 'Mini top-up after budgeting' },
    { id: 'dep-7', challengeId: 'challenge-vacation', amount: 80000, date: subDays(88), note: 'Travel kickoff deposit' },
    { id: 'dep-8', challengeId: 'challenge-vacation', amount: 60000, date: subDays(58), note: 'Accommodation savings' },
    { id: 'dep-9', challengeId: 'challenge-vacation', amount: 75000, date: subDays(27), note: 'Flight deal buffer' },
    { id: 'dep-10', challengeId: 'challenge-vacation', amount: 65000, date: subDays(3), note: 'Monthly vacation transfer' },
    { id: 'dep-11', challengeId: 'challenge-laptop', amount: 100000, date: subDays(60), note: 'Laptop fund started' },
    { id: 'dep-12', challengeId: 'challenge-laptop', amount: 70000, date: subDays(35), note: 'Client payment split' },
    { id: 'dep-13', challengeId: 'challenge-laptop', amount: 85000, date: subDays(16), note: 'Saved instead of upgrading phone' },
    { id: 'dep-14', challengeId: 'challenge-laptop', amount: 85000, date: subDays(2), note: 'Weekly deposit with bonus' },
    { id: 'dep-15', challengeId: 'challenge-business', amount: 150000, date: subDays(112), note: 'Seed capital deposit' },
    { id: 'dep-16', challengeId: 'challenge-business', amount: 100000, date: subDays(82), note: 'Business tools reserve' },
    { id: 'dep-17', challengeId: 'challenge-business', amount: 90000, date: subDays(52), note: 'Inventory fund contribution' },
    { id: 'dep-18', challengeId: 'challenge-business', amount: 85000, date: subDays(9), note: 'Launch campaign savings' },
    { id: 'dep-19', challengeId: 'challenge-christmas', amount: 30000, date: subDays(42), note: 'Gift list starter' },
    { id: 'dep-20', challengeId: 'challenge-christmas', amount: 30000, date: subDays(30), note: 'Market shopping envelope' },
    { id: 'dep-21', challengeId: 'challenge-christmas', amount: 25000, date: subDays(18), note: 'Holiday travel reserve' },
    { id: 'dep-22', challengeId: 'challenge-christmas', amount: 35000, date: subDays(7), note: 'Celebration budget top-up' },
    { id: 'dep-23', challengeId: 'challenge-rent', amount: 160000, date: subDays(126), note: 'Rent renewal starter' },
    { id: 'dep-24', challengeId: 'challenge-rent', amount: 120000, date: subDays(91), note: 'Monthly rent transfer' },
    { id: 'dep-25', challengeId: 'challenge-rent', amount: 130000, date: subDays(56), note: 'Agency fee buffer' },
    { id: 'dep-26', challengeId: 'challenge-rent', amount: 110000, date: subDays(14), note: 'Almost at 75%' },
  ];

  const reminders: Reminder[] = [
    { id: 'rem-1', challengeId: 'challenge-emergency', date: addDays(2), title: 'Emergency Fund weekly deposit', status: 'Upcoming' },
    { id: 'rem-2', challengeId: 'challenge-laptop', date: addDays(4), title: 'New Laptop Fund checkpoint', status: 'Upcoming' },
    { id: 'rem-3', challengeId: 'challenge-vacation', date: addDays(8), title: 'Vacation Fund monthly transfer', status: 'Upcoming' },
    { id: 'rem-4', challengeId: 'challenge-rent', date: addDays(10), title: 'Rent Savings milestone review', status: 'Upcoming' },
    { id: 'rem-5', challengeId: 'challenge-christmas', date: subDays(1), title: 'Christmas Savings missed deposit', status: 'Missed' },
  ];

  const activities: Activity[] = [
    { id: 'act-1', challengeId: 'challenge-emergency', date: subDays(1), icon: '💸', title: 'Deposit recorded', description: 'Added ₦15,000 to Emergency Fund.', type: 'Deposit' },
    { id: 'act-2', challengeId: 'challenge-rent', date: subDays(4), icon: '🏅', title: 'Milestone achieved', description: 'Rent Savings crossed 75% completion.', type: 'Milestone' },
    { id: 'act-3', challengeId: 'challenge-vacation', date: subDays(3), icon: '🏝️', title: 'Deposit recorded', description: 'Vacation Fund received ₦65,000.', type: 'Deposit' },
    { id: 'act-4', challengeId: 'challenge-business', date: subDays(9), icon: '🚀', title: 'Business fund boosted', description: 'Added ₦85,000 toward startup capital.', type: 'Deposit' },
    { id: 'act-5', challengeId: 'challenge-christmas', date: subDays(1), icon: '🔔', title: 'Reminder missed', description: 'Christmas Savings needs a catch-up deposit.', type: 'Reminder' },
    { id: 'act-6', challengeId: 'challenge-laptop', date: subDays(2), icon: '💻', title: 'Deposit recorded', description: 'Added ₦85,000 to New Laptop Fund.', type: 'Deposit' },
  ];

  return { version: 1, challenges, deposits, reminders, activities };
}

function loadData(): SavoraData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return createSeedData();
    const parsed = JSON.parse(stored) as SavoraData;
    if (parsed.version !== 1) return createSeedData();
    return parsed;
  } catch {
    return createSeedData();
  }
}

function App() {
  const [data, setData] = useState<SavoraData>(() => loadData());
  const [tab, setTab] = useState<Tab>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem(THEME_KEY) as 'light' | 'dark') || 'light');
  const [showOnboarding, setShowOnboarding] = useState(() => localStorage.getItem(ONBOARDING_KEY) !== 'done');
  const [onboardingIndex, setOnboardingIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [depositOpen, setDepositOpen] = useState(false);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'deposit') setDepositOpen(true);
    if (params.get('action') === 'challenge') setChallengeOpen(true);
  }, []);

  const totals = useMemo(() => {
    const visibleChallenges = data.challenges.filter((challenge) => challenge.status !== 'Archived');
    const totalSavings = visibleChallenges.reduce((sum, challenge) => sum + challenge.saved, 0);
    const totalGoal = visibleChallenges.reduce((sum, challenge) => sum + challenge.goal, 0);
    const activeChallenges = data.challenges.filter((challenge) => ['Active', 'In Progress', 'Missed Deposit'].includes(challenge.status)).length;
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthlySavings = data.deposits
      .filter((deposit) => {
        const date = new Date(deposit.date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      })
      .reduce((sum, deposit) => sum + deposit.amount, 0);
    const streak = Math.max(...data.challenges.map((challenge) => challenge.streak), 0);
    const completed = data.challenges.filter((challenge) => challenge.status === 'Completed' || challenge.saved >= challenge.goal).length;
    return {
      totalSavings,
      totalGoal,
      remaining: Math.max(0, totalGoal - totalSavings),
      activeChallenges,
      monthlySavings,
      streak,
      completion: totalGoal ? Math.round((totalSavings / totalGoal) * 100) : 0,
      completed,
    };
  }, [data]);

  const unlockedAchievements = achievements.filter((achievement) => achievement.test(data));
  const latestDeposits = [...data.deposits].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 6);
  const upcomingReminders = [...data.reminders].sort((a, b) => +new Date(a.date) - +new Date(b.date)).slice(0, 5);
  const visibleChallenges = data.challenges.filter((challenge) => challenge.status !== 'Archived');
  const topChallenge = [...visibleChallenges].sort((a, b) => progressOf(b) - progressOf(a))[0];

  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    const challengeMatches = data.challenges
      .filter((challenge) => [challenge.name, challenge.template, challenge.category, challenge.status, challenge.priority, challenge.notes].join(' ').toLowerCase().includes(query))
      .map((challenge) => ({ id: challenge.id, icon: challenge.icon, label: challenge.name, detail: `${challenge.status} • ${challenge.category}`, type: 'Challenge' }));
    const depositMatches = data.deposits
      .filter((deposit) => {
        const challenge = data.challenges.find((item) => item.id === deposit.challengeId);
        return [deposit.note, deposit.amount, deposit.date, challenge?.name].join(' ').toLowerCase().includes(query);
      })
      .map((deposit) => ({ id: deposit.id, icon: '💸', label: `${naira(deposit.amount)} deposit`, detail: `${shortDate(deposit.date)} • ${deposit.note}`, type: 'Deposit' }));
    const reminderMatches = data.reminders
      .filter((reminder) => [reminder.title, reminder.status, reminder.date].join(' ').toLowerCase().includes(query))
      .map((reminder) => ({ id: reminder.id, icon: '🔔', label: reminder.title, detail: `${shortDate(reminder.date)} • ${reminder.status}`, type: 'Reminder' }));
    const activityMatches = data.activities
      .filter((activity) => [activity.title, activity.description, activity.type].join(' ').toLowerCase().includes(query))
      .map((activity) => ({ id: activity.id, icon: activity.icon, label: activity.title, detail: activity.description, type: 'Activity' }));
    return [...challengeMatches, ...depositMatches, ...reminderMatches, ...activityMatches].slice(0, 12);
  }, [data, search]);

  const triggerConfetti = () => {
    setConfetti(true);
    window.setTimeout(() => setConfetti(false), 1800);
  };

  const updateChallengeStatus = (challengeId: string, status: ChallengeStatus) => {
    setData((current) => ({
      ...current,
      challenges: current.challenges.map((challenge) => (challenge.id === challengeId ? { ...challenge, status } : challenge)),
      activities: [
        { id: uid('act'), challengeId, date: todayIso(), icon: status === 'Completed' ? '🏁' : '⚙️', title: `${status} challenge`, description: `Challenge marked as ${status.toLowerCase()}.`, type: status === 'Completed' ? 'Goal' : 'Challenge' },
        ...current.activities,
      ],
    }));
    if (status === 'Completed') triggerConfetti();
  };

  const deleteChallenge = (challengeId: string) => {
    setData((current) => ({
      ...current,
      challenges: current.challenges.filter((challenge) => challenge.id !== challengeId),
      deposits: current.deposits.filter((deposit) => deposit.challengeId !== challengeId),
      reminders: current.reminders.filter((reminder) => reminder.challengeId !== challengeId),
      activities: [{ id: uid('act'), date: todayIso(), icon: '🗑️', title: 'Challenge deleted', description: 'A savings challenge and its history were removed.', type: 'Challenge' }, ...current.activities],
    }));
    setSelectedChallenge(null);
  };

  const addDeposit = (payload: { challengeId: string; amount: number; date: string; note: string }) => {
    const challenge = data.challenges.find((item) => item.id === payload.challengeId);
    if (!challenge) return;
    const nextSaved = challenge.saved + payload.amount;
    const nextProgress = Math.min(100, Math.round((nextSaved / challenge.goal) * 100));
    const milestoneLabels = [25, 50, 75, 100].filter((milestone) => nextProgress >= milestone && !challenge.milestones.includes(`${milestone}% Saved`)).map((milestone) => `${milestone}% Saved`);
    const completed = nextSaved >= challenge.goal;

    setData((current) => ({
      ...current,
      deposits: [{ id: uid('dep'), ...payload }, ...current.deposits],
      challenges: current.challenges.map((item) =>
        item.id === payload.challengeId
          ? {
              ...item,
              saved: nextSaved,
              status: completed ? 'Completed' : item.status === 'Paused' ? 'Paused' : 'Active',
              streak: item.streak + 1,
              milestones: [...new Set([...item.milestones, 'First Deposit', ...milestoneLabels, ...(completed ? ['Goal Completed'] : [])])],
            }
          : item,
      ),
      activities: [
        { id: uid('act'), challengeId: payload.challengeId, date: payload.date, icon: '💸', title: 'Deposit recorded', description: `Added ${naira(payload.amount)} to ${challenge.name}. ${payload.note}`, type: 'Deposit' },
        ...milestoneLabels.map((label) => ({ id: uid('act'), challengeId: payload.challengeId, date: payload.date, icon: '🏅', title: 'Milestone achieved', description: `${challenge.name} reached ${label}.`, type: 'Milestone' as const })),
        ...(completed ? [{ id: uid('act'), challengeId: payload.challengeId, date: payload.date, icon: '🎉', title: 'Goal completed', description: `${challenge.name} reached its savings goal.`, type: 'Goal' as const }] : []),
        ...current.activities,
      ],
    }));

    if (milestoneLabels.length || completed || nextSaved >= 100000) triggerConfetti();
  };

  const saveChallenge = (challenge: Challenge) => {
    setData((current) => {
      const exists = current.challenges.some((item) => item.id === challenge.id);
      return {
        ...current,
        challenges: exists ? current.challenges.map((item) => (item.id === challenge.id ? challenge : item)) : [challenge, ...current.challenges],
        reminders: exists
          ? current.reminders
          : [{ id: uid('rem'), challengeId: challenge.id, date: addDays(3), title: `${challenge.name} first reminder`, status: 'Upcoming' }, ...current.reminders],
        activities: [
          { id: uid('act'), challengeId: challenge.id, date: todayIso(), icon: exists ? '✏️' : '✨', title: exists ? 'Challenge updated' : 'Challenge created', description: `${challenge.name} is ready with a ${naira(challenge.goal)} goal.`, type: 'Challenge' },
          ...current.activities,
        ],
      };
    });
  };

  const resetSamples = () => {
    const seed = createSeedData();
    setData(seed);
    triggerConfetti();
  };

  const finishOnboarding = () => {
    localStorage.setItem(ONBOARDING_KEY, 'done');
    setShowOnboarding(false);
  };

  const installApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  if (showOnboarding) {
    return <Onboarding index={onboardingIndex} setIndex={setOnboardingIndex} finish={finishOnboarding} />;
  }

  return (
    <div className="min-h-screen text-slate-950 dark:text-white">
      <Confetti show={confetti} />
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-20 top-20 h-60 w-60 rounded-full bg-emerald-300/30 blur-3xl dark:bg-emerald-500/10" />
        <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-gold-400/20 blur-3xl dark:bg-gold-400/10" />
        <div className="absolute bottom-12 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-mint-50/80 blur-3xl dark:bg-emerald-900/20" />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl gap-6 px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-8">
        <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-72 shrink-0 rounded-[2rem] border border-white/70 bg-white/65 p-4 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/55 lg:block">
          <BrandBlock />
          <DesktopNav tab={tab} setTab={setTab} />
          <div className="mt-auto rounded-[1.7rem] bg-slate-950 p-5 text-white dark:bg-white dark:text-slate-950">
            <p className="text-sm text-white/70 dark:text-slate-500">Top Challenge</p>
            <p className="mt-2 text-xl font-black">{topChallenge?.name ?? 'Create a goal'}</p>
            <div className="mt-4 h-2 rounded-full bg-white/15 dark:bg-slate-200">
              <div className="h-full rounded-full bg-gradient-to-r from-gold-400 to-emerald-300" style={{ width: `${topChallenge ? progressOf(topChallenge) : 0}%` }} />
            </div>
            <p className="mt-2 text-sm font-bold text-emerald-200 dark:text-emerald-700">{topChallenge ? progressOf(topChallenge) : 0}% completed</p>
          </div>
        </aside>

        <main className="w-full min-w-0">
          <TopBar
            tab={tab}
            setTab={setTab}
            search={search}
            setSearch={setSearch}
            searchResults={searchResults}
            theme={theme}
            setTheme={setTheme}
            openNotifications={() => setNotificationsOpen(true)}
            installPrompt={installPrompt}
            installApp={installApp}
          />

          <AnimatePresence mode="wait">
            <motion.section key={tab} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.28, ease: 'easeOut' }}>
              {tab === 'dashboard' && (
                <Dashboard
                  data={data}
                  totals={totals}
                  latestDeposits={latestDeposits}
                  upcomingReminders={upcomingReminders}
                  unlockedAchievements={unlockedAchievements}
                  openDeposit={() => setDepositOpen(true)}
                  openChallenge={() => {
                    setEditingChallenge(null);
                    setChallengeOpen(true);
                  }}
                  setTab={setTab}
                  setSelectedChallenge={setSelectedChallenge}
                />
              )}
              {tab === 'challenges' && (
                <ChallengesScreen
                  challenges={data.challenges}
                  openDeposit={() => setDepositOpen(true)}
                  openCreate={() => {
                    setEditingChallenge(null);
                    setChallengeOpen(true);
                  }}
                  editChallenge={(challenge) => {
                    setEditingChallenge(challenge);
                    setChallengeOpen(true);
                  }}
                  selectChallenge={setSelectedChallenge}
                  updateStatus={updateChallengeStatus}
                  deleteChallenge={deleteChallenge}
                />
              )}
              {tab === 'calendar' && <CalendarScreen data={data} month={calendarMonth} setMonth={setCalendarMonth} openDeposit={() => setDepositOpen(true)} />}
              {tab === 'analytics' && <AnalyticsScreen data={data} totals={totals} />}
              {tab === 'history' && <HistoryScreen data={data} />}
              {tab === 'profile' && (
                <ProfileScreen
                  data={data}
                  totals={totals}
                  achievements={unlockedAchievements}
                  allAchievements={achievements}
                  theme={theme}
                  setTheme={setTheme}
                  installPrompt={installPrompt}
                  installApp={installApp}
                  resetSamples={resetSamples}
                />
              )}
            </motion.section>
          </AnimatePresence>
        </main>
      </div>

      <MobileNav tab={tab} setTab={setTab} />

      <AnimatePresence>
        {depositOpen && <DepositModal challenges={visibleChallenges} onClose={() => setDepositOpen(false)} onSave={addDeposit} />}
        {challengeOpen && <ChallengeModal editing={editingChallenge} onClose={() => setChallengeOpen(false)} onSave={saveChallenge} />}
        {selectedChallenge && (
          <ChallengeDetailModal
            challenge={selectedChallenge}
            deposits={data.deposits.filter((deposit) => deposit.challengeId === selectedChallenge.id)}
            activities={data.activities.filter((activity) => activity.challengeId === selectedChallenge.id)}
            onClose={() => setSelectedChallenge(null)}
            onDeposit={() => setDepositOpen(true)}
            onEdit={() => {
              setEditingChallenge(selectedChallenge);
              setChallengeOpen(true);
            }}
          />
        )}
        {notificationsOpen && <NotificationCenter reminders={data.reminders} activities={data.activities} challenges={data.challenges} onClose={() => setNotificationsOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

function BrandBlock() {
  return (
    <div className="mb-8 flex items-center gap-3 px-2">
      <div className="grid h-12 w-12 place-items-center rounded-2xl lux-gradient text-2xl shadow-premium">S</div>
      <div>
        <p className="text-xl font-black tracking-tight">Savora</p>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-600 dark:text-emerald-300">Premium Saver</p>
      </div>
    </div>
  );
}

function Onboarding({ index, setIndex, finish }: { index: number; setIndex: (index: number) => void; finish: () => void }) {
  const screen = onboardingScreens[index];
  const next = () => (index === onboardingScreens.length - 1 ? finish() : setIndex(index + 1));

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-8 text-slate-950 dark:text-white">
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="relative w-full max-w-lg overflow-hidden rounded-[2.7rem] border border-white/80 bg-white/82 p-5 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/74 sm:p-6">
        <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_20%_0%,rgba(167,243,208,.95),transparent_36%),radial-gradient(circle_at_88%_8%,rgba(247,183,49,.34),transparent_34%),linear-gradient(135deg,rgba(255,255,255,.98),rgba(236,253,245,.74))] dark:bg-[radial-gradient(circle_at_20%_0%,rgba(16,185,129,.26),transparent_36%),radial-gradient(circle_at_88%_8%,rgba(247,183,49,.14),transparent_34%),linear-gradient(135deg,rgba(2,6,23,.95),rgba(6,78,59,.38))]" />
        <div className="pointer-events-none absolute -left-10 top-24 h-28 w-28 rounded-full bg-emerald-300/35 blur-2xl" />
        <div className="pointer-events-none absolute -right-12 top-8 h-32 w-32 rounded-full bg-gold-400/25 blur-2xl" />
        <div className="relative min-h-[690px]">
          <div className="flex items-center justify-between text-sm font-black">
            <span className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-2xl lux-gradient text-white shadow-soft">S</span>Savora</span>
            <span className="rounded-full bg-white/75 px-3 py-1 shadow-soft backdrop-blur dark:bg-white/10">Offline PWA</span>
          </div>
          <div className="mt-9 grid place-items-center">
            {index === 1 ? <ChallengeDiscoveryArt /> : <FintechArt type={screen.art as 'vault' | 'planner' | 'analytics'} />}
          </div>
          <motion.div key={screen.title} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="mt-7 text-center">
            <p className="text-sm font-black uppercase tracking-[0.3em] text-emerald-600 dark:text-emerald-300">{screen.eyebrow}</p>
            <h1 className="mt-3 text-4xl font-black leading-tight tracking-tight sm:text-5xl">{screen.title}</h1>
            <p className="mx-auto mt-4 max-w-sm text-base leading-7 text-slate-600 dark:text-slate-300">{screen.copy}</p>
          </motion.div>
          <div className="absolute inset-x-0 bottom-0">
            <div className="mb-6 flex justify-center gap-2">
              {onboardingScreens.map((item, itemIndex) => (
                <button key={item.title} aria-label={`Go to onboarding screen ${itemIndex + 1}`} onClick={() => setIndex(itemIndex)} className={`h-2 rounded-full transition-all ${itemIndex === index ? 'w-8 bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,.55)]' : 'w-2 bg-slate-300 dark:bg-slate-700'}`} />
              ))}
            </div>
            <button onClick={next} className="relative w-full overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950 via-emerald-700 to-green-400 px-6 py-4 text-lg font-black text-white shadow-premium shimmer">
              {index === onboardingScreens.length - 1 ? 'Get Started' : 'Continue'}
            </button>
            <button onClick={finish} className="mt-3 w-full rounded-2xl px-6 py-3 text-sm font-bold text-slate-500 dark:text-slate-400">Skip onboarding</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function FintechArt({ type }: { type: 'vault' | 'planner' | 'analytics' }) {
  return (
    <div className="relative h-72 w-72">
      <div className="absolute inset-8 rounded-full bg-gradient-to-br from-emerald-100 to-white shadow-premium dark:from-emerald-950 dark:to-slate-900" />
      <motion.div animate={{ y: [0, -8, 0], rotate: [0, 2, 0] }} transition={{ duration: 5, repeat: Infinity }} className="absolute left-7 top-8 grid h-28 w-28 place-items-center rounded-[2rem] bg-gradient-to-br from-emerald-600 to-green-300 text-6xl shadow-premium">
        {type === 'vault' ? '🏦' : type === 'planner' ? '✅' : '📈'}
      </motion.div>
      <motion.div animate={{ y: [0, 10, 0], rotate: [0, -3, 0] }} transition={{ duration: 4.6, repeat: Infinity }} className="absolute bottom-8 right-6 grid h-32 w-32 place-items-center rounded-[2.2rem] bg-white text-7xl shadow-premium dark:bg-slate-800">
        {type === 'vault' ? '💰' : type === 'planner' ? '👩🏾‍💼' : '🏆'}
      </motion.div>
      <div className="absolute right-10 top-10 rounded-full gold-gradient p-4 text-3xl shadow-premium">₦</div>
      <div className="absolute bottom-16 left-5 h-20 w-5 rounded-full bg-emerald-300" />
      <div className="absolute bottom-16 left-14 h-28 w-5 rounded-full bg-emerald-500" />
      <div className="absolute bottom-16 left-23 h-16 w-5 rounded-full bg-gold-400" />
    </div>
  );
}

function ChallengeDiscoveryArt() {
  const featuredTemplates = templates.slice(0, 4);

  return (
    <div className="relative h-80 w-full max-w-sm">
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }} className="absolute inset-x-7 top-0 rounded-[2.3rem] border border-white/80 bg-white/82 p-4 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/82">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[0.65rem] font-black uppercase tracking-[0.24em] text-emerald-600 dark:text-emerald-300">Choose Challenge</p>
            <p className="mt-1 text-lg font-black">Smart templates</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-2xl gold-gradient text-xl shadow-soft">✨</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {featuredTemplates.map((template, itemIndex) => (
            <motion.div key={template.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: itemIndex * 0.08 }} className={`relative overflow-hidden rounded-3xl p-3 text-left shadow-soft ${itemIndex === 0 ? 'bg-gradient-to-br from-emerald-900 to-emerald-500 text-white' : 'bg-slate-50 dark:bg-white/[0.06]'}`}>
              <div className="absolute -right-5 -top-5 h-14 w-14 rounded-full bg-white/20 blur-xl" />
              <span className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br ${template.color} text-2xl shadow-soft`}>{template.icon}</span>
              <p className="mt-3 line-clamp-2 text-sm font-black leading-tight">{template.name.replace(' Savings Challenge', '')}</p>
              <p className={`mt-1 text-[0.68rem] font-bold ${itemIndex === 0 ? 'text-emerald-50/80' : 'text-slate-500 dark:text-slate-400'}`}>{naira(template.defaultGoal)} • {template.frequency}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
      <motion.div animate={{ x: [0, 8, 0], y: [0, 5, 0] }} transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }} className="absolute bottom-6 left-0 rounded-[1.8rem] border border-white/70 bg-white/86 p-3 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/80">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-2xl dark:bg-emerald-400/10">🔥</span>
          <div>
            <p className="text-xs font-black text-slate-500 dark:text-slate-400">Saving streak</p>
            <p className="text-xl font-black">21 days</p>
          </div>
        </div>
      </motion.div>
      <motion.div animate={{ x: [0, -7, 0], y: [0, -5, 0] }} transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }} className="absolute bottom-1 right-0 rounded-[1.8rem] border border-white/70 bg-slate-950 p-4 text-white shadow-premium dark:border-white/10 dark:bg-white dark:text-slate-950">
        <p className="text-xs font-bold opacity-70">Goal preview</p>
        <p className="mt-1 text-2xl font-black">74%</p>
        <div className="mt-3 h-2 w-24 rounded-full bg-white/15 dark:bg-slate-200">
          <div className="h-full w-[74%] rounded-full bg-gradient-to-r from-gold-400 to-emerald-300" />
        </div>
      </motion.div>
    </div>
  );
}

function TopBar(props: {
  tab: Tab;
  setTab: (tab: Tab) => void;
  search: string;
  setSearch: (value: string) => void;
  searchResults: { id: string; icon: string; label: string; detail: string; type: string }[];
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  openNotifications: () => void;
  installPrompt: BeforeInstallPromptEvent | null;
  installApp: () => void;
}) {
  const title = props.tab === 'dashboard' ? 'Welcome back, Toyyibah 👋' : props.tab[0].toUpperCase() + props.tab.slice(1);
  return (
    <header className="safe-top sticky top-0 z-30 -mx-4 mb-5 border-b border-white/40 bg-white/55 px-4 pb-4 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/50 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:pt-2 lg:dark:bg-transparent">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-300">Savora</p>
          <h1 className="truncate text-2xl font-black tracking-tight sm:text-4xl">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          {props.installPrompt && (
            <button onClick={props.installApp} className="browser-only hidden rounded-2xl bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-soft dark:bg-white dark:text-slate-950 sm:block">Install App</button>
          )}
          <button onClick={() => props.setTheme(props.theme === 'dark' ? 'light' : 'dark')} className="grid h-11 w-11 place-items-center rounded-2xl glass-card text-lg" aria-label="Toggle theme">{props.theme === 'dark' ? '☀️' : '🌙'}</button>
          <button onClick={props.openNotifications} className="relative grid h-11 w-11 place-items-center rounded-2xl glass-card text-lg" aria-label="Open notifications">
            🔔<span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-gold-500 ring-2 ring-white dark:ring-slate-900" />
          </button>
        </div>
      </div>
      <div className="relative mt-4">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
        <input value={props.search} onChange={(event) => props.setSearch(event.target.value)} placeholder="Search challenges, deposits, goals, reminders, notes..." className="w-full rounded-3xl border border-white/70 bg-white/80 py-4 pl-11 pr-4 text-sm font-semibold shadow-soft outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-200/40 dark:border-white/10 dark:bg-slate-900/70 dark:focus:ring-emerald-500/10" />
        <AnimatePresence>
          {props.searchResults.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-40 max-h-96 overflow-auto rounded-3xl border border-white/70 bg-white/95 p-3 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/95">
              {props.searchResults.map((result) => (
                <button key={`${result.type}-${result.id}`} onClick={() => props.setTab(result.type === 'Deposit' || result.type === 'Activity' ? 'history' : result.type === 'Reminder' ? 'calendar' : 'challenges')} className="flex w-full items-center gap-3 rounded-2xl p-3 text-left transition hover:bg-emerald-50 dark:hover:bg-white/5">
                  <span className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-100 text-lg dark:bg-emerald-400/10">{result.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-black">{result.label}</span>
                    <span className="block truncate text-sm text-slate-500 dark:text-slate-400">{result.type} • {result.detail}</span>
                  </span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

const navItems: { tab: Tab; label: string; icon: string }[] = [
  { tab: 'dashboard', label: 'Home', icon: '🏠' },
  { tab: 'challenges', label: 'Challenges', icon: '🎯' },
  { tab: 'calendar', label: 'Calendar', icon: '📅' },
  { tab: 'analytics', label: 'Analytics', icon: '📊' },
  { tab: 'history', label: 'History', icon: '🕒' },
  { tab: 'profile', label: 'Profile', icon: '👤' },
];

function DesktopNav({ tab, setTab }: { tab: Tab; setTab: (tab: Tab) => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-2">
      {navItems.map((item) => (
        <button key={item.tab} onClick={() => setTab(item.tab)} className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left font-black transition ${tab === item.tab ? 'bg-emerald-600 text-white shadow-premium' : 'text-slate-500 hover:bg-white/70 hover:text-slate-950 dark:hover:bg-white/5 dark:hover:text-white'}`}>
          <span>{item.icon}</span>{item.label}
        </button>
      ))}
    </nav>
  );
}

function MobileNav({ tab, setTab }: { tab: Tab; setTab: (tab: Tab) => void }) {
  return (
    <nav className="safe-bottom fixed inset-x-3 bottom-3 z-40 rounded-[2rem] border border-white/80 bg-white/90 px-2 py-2 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/90 lg:hidden">
      <div className="grid grid-cols-5 gap-1">
        {navItems.slice(0, 5).map((item) => (
          <button key={item.tab} onClick={() => setTab(item.tab)} className={`rounded-2xl px-1 py-2 text-center transition ${tab === item.tab ? 'bg-emerald-600 text-white shadow-soft' : 'text-slate-500 dark:text-slate-400'}`}>
            <span className="block text-lg">{item.icon}</span>
            <span className="block truncate text-[0.65rem] font-black">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

function Dashboard({ data, totals, latestDeposits, upcomingReminders, unlockedAchievements, openDeposit, openChallenge, setTab, setSelectedChallenge }: {
  data: SavoraData;
  totals: ReturnType<typeof useDashboardTotals>;
  latestDeposits: Deposit[];
  upcomingReminders: Reminder[];
  unlockedAchievements: typeof achievements;
  openDeposit: () => void;
  openChallenge: () => void;
  setTab: (tab: Tab) => void;
  setSelectedChallenge: (challenge: Challenge) => void;
}) {
  const activeChallenges = data.challenges.filter((challenge) => challenge.status !== 'Archived').slice(0, 4);
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <HeroCard totals={totals} openDeposit={openDeposit} openChallenge={openChallenge} />
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <MetricCard icon="💰" label="Total Savings" value={naira(totals.totalSavings)} accent="text-emerald-600" />
          <MetricCard icon="🎯" label="Active Challenges" value={String(totals.activeChallenges)} accent="text-gold-500" />
          <MetricCard icon="📆" label="Monthly Savings" value={naira(totals.monthlySavings)} accent="text-emerald-600" />
          <MetricCard icon="🔥" label="Current Streak" value={`${totals.streak} days`} accent="text-rose-500" />
        </div>
      </div>

      <QuickActions openDeposit={openDeposit} openChallenge={openChallenge} setTab={setTab} />

      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <SavingsGrowthCard deposits={data.deposits} />
        <div className="glass-card rounded-[2rem] p-5">
          <SectionTitle eyebrow="Goal Progress" title="Savings goal progress" action="View all" onAction={() => setTab('challenges')} />
          <div className="mt-4 space-y-3">
            {activeChallenges.map((challenge) => (
              <button key={challenge.id} onClick={() => setSelectedChallenge(challenge)} className="w-full rounded-3xl bg-white/70 p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-premium dark:bg-white/5">
                <div className="flex items-center gap-3">
                  <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${challenge.color} text-2xl shadow-soft`}>{challenge.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate font-black">{challenge.name}</p>
                      <p className="text-sm font-black text-emerald-600 dark:text-emerald-300">{progressOf(challenge)}%</p>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{naira(challenge.saved)} saved of {naira(challenge.goal)}</p>
                    <ProgressBar value={progressOf(challenge)} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <RemindersCard reminders={upcomingReminders} challenges={data.challenges} />
        <RecentDepositsCard deposits={latestDeposits} challenges={data.challenges} />
        <AchievementsCard unlocked={unlockedAchievements} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_0.85fr]">
        <ActivityFeed activities={data.activities.slice(0, 6)} />
        <MotivationCard />
      </div>
    </div>
  );
}

function useDashboardTotals() {
  return { totalSavings: 0, totalGoal: 0, remaining: 0, activeChallenges: 0, monthlySavings: 0, streak: 0, completion: 0, completed: 0 };
}

function HeroCard({ totals, openDeposit, openChallenge }: { totals: ReturnType<typeof useDashboardTotals>; openDeposit: () => void; openChallenge: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-[2.25rem] p-5 shadow-premium lux-gradient text-white sm:p-7">
      <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/20 blur-2xl" />
      <div className="absolute bottom-3 right-6 hidden text-8xl opacity-20 sm:block">💎</div>
      <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.25em] text-emerald-100">Welcome back, Toyyibah 👋</p>
          <h2 className="mt-4 max-w-xl text-4xl font-black tracking-tight sm:text-6xl">Build wealth one beautiful streak at a time.</h2>
          <p className="mt-4 max-w-lg text-emerald-50/90">Track savings challenges, milestones, reminders, deposits, and premium analytics — fully offline after your first visit.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={openDeposit} className="rounded-3xl bg-white px-5 py-3 font-black text-emerald-700 shadow-soft transition hover:-translate-y-0.5">＋ Add Deposit</button>
            <button onClick={openChallenge} className="rounded-3xl border border-white/45 bg-white/15 px-5 py-3 font-black text-white backdrop-blur transition hover:-translate-y-0.5">Create Challenge</button>
          </div>
        </div>
        <div className="grid place-items-center">
          <ProgressRing value={totals.completion} size={176} label={naira(totals.totalSavings)} caption="Total Savings" />
        </div>
      </div>
      <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniHeroStat label="Remaining Goal" value={naira(totals.remaining)} />
        <MiniHeroStat label="Goal Completion" value={`${totals.completion}%`} />
        <MiniHeroStat label="Milestones" value={`${totals.completed} done`} />
        <MiniHeroStat label="Streak" value={`${totals.streak} days`} />
      </div>
    </div>
  );
}

function MiniHeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-white/25 bg-white/15 p-4 backdrop-blur-xl">
      <p className="text-xs font-bold text-emerald-50/80">{label}</p>
      <p className="mt-1 text-lg font-black">{value}</p>
    </div>
  );
}

function MetricCard({ icon, label, value, accent }: { icon: string; label: string; value: string; accent: string }) {
  return (
    <motion.div whileHover={{ y: -4 }} className="glass-card rounded-[1.7rem] p-4 sm:p-5">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-100 text-xl dark:bg-emerald-400/10">{icon}</span>
      <p className="mt-4 text-sm font-bold text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-black tracking-tight ${accent}`}>{value}</p>
    </motion.div>
  );
}

function QuickActions({ openDeposit, openChallenge, setTab }: { openDeposit: () => void; openChallenge: () => void; setTab: (tab: Tab) => void }) {
  const actions = [
    { label: 'Add Deposit', icon: '＋', onClick: openDeposit },
    { label: 'Create Challenge', icon: '✨', onClick: openChallenge },
    { label: 'View Calendar', icon: '📅', onClick: () => setTab('calendar') },
    { label: 'Analytics', icon: '📊', onClick: () => setTab('analytics') },
    { label: 'Active Challenges', icon: '🎯', onClick: () => setTab('challenges') },
    { label: 'Savings History', icon: '🕒', onClick: () => setTab('history') },
  ];
  return (
    <div className="hide-scrollbar flex gap-3 overflow-x-auto pb-1">
      {actions.map((action) => (
        <motion.button whileTap={{ scale: 0.96 }} key={action.label} onClick={action.onClick} className="glass-card flex min-w-fit items-center gap-2 rounded-3xl px-4 py-3 font-black transition hover:-translate-y-0.5">
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-emerald-600 text-white">{action.icon}</span>{action.label}
        </motion.button>
      ))}
    </div>
  );
}

function SectionTitle({ eyebrow, title, action, onAction }: { eyebrow?: string; title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        {eyebrow && <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-300">{eyebrow}</p>}
        <h2 className="text-xl font-black tracking-tight sm:text-2xl">{title}</h2>
      </div>
      {action && <button onClick={onAction} className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-black text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">{action}</button>}
    </div>
  );
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full bg-gradient-to-r from-emerald-700 via-emerald-500 to-gold-400" />
    </div>
  );
}

function ProgressRing({ value, size, label, caption }: { value: number; size: number; label: string; caption: string }) {
  const radius = size / 2 - 12;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.22)" strokeWidth="14" fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={radius} stroke="url(#ring)" strokeWidth="14" fill="none" strokeLinecap="round" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: offset }} transition={{ duration: 1.1, ease: 'easeOut' }} />
        <defs><linearGradient id="ring"><stop offset="0%" stopColor="#f8d477" /><stop offset="100%" stopColor="#ffffff" /></linearGradient></defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-xs font-bold text-emerald-50/80">{caption}</p>
          <p className="mt-1 text-2xl font-black">{label}</p>
          <p className="text-sm font-black text-gold-400">{value}%</p>
        </div>
      </div>
    </div>
  );
}

function SavingsGrowthCard({ deposits }: { deposits: Deposit[] }) {
  const series = useMemo(() => getMonthlySeries(deposits, 6), [deposits]);
  const max = Math.max(...series.map((item) => item.value), 1);
  const points = series.map((item, index) => `${(index / Math.max(1, series.length - 1)) * 100},${100 - (item.value / max) * 82}`).join(' ');
  return (
    <div className="glass-card rounded-[2rem] p-5">
      <SectionTitle eyebrow="Analytics" title="Savings growth analytics" action="Live" />
      <div className="mt-5 rounded-[1.7rem] bg-white/70 p-4 dark:bg-white/5">
        <svg viewBox="0 0 100 100" className="h-56 w-full overflow-visible">
          {[20, 40, 60, 80].map((line) => <line key={line} x1="0" x2="100" y1={line} y2={line} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="0.5" />)}
          <polyline points={`0,100 ${points} 100,100`} fill="url(#area)" opacity="0.85" />
          <motion.polyline initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} points={points} fill="none" stroke="url(#line)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <defs>
            <linearGradient id="line"><stop stopColor="#047857" /><stop offset="1" stopColor="#34d399" /></linearGradient>
            <linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#10b981" stopOpacity="0.35" /><stop offset="1" stopColor="#10b981" stopOpacity="0.02" /></linearGradient>
          </defs>
        </svg>
        <div className="grid grid-cols-6 gap-2 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
          {series.map((item) => <span key={item.label}>{item.label}</span>)}
        </div>
      </div>
    </div>
  );
}

function RemindersCard({ reminders, challenges }: { reminders: Reminder[]; challenges: Challenge[] }) {
  return (
    <div className="glass-card rounded-[2rem] p-5">
      <SectionTitle eyebrow="Next" title="Upcoming reminders" />
      <div className="mt-4 space-y-3">
        {reminders.map((reminder) => {
          const challenge = challenges.find((item) => item.id === reminder.challengeId);
          return <ListRow key={reminder.id} icon="🔔" title={reminder.title} detail={`${challenge?.name ?? 'Challenge'} • ${longDate(reminder.date)}`} badge={reminder.status} />;
        })}
      </div>
    </div>
  );
}

function RecentDepositsCard({ deposits, challenges }: { deposits: Deposit[]; challenges: Challenge[] }) {
  return (
    <div className="glass-card rounded-[2rem] p-5">
      <SectionTitle eyebrow="Recent" title="Recent deposits" />
      <div className="mt-4 space-y-3">
        {deposits.map((deposit) => {
          const challenge = challenges.find((item) => item.id === deposit.challengeId);
          return <ListRow key={deposit.id} icon="💸" title={naira(deposit.amount)} detail={`${challenge?.name ?? 'Challenge'} • ${shortDate(deposit.date)}`} badge="Saved" />;
        })}
      </div>
    </div>
  );
}

function AchievementsCard({ unlocked }: { unlocked: typeof achievements }) {
  return (
    <div className="glass-card rounded-[2rem] p-5">
      <SectionTitle eyebrow="Rewards" title="Achievements" />
      <div className="mt-4 grid grid-cols-2 gap-3">
        {achievements.slice(0, 6).map((achievement) => {
          const isUnlocked = unlocked.some((item) => item.name === achievement.name);
          return (
            <div key={achievement.name} className={`rounded-3xl p-3 text-center shadow-soft ${isUnlocked ? 'gold-gradient text-slate-950' : 'bg-white/60 text-slate-400 grayscale dark:bg-white/5'}`}>
              <div className="text-3xl">{achievement.icon}</div>
              <p className="mt-1 text-xs font-black">{achievement.name}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ListRow({ icon, title, detail, badge }: { icon: string; title: string; detail: string; badge: string }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-white/65 p-3 dark:bg-white/5">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-100 text-xl dark:bg-emerald-400/10">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-black">{title}</p>
        <p className="truncate text-sm text-slate-500 dark:text-slate-400">{detail}</p>
      </div>
      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">{badge}</span>
    </div>
  );
}

function ActivityFeed({ activities }: { activities: Activity[] }) {
  return (
    <div className="glass-card rounded-[2rem] p-5">
      <SectionTitle eyebrow="Timeline" title="Recent activity feed" />
      <div className="mt-5 space-y-4">
        {activities.map((activity, index) => (
          <div key={activity.id} className="relative flex gap-3">
            {index !== activities.length - 1 && <div className="absolute left-5 top-12 h-full w-px bg-emerald-200 dark:bg-emerald-900" />}
            <span className="z-10 grid h-10 w-10 place-items-center rounded-2xl bg-emerald-600 text-white shadow-soft">{activity.icon}</span>
            <div className="rounded-3xl bg-white/65 p-3 dark:bg-white/5">
              <p className="font-black">{activity.title}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{activity.description}</p>
              <p className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-300">{shortDate(activity.date)} • {activity.type}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MotivationCard() {
  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-6 text-white shadow-premium dark:bg-white dark:text-slate-950">
      <div className="absolute right-4 top-4 text-7xl opacity-10">“</div>
      <p className="text-sm font-black uppercase tracking-[0.25em] text-emerald-300 dark:text-emerald-700">Motivation</p>
      <h3 className="mt-4 text-3xl font-black leading-tight">The future is created by what you save today.</h3>
      <p className="mt-4 text-white/70 dark:text-slate-600">Tiny consistent deposits become safety, options, and freedom. Keep going, Toyyibah.</p>
      <div className="mt-6 flex gap-3">
        <span className="rounded-full bg-white/10 px-4 py-2 text-sm font-black dark:bg-slate-100">Consistency</span>
        <span className="rounded-full bg-gold-400 px-4 py-2 text-sm font-black text-slate-950">Super Saver</span>
      </div>
    </div>
  );
}

function ChallengesScreen({ challenges, openDeposit, openCreate, editChallenge, selectChallenge, updateStatus, deleteChallenge }: {
  challenges: Challenge[];
  openDeposit: () => void;
  openCreate: () => void;
  editChallenge: (challenge: Challenge) => void;
  selectChallenge: (challenge: Challenge) => void;
  updateStatus: (id: string, status: ChallengeStatus) => void;
  deleteChallenge: (id: string) => void;
}) {
  const [filter, setFilter] = useState<ChallengeStatus | 'All'>('All');
  const filtered = challenges.filter((challenge) => filter === 'All' || challenge.status === filter);
  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-[2.35rem] border border-white/75 bg-white/72 p-5 shadow-premium backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/62 sm:p-6">
        <div className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full bg-emerald-300/35 blur-3xl dark:bg-emerald-500/10" />
        <div className="pointer-events-none absolute left-1/3 top-0 h-32 w-32 rounded-full bg-gold-400/20 blur-3xl" />
        <div className="relative grid gap-5 xl:grid-cols-[0.86fr_1.14fr] xl:items-stretch">
          <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-5 text-white shadow-premium dark:bg-white dark:text-slate-950">
            <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/30 blur-2xl" />
            <p className="text-xs font-black uppercase tracking-[0.26em] text-emerald-300 dark:text-emerald-700">Challenge Studio</p>
            <h2 className="relative mt-3 text-3xl font-black leading-tight">Pick a saving path that feels effortless.</h2>
            <p className="relative mt-3 text-sm leading-6 text-white/68 dark:text-slate-600">Curated plans with reminders, streaks, badges, milestones, and realistic goal pacing for Toyyibah.</p>
            <div className="relative mt-5 rounded-[1.7rem] border border-white/10 bg-white/10 p-4 backdrop-blur dark:border-slate-200 dark:bg-slate-50">
              <div className="flex items-center gap-3">
                <span className="grid h-14 w-14 place-items-center rounded-3xl gold-gradient text-3xl shadow-soft">🛡️</span>
                <div>
                  <p className="text-sm font-bold opacity-70">Recommended next</p>
                  <p className="text-xl font-black">Emergency Fund</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-black">
                <span className="rounded-2xl bg-white/10 px-2 py-2 dark:bg-slate-100">₦250k goal</span>
                <span className="rounded-2xl bg-white/10 px-2 py-2 dark:bg-slate-100">Weekly</span>
                <span className="rounded-2xl bg-white/10 px-2 py-2 dark:bg-slate-100">Critical</span>
              </div>
            </div>
            <button onClick={openCreate} className="relative mt-5 w-full rounded-3xl bg-gradient-to-r from-emerald-600 to-green-400 px-5 py-4 font-black text-white shadow-premium transition hover:-translate-y-0.5">Start a guided challenge</button>
          </div>
          <div>
            <SectionTitle eyebrow="Templates" title="Choose your savings challenge" action="New Challenge" onAction={openCreate} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {templates.map((template, itemIndex) => (
                <motion.button whileHover={{ y: -5, scale: 1.01 }} whileTap={{ scale: 0.98 }} key={template.name} onClick={openCreate} className={`group relative min-h-44 overflow-hidden rounded-[1.8rem] p-4 text-left shadow-soft transition ${itemIndex === 0 ? 'bg-gradient-to-br from-emerald-900 via-emerald-700 to-green-400 text-white' : 'bg-white/76 hover:shadow-premium dark:bg-white/[0.06]'}`}>
                  <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/20 blur-2xl transition group-hover:scale-125" />
                  <span className={`relative grid h-14 w-14 place-items-center rounded-3xl bg-gradient-to-br ${template.color} text-3xl shadow-soft`}>{template.icon}</span>
                  <p className="relative mt-4 font-black leading-tight">{template.name}</p>
                  <p className={`relative mt-2 line-clamp-2 text-xs leading-5 ${itemIndex === 0 ? 'text-emerald-50/82' : 'text-slate-500 dark:text-slate-400'}`}>{template.description}</p>
                  <div className="relative mt-4 flex items-center justify-between gap-2 text-[0.68rem] font-black">
                    <span className={`rounded-full px-2.5 py-1 ${itemIndex === 0 ? 'bg-white/18' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200'}`}>{template.frequency}</span>
                    <span className={itemIndex === 0 ? 'text-gold-400' : 'text-emerald-600 dark:text-emerald-300'}>{naira(template.defaultGoal)}</span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['All', 'Active', 'In Progress', 'Completed', 'Paused', 'Missed Deposit', 'Archived'] as const).map((status) => (
          <button key={status} onClick={() => setFilter(status)} className={`rounded-full px-4 py-2 text-sm font-black transition ${filter === status ? 'bg-emerald-600 text-white shadow-soft' : 'glass-card text-slate-600 dark:text-slate-300'}`}>{status}</button>
        ))}
      </div>

      {filtered.length === 0 ? <EmptyState title="No challenges here yet" copy="Create a challenge or change your filter to keep your savings momentum visible." action="Create Challenge" onAction={openCreate} /> : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((challenge) => (
            <ChallengeCard key={challenge.id} challenge={challenge} openDeposit={openDeposit} editChallenge={editChallenge} selectChallenge={selectChallenge} updateStatus={updateStatus} deleteChallenge={deleteChallenge} />
          ))}
        </div>
      )}
    </div>
  );
}

function ChallengeCard({ challenge, openDeposit, editChallenge, selectChallenge, updateStatus, deleteChallenge }: {
  challenge: Challenge;
  openDeposit: () => void;
  editChallenge: (challenge: Challenge) => void;
  selectChallenge: (challenge: Challenge) => void;
  updateStatus: (id: string, status: ChallengeStatus) => void;
  deleteChallenge: (id: string) => void;
}) {
  const progress = progressOf(challenge);
  return (
    <motion.article whileHover={{ y: -5 }} className="glass-card overflow-hidden rounded-[2rem] p-4">
      <div className={`relative overflow-hidden rounded-[1.7rem] bg-gradient-to-br ${challenge.color} p-4 text-white shadow-soft`}>
        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/20 blur-xl" />
        <div className="relative flex items-start justify-between gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-3xl bg-white/20 text-3xl backdrop-blur">{challenge.icon}</span>
          <div className="flex flex-col items-end gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-black ${statusStyles[challenge.status]} bg-white/90 dark:bg-slate-950/70`}>{challenge.status}</span>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-black backdrop-blur">{challenge.priority}</span>
          </div>
        </div>
        <h3 className="relative mt-5 text-2xl font-black">{challenge.name}</h3>
        <p className="relative text-sm text-white/80">{challenge.template} • {challenge.frequency}</p>
      </div>
      <div className="p-2 pt-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Saved</p>
            <p className="text-2xl font-black">{naira(challenge.saved)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Goal</p>
            <p className="font-black">{naira(challenge.goal)}</p>
          </div>
        </div>
        <ProgressBar value={progress} />
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <MiniStat label="Progress" value={`${progress}%`} />
          <MiniStat label="Streak" value={`${challenge.streak}d`} />
          <MiniStat label="Badges" value={`${challenge.milestones.length}`} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={openDeposit} className="flex-1 rounded-2xl bg-emerald-600 px-3 py-3 text-sm font-black text-white shadow-soft">Add Deposit</button>
          <button onClick={() => selectChallenge(challenge)} className="rounded-2xl bg-slate-100 px-3 py-3 text-sm font-black dark:bg-white/10">Details</button>
          <button onClick={() => editChallenge(challenge)} className="rounded-2xl bg-slate-100 px-3 py-3 text-sm font-black dark:bg-white/10">Edit</button>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button onClick={() => updateStatus(challenge.id, challenge.status === 'Paused' ? 'Active' : 'Paused')} className="rounded-2xl bg-white/70 px-2 py-2 text-xs font-black text-slate-600 dark:bg-white/5 dark:text-slate-300">{challenge.status === 'Paused' ? 'Resume' : 'Pause'}</button>
          <button onClick={() => updateStatus(challenge.id, 'Completed')} className="rounded-2xl bg-gold-400/40 px-2 py-2 text-xs font-black text-amber-700 dark:text-gold-400">Complete</button>
          <button onClick={() => deleteChallenge(challenge.id)} className="rounded-2xl bg-rose-100 px-2 py-2 text-xs font-black text-rose-700 dark:bg-rose-400/10 dark:text-rose-200">Delete</button>
        </div>
      </div>
    </motion.article>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-white/70 p-3 dark:bg-white/5"><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="font-black">{value}</p></div>;
}

function CalendarScreen({ data, month, setMonth, openDeposit }: { data: SavoraData; month: Date; setMonth: (date: Date) => void; openDeposit: () => void }) {
  const days = buildCalendar(month);
  const monthLabel = new Intl.DateTimeFormat('en-NG', { month: 'long', year: 'numeric' }).format(month);
  const events = getCalendarEvents(data);
  const currentMonthEvents = events.filter((event) => new Date(event.date).getMonth() === month.getMonth() && new Date(event.date).getFullYear() === month.getFullYear()).sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const changeMonth = (offset: number) => {
    const next = new Date(month);
    next.setMonth(month.getMonth() + offset);
    setMonth(next);
  };
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_0.8fr]">
      <div className="glass-card rounded-[2rem] p-5">
        <div className="flex items-center justify-between gap-3">
          <SectionTitle eyebrow="Calendar" title={monthLabel} />
          <div className="flex gap-2">
            <button onClick={() => changeMonth(-1)} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/70 font-black dark:bg-white/5">‹</button>
            <button onClick={() => changeMonth(1)} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/70 font-black dark:bg-white/5">›</button>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-7 gap-2 text-center text-xs font-black text-slate-500 dark:text-slate-400">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day}>{day}</span>)}
        </div>
        <div className="mt-3 grid grid-cols-7 gap-2">
          {days.map((day, index) => {
            const dayEvents = events.filter((event) => event.date === day.iso);
            return (
              <button key={`${day.iso}-${index}`} className={`calendar-cell rounded-2xl p-1 text-sm font-black transition ${day.inMonth ? 'bg-white/70 shadow-soft dark:bg-white/5' : 'bg-white/30 text-slate-300 dark:bg-white/[0.02] dark:text-slate-700'} ${day.iso === todayIso() ? 'ring-2 ring-emerald-500' : ''}`}>
                <span>{day.date.getDate()}</span>
                <div className="mt-1 flex justify-center gap-0.5">
                  {dayEvents.slice(0, 3).map((event) => <span key={event.id} className={`h-1.5 w-1.5 rounded-full ${event.kind === 'Deposit' ? 'bg-emerald-500' : event.kind === 'Reminder' ? 'bg-gold-500' : 'bg-slate-500'}`} />)}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Legend color="bg-emerald-500" label="Deposit dates" />
          <Legend color="bg-gold-500" label="Reminder notifications" />
          <Legend color="bg-slate-500" label="Milestones and goals" />
        </div>
      </div>
      <div className="space-y-5">
        <div className="rounded-[2rem] bg-slate-950 p-5 text-white shadow-premium dark:bg-white dark:text-slate-950">
          <SectionTitle eyebrow="Reminder" title="Upcoming savings reminders" action="Add Deposit" onAction={openDeposit} />
          <p className="mt-4 text-white/70 dark:text-slate-600">Calendar combines deposits, reminder notifications, challenge milestones, goal completion dates, and activity logs.</p>
        </div>
        <div className="glass-card rounded-[2rem] p-5">
          <SectionTitle eyebrow="Events" title="This month" />
          <div className="mt-4 space-y-3">
            {currentMonthEvents.length === 0 ? <EmptyInline copy="No events in this month yet." /> : currentMonthEvents.slice(0, 10).map((event) => <ListRow key={event.id} icon={event.icon} title={event.title} detail={`${longDate(event.date)} • ${event.kind}`} badge={event.kind} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return <span className="flex items-center gap-2 text-sm font-bold text-slate-500 dark:text-slate-400"><span className={`h-2.5 w-2.5 rounded-full ${color}`} />{label}</span>;
}

function AnalyticsScreen({ data, totals }: { data: SavoraData; totals: ReturnType<typeof useDashboardTotals> }) {
  const monthly = getMonthlySeries(data.deposits, 6);
  const weekly = getWeeklySeries(data.deposits);
  const byChallenge = data.challenges.map((challenge) => ({ label: challenge.name, value: challenge.saved, color: challenge.color, icon: challenge.icon }));
  const maxMonthly = Math.max(...monthly.map((item) => item.value), 1);
  const completedRate = data.challenges.length ? Math.round((data.challenges.filter((challenge) => challenge.status === 'Completed' || challenge.saved >= challenge.goal).length / data.challenges.length) * 100) : 0;
  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon="📈" label="Yearly Savings" value={naira(data.deposits.reduce((sum, deposit) => sum + deposit.amount, 0))} accent="text-emerald-600" />
        <MetricCard icon="🧭" label="Goal Progress" value={`${totals.completion}%`} accent="text-gold-500" />
        <MetricCard icon="✅" label="Completion Rate" value={`${completedRate}%`} accent="text-emerald-600" />
        <MetricCard icon="🔁" label="Deposit Frequency" value={`${data.deposits.length} logs`} accent="text-slate-700 dark:text-slate-100" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_0.85fr]">
        <div className="glass-card rounded-[2rem] p-5">
          <SectionTitle eyebrow="Monthly" title="Monthly savings" />
          <div className="mt-6 flex h-72 items-end gap-3 rounded-[1.7rem] bg-white/70 p-4 dark:bg-white/5">
            {monthly.map((item) => (
              <div key={item.label} className="flex flex-1 flex-col items-center gap-2">
                <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(8, (item.value / maxMonthly) * 100)}%` }} className="w-full rounded-t-3xl bg-gradient-to-t from-emerald-700 to-emerald-300 shadow-soft" />
                <span className="text-xs font-black text-slate-500 dark:text-slate-400">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-card rounded-[2rem] p-5">
          <SectionTitle eyebrow="Breakdown" title="Savings by challenge" />
          <DonutChart items={byChallenge} />
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <LineChart title="Weekly savings" series={weekly} />
        <LineChart title="Deposit frequency" series={weekly.map((item) => ({ ...item, value: Math.max(1, Math.round(item.value / 25000)) }))} />
      </div>
    </div>
  );
}

function DonutChart({ items }: { items: { label: string; value: number; color: string; icon: string }[] }) {
  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  let offset = 25;
  return (
    <div className="mt-5 grid gap-5 md:grid-cols-[auto_1fr] md:items-center">
      <svg viewBox="0 0 42 42" className="mx-auto h-56 w-56 -rotate-90">
        <circle cx="21" cy="21" r="15.9" fill="transparent" stroke="currentColor" strokeWidth="7" className="text-slate-100 dark:text-slate-800" />
        {items.map((item, index) => {
          const length = (item.value / total) * 100;
          const segment = <circle key={item.label} cx="21" cy="21" r="15.9" fill="transparent" stroke={['#047857', '#10b981', '#34d399', '#f7b731', '#065f46', '#94a3b8'][index % 6]} strokeWidth="7" strokeDasharray={`${length} ${100 - length}`} strokeDashoffset={offset} />;
          offset -= length;
          return segment;
        })}
      </svg>
      <div className="space-y-2">
        {items.map((item, index) => <ListRow key={item.label} icon={item.icon} title={item.label} detail={naira(item.value)} badge={`${Math.round((item.value / total) * 100)}%`} />)}
      </div>
    </div>
  );
}

function LineChart({ title, series }: { title: string; series: { label: string; value: number }[] }) {
  const max = Math.max(...series.map((item) => item.value), 1);
  const points = series.map((item, index) => `${(index / Math.max(1, series.length - 1)) * 100},${100 - (item.value / max) * 80}`).join(' ');
  return (
    <div className="glass-card rounded-[2rem] p-5">
      <SectionTitle eyebrow="Trend" title={title} />
      <div className="mt-5 rounded-[1.7rem] bg-white/70 p-4 dark:bg-white/5">
        <svg viewBox="0 0 100 100" className="h-56 w-full overflow-visible">
          <motion.polyline initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1 }} points={points} fill="none" stroke="#059669" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {series.map((item, index) => <circle key={item.label} cx={(index / Math.max(1, series.length - 1)) * 100} cy={100 - (item.value / max) * 80} r="2.3" fill="#f7b731" />)}
        </svg>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-black text-slate-500 dark:text-slate-400">{series.map((item) => <span key={item.label}>{item.label}</span>)}</div>
      </div>
    </div>
  );
}

function HistoryScreen({ data }: { data: SavoraData }) {
  const timeline = [...data.activities, ...data.deposits.map((deposit) => ({ id: deposit.id, challengeId: deposit.challengeId, date: deposit.date, icon: '💸', title: `${naira(deposit.amount)} deposit`, description: deposit.note, type: 'Deposit' as const }))]
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="glass-card rounded-[2rem] p-5">
        <SectionTitle eyebrow="History" title="Complete deposit history" />
        <div className="mt-4 space-y-3">
          {[...data.deposits].sort((a, b) => +new Date(b.date) - +new Date(a.date)).map((deposit) => {
            const challenge = data.challenges.find((item) => item.id === deposit.challengeId);
            return <ListRow key={deposit.id} icon="💸" title={naira(deposit.amount)} detail={`${challenge?.name ?? 'Challenge'} • ${deposit.note}`} badge={shortDate(deposit.date)} />;
          })}
        </div>
      </div>
      <div className="glass-card rounded-[2rem] p-5">
        <SectionTitle eyebrow="Timeline" title="Savings timeline" />
        <div className="mt-5 space-y-4">
          {timeline.map((item, index) => (
            <div key={`${item.type}-${item.id}`} className="relative flex gap-4">
              {index !== timeline.length - 1 && <div className="absolute left-6 top-14 h-full w-px bg-emerald-200 dark:bg-emerald-900" />}
              <span className="z-10 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600 text-xl text-white shadow-soft">{item.icon}</span>
              <div className="flex-1 rounded-3xl bg-white/70 p-4 dark:bg-white/5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-black">{item.title}</p>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">{item.type}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.description}</p>
                <p className="mt-2 text-xs font-bold text-slate-400">{longDate(item.date)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProfileScreen({ data, totals, achievements: unlocked, allAchievements, theme, setTheme, installPrompt, installApp, resetSamples }: {
  data: SavoraData;
  totals: ReturnType<typeof useDashboardTotals>;
  achievements: typeof achievements;
  allAchievements: typeof achievements;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  installPrompt: BeforeInstallPromptEvent | null;
  installApp: () => void;
  resetSamples: () => void;
}) {
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches;
  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-6 text-white shadow-premium dark:bg-white dark:text-slate-950">
        <div className="absolute inset-x-0 top-0 h-28 lux-gradient opacity-80" />
        <div className="relative mt-16 text-center">
          <div className="mx-auto grid h-28 w-28 place-items-center rounded-full border-4 border-white bg-gradient-to-br from-emerald-200 to-gold-400 text-5xl shadow-premium">T</div>
          <h2 className="mt-4 text-3xl font-black">Toyyibah</h2>
          <p className="text-white/65 dark:text-slate-600">Premium Saver • Welcome back, Toyyibah 👋</p>
        </div>
      </div>
      {isIos && <div className="browser-only rounded-[2rem] border border-gold-400/40 bg-gold-400/20 p-5 text-sm font-bold text-amber-800 dark:text-gold-400">iPhone Safari: tap Share, then choose “Add to Home Screen” to install Savora as an app.</div>}
      <div className="grid gap-5 xl:grid-cols-3">
        <MetricCard icon="💚" label="Total Savings" value={naira(totals.totalSavings)} accent="text-emerald-600" />
        <MetricCard icon="🏅" label="Total Badges" value={String(unlocked.length)} accent="text-gold-500" />
        <MetricCard icon="🎯" label="Challenges" value={String(data.challenges.length)} accent="text-slate-700 dark:text-slate-100" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_0.8fr]">
        <div className="glass-card rounded-[2rem] p-5">
          <SectionTitle eyebrow="Badges" title="Badges & achievements" />
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {allAchievements.map((achievement) => {
              const isUnlocked = unlocked.some((item) => item.name === achievement.name);
              return (
                <div key={achievement.name} className={`rounded-[1.7rem] p-4 text-center shadow-soft ${isUnlocked ? 'bg-white/80 dark:bg-white/10' : 'bg-slate-100 text-slate-400 grayscale dark:bg-white/5'}`}>
                  <div className={`mx-auto grid h-16 w-16 place-items-center rounded-3xl text-3xl ${isUnlocked ? 'gold-gradient' : 'bg-slate-200 dark:bg-slate-800'}`}>{achievement.icon}</div>
                  <p className="mt-3 font-black">{achievement.name}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isUnlocked ? 'Unlocked' : achievement.description}</p>
                </div>
              );
            })}
          </div>
        </div>
        <div className="space-y-5">
          <div className="glass-card rounded-[2rem] p-5">
            <SectionTitle eyebrow="Settings" title="Profile & app settings" />
            <div className="mt-4 space-y-3">
              <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="flex w-full items-center justify-between rounded-3xl bg-white/70 p-4 font-black dark:bg-white/5"><span>{theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}</span><span>›</span></button>
              {installPrompt && <button onClick={installApp} className="browser-only flex w-full items-center justify-between rounded-3xl bg-emerald-600 p-4 font-black text-white"><span>📲 Install App</span><span>›</span></button>}
              <button onClick={resetSamples} className="flex w-full items-center justify-between rounded-3xl bg-white/70 p-4 font-black dark:bg-white/5"><span>♻️ Restore sample data</span><span>›</span></button>
            </div>
          </div>
          <div className="glass-card rounded-[2rem] p-5">
            <SectionTitle eyebrow="Offline" title="PWA ready" />
            <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">Savora stores data locally with the versioned key <span className="font-black text-emerald-600">savora.data.v1</span> and works offline after your first visit.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DepositModal({ challenges, onClose, onSave }: { challenges: Challenge[]; onClose: () => void; onSave: (payload: { challengeId: string; amount: number; date: string; note: string }) => void }) {
  const [challengeId, setChallengeId] = useState(challenges[0]?.id ?? '');
  const [amount, setAmount] = useState(25000);
  const [date, setDate] = useState(todayIso());
  const [note, setNote] = useState('Consistent savings deposit');
  const challenge = challenges.find((item) => item.id === challengeId);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!challengeId || amount <= 0) return;
    onSave({ challengeId, amount, date, note });
    onClose();
  };

  return (
    <ModalShell title="Add Deposit" onClose={onClose} dark>
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="text-sm font-black">Challenge</span><select value={challengeId} onChange={(event) => setChallengeId(event.target.value)} className="mt-2 w-full rounded-3xl border border-white/20 bg-white/10 p-4 font-black outline-none"><option className="text-slate-950" value="">Select challenge</option>{challenges.map((item) => <option className="text-slate-950" key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <div className="rounded-[2rem] bg-white p-5 text-center text-slate-950 dark:bg-slate-100">
          <p className="text-sm font-bold text-slate-500">Add to {challenge?.name ?? 'challenge'}</p>
          <div className="mt-2 text-5xl font-black">{naira(amount)}</div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[5000, 10000, 25000, 50000, 100000, 150000].map((quick) => <button type="button" key={quick} onClick={() => setAmount(quick)} className="rounded-2xl bg-slate-100 px-3 py-2 text-sm font-black">{naira(quick)}</button>)}
          </div>
        </div>
        <label className="block"><span className="text-sm font-black">Custom amount</span><input type="number" min="1" value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="mt-2 w-full rounded-3xl border border-white/20 bg-white/10 p-4 font-black outline-none" /></label>
        <label className="block"><span className="text-sm font-black">Date</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 w-full rounded-3xl border border-white/20 bg-white/10 p-4 font-black outline-none" /></label>
        <label className="block"><span className="text-sm font-black">Note</span><textarea value={note} onChange={(event) => setNote(event.target.value)} className="mt-2 w-full rounded-3xl border border-white/20 bg-white/10 p-4 font-semibold outline-none" rows={3} /></label>
        <button className="w-full rounded-3xl bg-gradient-to-r from-emerald-700 to-green-400 p-4 font-black text-white shadow-premium">Deposit</button>
      </form>
    </ModalShell>
  );
}

function ChallengeModal({ editing, onClose, onSave }: { editing: Challenge | null; onClose: () => void; onSave: (challenge: Challenge) => void }) {
  const [templateName, setTemplateName] = useState(editing?.template ?? templates[0].name);
  const selectedTemplate = templates.find((item) => item.name === templateName) ?? templates[0];
  const [name, setName] = useState(editing?.name ?? selectedTemplate.name.replace(' Savings Challenge', ''));
  const [goal, setGoal] = useState(editing?.goal ?? selectedTemplate.defaultGoal);
  const [frequency, setFrequency] = useState<Frequency>(editing?.frequency ?? selectedTemplate.frequency);
  const [priority, setPriority] = useState<Priority>(editing?.priority ?? selectedTemplate.priority);
  const [status, setStatus] = useState<ChallengeStatus>(editing?.status ?? 'Active');
  const [startDate, setStartDate] = useState(editing?.startDate ?? todayIso());
  const [endDate, setEndDate] = useState(editing?.endDate ?? addDays(90));
  const [category, setCategory] = useState(editing?.category ?? 'Personal Goal');
  const [reminder, setReminder] = useState(editing?.reminder ?? 'Every Friday at 9:00 AM');
  const [notes, setNotes] = useState(editing?.notes ?? selectedTemplate.description);

  const applyTemplate = (template: Template) => {
    setTemplateName(template.name);
    if (!editing) {
      setName(template.name.replace(' Savings Challenge', ''));
      setGoal(template.defaultGoal);
      setFrequency(template.frequency);
      setPriority(template.priority);
      setNotes(template.description);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const template = templates.find((item) => item.name === templateName) ?? selectedTemplate;
    onSave({
      id: editing?.id ?? uid('challenge'),
      name,
      template: template.name,
      goal,
      saved: editing?.saved ?? 0,
      startDate,
      endDate,
      frequency,
      status,
      priority,
      icon: editing?.icon ?? template.icon,
      color: editing?.color ?? template.color,
      category,
      reminder,
      notes,
      streak: editing?.streak ?? 0,
      milestones: editing?.milestones ?? [],
    });
    onClose();
  };

  return (
    <ModalShell title={editing ? 'Edit Challenge' : 'Create Challenge'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-4 text-white shadow-premium dark:bg-white dark:text-slate-950 sm:p-5">
          <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-400/25 blur-2xl" />
          <div className="absolute bottom-0 left-0 h-24 w-24 rounded-full bg-gold-400/15 blur-2xl" />
          <div className="relative flex items-start gap-4">
            <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-[1.5rem] bg-gradient-to-br ${selectedTemplate.color} text-4xl shadow-soft`}>{selectedTemplate.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-[0.24em] text-emerald-300 dark:text-emerald-700">Selected Plan</p>
              <h3 className="mt-1 text-2xl font-black leading-tight">{selectedTemplate.name}</h3>
              <p className="mt-2 text-sm leading-6 text-white/68 dark:text-slate-600">{selectedTemplate.description}</p>
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-2 text-center text-xs font-black">
            <span className="rounded-2xl bg-white/10 px-2 py-2 dark:bg-slate-100">{selectedTemplate.frequency}</span>
            <span className="rounded-2xl bg-white/10 px-2 py-2 dark:bg-slate-100">{selectedTemplate.priority}</span>
            <span className="rounded-2xl bg-white/10 px-2 py-2 text-gold-400 dark:bg-slate-100 dark:text-amber-700">{naira(selectedTemplate.defaultGoal)}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {templates.map((template) => {
            const isSelected = templateName === template.name;
            return (
              <motion.button whileHover={{ y: -4 }} whileTap={{ scale: 0.97 }} key={template.name} type="button" onClick={() => applyTemplate(template)} className={`relative overflow-hidden rounded-[1.6rem] border p-3 text-left shadow-soft transition ${isSelected ? 'border-emerald-400 bg-emerald-600 text-white ring-4 ring-emerald-300/30' : 'border-white/70 bg-white/76 hover:border-emerald-200 dark:border-white/10 dark:bg-white/[0.06]'}`}>
                <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${template.color} text-2xl shadow-soft`}>{template.icon}</span>
                <p className="mt-3 line-clamp-2 text-xs font-black leading-tight">{template.name}</p>
                <p className={`mt-1 text-[0.65rem] font-bold ${isSelected ? 'text-emerald-50' : 'text-slate-500 dark:text-slate-400'}`}>{template.frequency}</p>
                {isSelected && <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-white text-xs text-emerald-700">✓</span>}
              </motion.button>
            );
          })}
        </div>
        <FormInput label="Challenge name" value={name} onChange={setName} />
        <FormInput label="Goal amount" type="number" value={String(goal)} onChange={(value) => setGoal(Number(value))} />
        <div className="grid grid-cols-2 gap-3"><FormInput label="Start date" type="date" value={startDate} onChange={setStartDate} /><FormInput label="Goal date" type="date" value={endDate} onChange={setEndDate} /></div>
        <div className="grid grid-cols-2 gap-3">
          <FormSelect label="Frequency" value={frequency} onChange={(value) => setFrequency(value as Frequency)} options={['Daily', 'Weekly', 'Monthly', 'Custom']} />
          <FormSelect label="Priority" value={priority} onChange={(value) => setPriority(value as Priority)} options={['Low', 'Medium', 'High', 'Critical']} />
        </div>
        <div className="grid grid-cols-2 gap-3"><FormSelect label="Status" value={status} onChange={(value) => setStatus(value as ChallengeStatus)} options={['Active', 'In Progress', 'Completed', 'Paused', 'Missed Deposit', 'Archived']} /><FormInput label="Category" value={category} onChange={setCategory} /></div>
        <FormInput label="Deposit reminder" value={reminder} onChange={setReminder} />
        <label className="block"><span className="text-sm font-black text-slate-600 dark:text-slate-300">Notes</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-2 w-full rounded-3xl border border-slate-200 bg-white/80 p-4 font-semibold outline-none transition focus:border-emerald-300 dark:border-white/10 dark:bg-white/5" rows={3} /></label>
        <button className="w-full rounded-3xl bg-gradient-to-r from-emerald-800 to-green-400 p-4 font-black text-white shadow-premium">{editing ? 'Save Challenge' : 'Create Challenge'}</button>
      </form>
    </ModalShell>
  );
}

function FormInput({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <label className="block"><span className="text-sm font-black text-slate-600 dark:text-slate-300">{label}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 w-full rounded-3xl border border-slate-200 bg-white/80 p-4 font-black outline-none transition focus:border-emerald-300 dark:border-white/10 dark:bg-white/5" /></label>;
}

function FormSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return <label className="block"><span className="text-sm font-black text-slate-600 dark:text-slate-300">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 w-full rounded-3xl border border-slate-200 bg-white/80 p-4 font-black outline-none transition focus:border-emerald-300 dark:border-white/10 dark:bg-white/5">{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
}

function ChallengeDetailModal({ challenge, deposits, activities, onClose, onDeposit, onEdit }: { challenge: Challenge; deposits: Deposit[]; activities: Activity[]; onClose: () => void; onDeposit: () => void; onEdit: () => void }) {
  return (
    <ModalShell title="Challenge Details" onClose={onClose}>
      <div className="space-y-5">
        <div className={`rounded-[2rem] bg-gradient-to-br ${challenge.color} p-5 text-white shadow-premium`}>
          <div className="flex items-start justify-between"><span className="text-5xl">{challenge.icon}</span><span className={`rounded-full px-3 py-1 text-xs font-black ${statusStyles[challenge.status]}`}>{challenge.status}</span></div>
          <h2 className="mt-5 text-3xl font-black">{challenge.name}</h2>
          <p className="text-white/80">{challenge.template} • {challenge.priority} priority</p>
          <div className="mt-5 grid grid-cols-2 gap-3"><MiniHeroStat label="Saved" value={naira(challenge.saved)} /><MiniHeroStat label="Remaining Goal" value={naira(Math.max(0, challenge.goal - challenge.saved))} /></div>
          <ProgressBar value={progressOf(challenge)} />
        </div>
        <div className="grid grid-cols-3 gap-3"><MiniStat label="Completed" value={`${progressOf(challenge)}%`} /><MiniStat label="Streak" value={`${challenge.streak}d`} /><MiniStat label="Milestones" value={`${challenge.milestones.length}`} /></div>
        <div className="flex gap-2"><button onClick={onDeposit} className="flex-1 rounded-3xl bg-emerald-600 p-4 font-black text-white shadow-soft">Add Deposit</button><button onClick={onEdit} className="rounded-3xl bg-slate-100 px-6 py-4 font-black dark:bg-white/10">Edit</button></div>
        <div><SectionTitle eyebrow="Profile" title="Complete challenge profile" /><div className="mt-3 rounded-3xl bg-white/70 p-4 text-sm leading-7 text-slate-600 dark:bg-white/5 dark:text-slate-300"><p><b>Category:</b> {challenge.category}</p><p><b>Dates:</b> {shortDate(challenge.startDate)} — {shortDate(challenge.endDate)}</p><p><b>Reminder:</b> {challenge.reminder}</p><p><b>Notes:</b> {challenge.notes}</p></div></div>
        <div><SectionTitle eyebrow="Milestones" title="Milestones achieved" /><div className="mt-3 flex flex-wrap gap-2">{challenge.milestones.map((milestone) => <span key={milestone} className="rounded-full bg-gold-400/30 px-3 py-2 text-sm font-black text-amber-700 dark:text-gold-400">🏅 {milestone}</span>)}</div></div>
        <div><SectionTitle eyebrow="Deposits" title="Deposit history" /><div className="mt-3 space-y-2">{deposits.map((deposit) => <ListRow key={deposit.id} icon="💸" title={naira(deposit.amount)} detail={deposit.note} badge={shortDate(deposit.date)} />)}</div></div>
        <div><SectionTitle eyebrow="Activity" title="Challenge activity logs" /><div className="mt-3 space-y-2">{activities.map((activity) => <ListRow key={activity.id} icon={activity.icon} title={activity.title} detail={activity.description} badge={shortDate(activity.date)} />)}</div></div>
      </div>
    </ModalShell>
  );
}

function NotificationCenter({ reminders, activities, challenges, onClose }: { reminders: Reminder[]; activities: Activity[]; challenges: Challenge[]; onClose: () => void }) {
  return (
    <ModalShell title="Notification Center" onClose={onClose}>
      <div className="space-y-5">
        <div className="rounded-[2rem] bg-emerald-600 p-5 text-white shadow-premium"><h3 className="text-2xl font-black">Milestone celebrations and reminders</h3><p className="mt-2 text-emerald-50">Stay on track with upcoming savings reminders and recent wins.</p></div>
        <div><SectionTitle eyebrow="Reminders" title="Deposit reminders" /><div className="mt-3 space-y-2">{reminders.map((reminder) => { const challenge = challenges.find((item) => item.id === reminder.challengeId); return <ListRow key={reminder.id} icon="🔔" title={reminder.title} detail={`${challenge?.name ?? 'Challenge'} • ${longDate(reminder.date)}`} badge={reminder.status} />; })}</div></div>
        <div><SectionTitle eyebrow="Recent" title="Recent activity" /><div className="mt-3 space-y-2">{activities.slice(0, 8).map((activity) => <ListRow key={activity.id} icon={activity.icon} title={activity.title} detail={activity.description} badge={activity.type} />)}</div></div>
      </div>
    </ModalShell>
  );
}

function ModalShell({ title, onClose, children, dark = false }: { title: string; onClose: () => void; children: React.ReactNode; dark?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-end bg-slate-950/45 p-0 backdrop-blur-sm sm:place-items-center sm:p-4">
      <motion.div initial={{ y: 80, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 80, scale: 0.98 }} transition={{ type: 'spring', damping: 24, stiffness: 260 }} className={`max-h-[92vh] w-full max-w-2xl overflow-auto rounded-t-[2.2rem] p-5 shadow-premium sm:rounded-[2.2rem] ${dark ? 'bg-slate-950 text-white' : 'bg-white text-slate-950 dark:bg-slate-950 dark:text-white'}`}>
        <div className="sticky top-0 z-10 mb-5 flex items-center justify-between gap-3 bg-inherit pb-3">
          <h2 className="text-2xl font-black">{title}</h2>
          <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-xl font-black dark:bg-white/10">×</button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

function EmptyState({ title, copy, action, onAction }: { title: string; copy: string; action: string; onAction: () => void }) {
  return <div className="glass-card rounded-[2rem] p-10 text-center"><div className="text-6xl">🌱</div><h3 className="mt-4 text-2xl font-black">{title}</h3><p className="mx-auto mt-2 max-w-md text-slate-500 dark:text-slate-400">{copy}</p><button onClick={onAction} className="mt-6 rounded-3xl bg-emerald-600 px-6 py-3 font-black text-white shadow-soft">{action}</button></div>;
}

function EmptyInline({ copy }: { copy: string }) {
  return <div className="rounded-3xl bg-white/60 p-5 text-center font-bold text-slate-500 dark:bg-white/5 dark:text-slate-400">{copy}</div>;
}

function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {Array.from({ length: 42 }).map((_, index) => (
        <motion.span key={index} initial={{ y: -20, x: `${Math.random() * 100}vw`, rotate: 0, opacity: 1 }} animate={{ y: '110vh', rotate: 720, opacity: 0.9 }} transition={{ duration: 1.6 + Math.random() * 0.5, ease: 'easeOut' }} className="absolute top-0 h-3 w-3 rounded-sm" style={{ background: ['#10b981', '#34d399', '#f7b731', '#ffffff', '#047857'][index % 5] }} />
      ))}
    </div>
  );
}

function getMonthlySeries(deposits: Deposit[], count: number) {
  const now = new Date();
  return Array.from({ length: count }).map((_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    const value = deposits.filter((deposit) => {
      const depositDate = new Date(deposit.date);
      return depositDate.getMonth() === date.getMonth() && depositDate.getFullYear() === date.getFullYear();
    }).reduce((sum, deposit) => sum + deposit.amount, 0);
    return { label: new Intl.DateTimeFormat('en-NG', { month: 'short' }).format(date), value };
  });
}

function getWeeklySeries(deposits: Deposit[]) {
  const labels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  return labels.map((label, day) => ({ label, value: deposits.filter((deposit) => new Date(deposit.date).getDay() === day).reduce((sum, deposit) => sum + deposit.amount, 0) }));
}

function buildCalendar(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  return Array.from({ length: 42 }).map((_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return { date, iso: date.toISOString().slice(0, 10), inMonth: date.getMonth() === month.getMonth() };
  });
}

function getCalendarEvents(data: SavoraData) {
  const deposits = data.deposits.map((deposit) => {
    const challenge = data.challenges.find((item) => item.id === deposit.challengeId);
    return { id: deposit.id, date: deposit.date, icon: '💸', title: `${naira(deposit.amount)} deposited to ${challenge?.name ?? 'challenge'}`, kind: 'Deposit' };
  });
  const reminders = data.reminders.map((reminder) => ({ id: reminder.id, date: reminder.date, icon: '🔔', title: reminder.title, kind: 'Reminder' }));
  const milestones = data.challenges.flatMap((challenge) => [
    ...challenge.milestones.map((milestone, index) => ({ id: `${challenge.id}-milestone-${index}`, date: addDays(index - 4), icon: '🏅', title: `${challenge.name}: ${milestone}`, kind: 'Milestone' })),
    { id: `${challenge.id}-goal`, date: challenge.endDate, icon: '🎯', title: `${challenge.name} goal completion date`, kind: 'Goal' },
  ]);
  return [...deposits, ...reminders, ...milestones];
}

export default App;
