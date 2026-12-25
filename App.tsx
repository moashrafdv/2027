import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Home, CalendarDays, User, LayoutGrid, Plus, Pencil, Trash2, Check, X,
  Moon, Salad, Droplets, Smartphone, Leaf, Dumbbell, NotebookPen, Music, Languages,
  BookOpen, ListTodo, Sparkles, ArrowUpRight, ArrowDownRight, Target, Wallet,
  ListChecks, CalendarRange, History, Flame, ChevronDown,
} from 'lucide-react';

/* ---------------- types & helpers ---------------- */
type Entity = { key: string; recordId?: string; kind: string; [k: string]: any };
type Tab = '2027' | 'habits' | 'money' | 'lists';
type SubTab = 'goals' | 'yearmap' | 'lookback';

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };
const parseISO = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayISO = () => iso(new Date());
const shortDate = (s: string) => parseISO(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

async function api(action: string, args: any) {
  const r = await fetch("actions", {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, args }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || `Request failed (${r.status})`);
  return j.data;
}

const CATEGORIES = ['Work', 'Health', 'Money', 'Growth', 'People'];
const CAT_COLOR: Record<string, string> = {
  Work: '#8b7cff', Health: '#3ddc97', Money: '#ffb454', Growth: '#54b9ff', People: '#ff7a9e',
};
const HABIT_ICONS: Record<string, any> = {
  moon: Moon, salad: Salad, droplets: Droplets, phone: Smartphone, leaf: Leaf,
  dumbbell: Dumbbell, notebook: NotebookPen, music: Music, languages: Languages,
  book: BookOpen, list: ListTodo, sparkles: Sparkles,
};
const FACES = [
  { e: '😖', l: 'Not great' }, { e: '🙁', l: 'Meh' }, { e: '😐', l: 'Okay' },
  { e: '🙂', l: 'Good' }, { e: '😄', l: 'Great' },
];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PALETTE = ['#8b7cff', '#ff7a9e', '#ffb454', '#3ddc97', '#54b9ff', '#c084fc', '#f472b6', '#facc15'];
const STORAGE_KEY = '2027-dashboard-v1';

function loadStoredEntities(): Entity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Keep the seed data available if browser storage is blocked or corrupted.
  }
  return buildSeed();
}

/* ---------------- seed data (first load only) ---------------- */
function buildSeed(): Entity[] {
  const today = new Date();
  const habits: [string, string, string][] = [
    ['Sleep 8 hours', 'moon', '#8b7cff'], ['Eat healthy', 'salad', '#3ddc97'],
    ['Drink 2L water', 'droplets', '#54b9ff'], ['Social media under 3 hours', 'phone', '#ff7a9e'],
    ['Quiet time', 'leaf', '#a3e635'], ['Workout', 'dumbbell', '#ffb454'],
    ['Reflection', 'notebook', '#c084fc'], ['Drums', 'music', '#f472b6'],
    ['Spanish', 'languages', '#facc15'], ['Study', 'book', '#38bdf8'],
    ["Plan tomorrow's tasks", 'list', '#fb923c'],
  ];
  const habitKeys = habits.map((_, i) => `habit-${i + 1}`);
  const patterns: number[][] = [
    [0, 1, 2, 3, 5, 10], [1, 2, 4, 5, 6, 8, 10], [2, 3, 5, 7, 9],
    [0, 2, 3, 4, 5, 6, 8, 10], [2, 5, 10], [0, 1, 2, 3, 4, 5, 6, 9, 10], [0, 2, 5, 10],
  ];
  const moods = [3, 4, 2, 4, 3, 5];
  const seed: Entity[] = [
    { key: 'meta', kind: 'meta', oneLine: '', keep: 'Morning workouts, and posting before noon instead of “later”.', stop: 'Doomscrolling after midnight. It ate my mornings.', start: 'One dinner with friends every month, no occasion needed.' },
    {
      key: 'yearmap', kind: 'yearmap', months: {
        Jan: 'Start slow. First reels, first 3K runs.', Feb: 'Spanish twice a week, no skipping.',
        Mar: 'Save the bonus before spending it.', Apr: 'Host the first spring dinner.',
        May: 'Read outside. Finish two books.', Jun: 'Halfway check — adjust, don’t quit.',
        Jul: '', Aug: '', Sep: '', Oct: '', Nov: '', Dec: 'Look back, then plan 2028.',
      },
    },
    { key: 'goal-reels', kind: 'goal', sort: 1, title: 'Post 100 reels', category: 'Work', current: 0, target: 100, unit: 'reels', step: 1, helper: "Plan tomorrow's tasks", subtask: '', color: '#8b7cff' },
    { key: 'goal-save', kind: 'goal', sort: 2, title: 'Save 120,000', category: 'Money', current: 15000, target: 120000, unit: 'EGP', step: 5000, helper: 'Money tab', subtask: '', color: '#ffb454' },
    { key: 'goal-books', kind: 'goal', sort: 3, title: 'Read 24 books', category: 'Growth', current: 0, target: 24, unit: 'books', step: 1, helper: 'Study', subtask: '', color: '#54b9ff' },
    { key: 'goal-run', kind: 'goal', sort: 4, title: 'Run 10K without stopping', category: 'Health', current: 25, target: 100, unit: '%', step: 5, helper: 'Workout', subtask: 'Run 3K', color: '#3ddc97' },
    { key: 'goal-spanish', kind: 'goal', sort: 5, title: 'Order a whole meal in Spanish', category: 'Growth', current: 33, target: 100, unit: '%', step: 1, helper: 'Spanish', subtask: 'Book a chat with a tutor', color: '#facc15' },
    { key: 'goal-dinners', kind: 'goal', sort: 6, title: 'Host one dinner a month', category: 'People', current: 0, target: 12, unit: 'dinners', step: 1, helper: 'Lists', subtask: 'Pick a date for January', color: '#ff7a9e' },
    ...habits.map(([name, icon, color], i) => ({ key: habitKeys[i], kind: 'habit', sort: i + 1, name, icon, color })),
    ...patterns.map((p, i) => {
      const date = iso(addDays(today, i - 6));
      return { key: `checks-${date}`, kind: 'checks', date, habitKeys: p.map((n) => habitKeys[n]) };
    }),
    ...moods.map((mood, i) => {
      const date = iso(addDays(today, i - 6));
      return {
        key: `journal-${date}`, kind: 'journal', date, mood,
        text: i === 5 ? 'Good drum practice, and I finally planned tomorrow before bed. More days like this.' : '',
      };
    }),
  ];
  const tx: [string, string, number, 'in' | 'out', string][] = [
    ['Client work', 'Work', 25000, 'in', '2026-07-03'], ['Living costs', 'Home', 10500, 'out', '2026-07-28'],
    ['Client work', 'Work', 27000, 'in', '2026-08-03'], ['Living costs', 'Home', 11500, 'out', '2026-08-28'],
    ['Client work', 'Work', 24000, 'in', '2026-09-03'], ['Living costs', 'Home', 9500, 'out', '2026-09-28'],
    ['Client work', 'Work', 28000, 'in', '2026-10-03'], ['Living costs', 'Home', 12500, 'out', '2026-10-28'],
    ['Client work', 'Work', 25500, 'in', '2026-11-03'], ['Living costs', 'Home', 10500, 'out', '2026-11-28'],
    ['Client payment', 'Work', 18000, 'in', '2026-12-01'],
    ['Gym membership', 'Health', 750, 'out', '2026-12-03'],
    ['Two books', 'Fun', 700, 'out', '2026-12-05'],
    ['Electricity bill', 'Home', 800, 'out', '2026-12-08'],
    ['Subscriptions', 'Subscriptions', 450, 'out', '2026-12-10'],
    ['Transport', 'Transport', 650, 'out', '2026-12-14'],
    ['Groceries', 'Food', 1450, 'out', '2026-12-16'],
    ['Dinner with the team', 'Food', 1150, 'out', '2026-12-17'],
    ['Drum lesson', 'Fun', 600, 'out', '2026-12-18'],
  ];
  tx.forEach(([title, category, amount, dir, date], i) =>
    seed.push({ key: `tx-${i + 1}`, kind: 'tx', title, category, amount, dir, date }));
  const lists: [string, string, [string, boolean][]][] = [
    ['Books', '#54b9ff', [['The Midnight Library', false], ['Atomic Habits', true], ['A Gentleman in Moscow', false]]],
    ['Films', '#c084fc', [['Past Lives', false], ['Perfect Days', false], ['The Holdovers', true]]],
    ['Places', '#3ddc97', [['Siwa in winter', false], ['The fish place in Alexandria', true], ['Aswan by train', false]]],
    ['Gifts', '#ff7a9e', [['Mum: the blue ceramic bowl', false], ['Dad: a good torch', false]]],
    ['To buy', '#ffb454', [['Running shoes', false], ['Lens cloths', false], ['Desk lamp', false]]],
  ];
  lists.forEach(([title, color, items], li) => {
    const lk = `list-${li + 1}`;
    seed.push({ key: lk, kind: 'list', sort: li + 1, title, color });
    items.forEach(([text, done], ii) =>
      seed.push({ key: `${lk}-item-${ii + 1}`, kind: 'listItem', listKey: lk, sort: ii + 1, text, done }));
  });
  return seed;
}

/* ---------------- small components ---------------- */
function Ring({ pct, size = 56, stroke = 6, color, children }: any) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (p / 100) * c}
          style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.22,1,0.36,1)' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

function Sunset() {
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2b1055" /><stop offset="42%" stopColor="#7597de" />
          <stop offset="68%" stopColor="#ff7a9e" /><stop offset="100%" stopColor="#ffb454" />
        </linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7c3aed" /><stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <radialGradient id="sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7d6" /><stop offset="70%" stopColor="#ffd166" /><stop offset="100%" stopColor="#ff9e5e" />
        </radialGradient>
      </defs>
      <rect width="400" height="205" fill="url(#sky)" />
      {[[40, 36], [90, 22], [150, 48], [320, 30], [365, 60], [270, 20], [200, 30]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 2.4} fill="#fff" opacity="0.85" />
      ))}
      <circle cx="200" cy="185" r="58" fill="url(#sun)" />
      <rect y="200" width="400" height="100" fill="url(#sea)" />
      <ellipse cx="200" cy="222" rx="46" ry="5" fill="#ffd166" opacity="0.55" />
      <ellipse cx="200" cy="240" rx="30" ry="4" fill="#ffb454" opacity="0.4" />
      <ellipse cx="200" cy="258" rx="18" ry="3" fill="#ff7a9e" opacity="0.35" />
      <g className="wave-slide" stroke="#c4b5fd" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.7">
        <path d="M-20 232 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" />
        <path d="M-10 262 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" opacity="0.6" />
        <path d="M-30 284 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" opacity="0.45" />
      </g>
      <g className="floaty">
        <polygon points="292,196 292,152 318,196" fill="#fff7ed" />
        <polygon points="286,196 286,164 268,196" fill="#fda4af" />
        <rect x="290" y="148" width="3" height="50" fill="#3b2f2f" />
        <path d="M262 200 h62 l-10 12 h-42 z" fill="#1f1633" />
      </g>
      <path d="M52 84 q6 -6 12 0 q6 -6 12 0" stroke="#1e1b4b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M92 104 q5 -5 10 0 q5 -5 10 0" stroke="#1e1b4b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Modal({ children, onClose, label }: any) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 px-4 pb-6 pt-[max(1rem,var(--safe-area-inset-top))] backdrop-blur-sm"
      role="dialog" aria-label={label}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex min-h-full items-center justify-center">
        <div className="fade-up w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xl sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

const inputCls = 'w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] transition';
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--faint)]';

/* ---------------- app ---------------- */
export default function App() {
  const [entities, setEntities] = useState<Entity[]>(() => loadStoredEntities());
  const [tab, setTab] = useState<Tab>('2027');
  const [sub, setSub] = useState<SubTab>('goals');
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [editHabits, setEditHabits] = useState(false);
  const [modal, setModal] = useState<null | 'search' | 'create'>(null);
  const [query, setQuery] = useState('');
  const [goalDraft, setGoalDraft] = useState<Entity | null>(null);
  const [confetti, setConfetti] = useState<{ habitKey: string; bits: any[] } | null>(null);
  const confettiTimer = useRef<any>(null);

  /* form state */
  const [newGoal, setNewGoal] = useState('');
  const [newGoalCat, setNewGoalCat] = useState('Work');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newHabit, setNewHabit] = useState('');
  const defaultTxDate = useMemo(() => {
    const t = todayISO();
    return t >= '2026-07-01' && t <= '2026-12-31' ? t : '2026-12-19';
  }, []);
  const [txForm, setTxForm] = useState({ title: '', category: 'Food', amount: '', dir: 'out' as 'in' | 'out', date: defaultTxDate });
  const [showAllTx, setShowAllTx] = useState(false);
  const [listInputs, setListInputs] = useState<Record<string, string>>({});
  const [newListOpen, setNewListOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [confirmDeleteList, setConfirmDeleteList] = useState<string | null>(null);

  /* persistence */
  const saveEntity = (e: Entity) => {
    setEntities((prev) => (prev.some((x) => x.key === e.key) ? prev.map((x) => (x.key === e.key ? e : x)) : [...prev, e]));
  };
  const updateLocal = (e: Entity) => {
    setEntities((prev) => (prev.some((x) => x.key === e.key) ? prev.map((x) => (x.key === e.key ? e : x)) : [...prev, e]));
  };
  const deleteEntity = (e: Entity) => {
    setEntities((prev) => prev.filter((x) => x.key !== e.key));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entities));
    } catch {
      // Storage may be unavailable in private or restricted browser contexts.
    }
  }, [entities]);

  /* derived */
  const byKind = (k: string) => entities.filter((e) => e.kind === k).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  const goals = byKind('goal');
  const habits = byKind('habit');
  const txs = entities.filter((e) => e.kind === 'tx').sort((a, b) => b.date.localeCompare(a.date));
  const lists = byKind('list');
  const listItems = byKind('listItem');
  const meta = entities.find((e) => e.kind === 'meta') || { key: 'meta', kind: 'meta', oneLine: '', keep: '', stop: '', start: '' };
  const yearmap = entities.find((e) => e.kind === 'yearmap') || { key: 'yearmap', kind: 'yearmap', months: {} };
  const checksFor = (date: string) => entities.find((e) => e.kind === 'checks' && e.date === date);
  const journalFor = (date: string) => entities.find((e) => e.kind === 'journal' && e.date === date);

  const daysTo2027 = Math.ceil((new Date(2027, 0, 1).getTime() - parseISO(todayISO()).getTime()) / 86400000);

  const decTx = txs.filter((t) => t.date.startsWith('2026-12'));
  const moneyIn = decTx.filter((t) => t.dir === 'in').reduce((s, t) => s + t.amount, 0);
  const moneyOut = decTx.filter((t) => t.dir === 'out').reduce((s, t) => s + t.amount, 0);
  const chart = [7, 8, 9, 10, 11, 12].map((m) => {
    const prefix = `2026-${String(m).padStart(2, '0')}`;
    const inSum = txs.filter((t) => t.date.startsWith(prefix) && t.dir === 'in').reduce((s, t) => s + t.amount, 0);
    const outSum = txs.filter((t) => t.date.startsWith(prefix) && t.dir === 'out').reduce((s, t) => s + t.amount, 0);
    return { label: MONTHS[m - 1], inSum, outSum };
  });
  const chartMax = Math.max(1, ...chart.flatMap((c) => [c.inSum, c.outSum]));
  const keptSinceJuly = chart.reduce((s, c) => s + c.inSum - c.outSum, 0);

  const strongestHabit = useMemo(() => {
    const counts: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const c = checksFor(iso(addDays(new Date(), -i)));
      (c?.habitKeys || []).forEach((k: string) => { counts[k] = (counts[k] || 0) + 1; });
    }
    let best: Entity | undefined; let bestN = -1;
    habits.forEach((h) => { if ((counts[h.key] || 0) > bestN) { bestN = counts[h.key] || 0; best = h; } });
    return best?.name || 'Drink 2L water';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entities]);

  /* actions */
  const addGoal = () => {
    const title = newGoal.trim();
    if (!title) return;
    const numMatch = title.match(/(\d[\d,]*)/);
    const parsed = numMatch ? parseInt(numMatch[1].replace(/,/g, ''), 10) : 0;
    const target = parseInt(newGoalTarget.replace(/,/g, ''), 10) || parsed || 10;
    const afterNum = numMatch ? title.slice((numMatch.index || 0) + numMatch[0].length).trim().split(/\s+/)[0] : '';
    saveEntity({
      key: uid('goal'), kind: 'goal', sort: goals.length + 1, title, category: newGoalCat,
      current: 0, target, unit: afterNum && /^[a-zA-Z]+$/.test(afterNum) ? afterNum.toLowerCase() : 'times',
      step: target >= 10000 ? 5000 : 1, helper: '', subtask: '', color: CAT_COLOR[newGoalCat],
    });
    setNewGoal(''); setNewGoalTarget('');
  };

  const toggleHabit = (h: Entity) => {
    const existing = checksFor(selectedDate);
    const keys: string[] = existing?.habitKeys || [];
    const turningOn = !keys.includes(h.key);
    saveEntity({
      key: existing?.key || `checks-${selectedDate}`, recordId: existing?.recordId,
      kind: 'checks', date: selectedDate,
      habitKeys: turningOn ? [...keys, h.key] : keys.filter((k) => k !== h.key),
    });
    if (turningOn) {
      const bits = Array.from({ length: 16 }, (_, i) => ({
        id: i, color: PALETTE[i % PALETTE.length],
        tx: `${Math.round((Math.random() - 0.5) * 150)}px`,
        ty: `${Math.round(-30 - Math.random() * 90)}px`,
        size: 5 + Math.round(Math.random() * 5), round: i % 3 === 0,
      }));
      setConfetti({ habitKey: h.key, bits });
      clearTimeout(confettiTimer.current);
      confettiTimer.current = setTimeout(() => setConfetti(null), 900);
    }
  };

  const addTx = () => {
    const amount = parseFloat(txForm.amount.replace(/,/g, ''));
    if (!txForm.title.trim() || !amount || amount <= 0) return;
    saveEntity({
      key: uid('tx'), kind: 'tx', title: txForm.title.trim(), category: txForm.category,
      amount, dir: txForm.dir, date: txForm.date || defaultTxDate,
    });
    setTxForm({ ...txForm, title: '', amount: '' });
  };

  const nav = (action: string) => {
    if (action === 'search') setModal('search');
    else if (action === 'create') setModal('create');
    else if (action === 'home' || action === 'me') { setTab('2027'); setSub('goals'); }
    else if (action === 'today') { setTab('habits'); setSelectedDate(todayISO()); }
    else if (action === 'calendar') { setTab('2027'); setSub('yearmap'); }
    else if (action === 'spaces') setTab('lists');
  };
  const NAV = [
    { id: 'search', label: 'Search', icon: Search }, { id: 'home', label: 'Home', icon: Home },
    { id: 'today', label: 'Today', icon: CalendarDays }, { id: 'calendar', label: 'Calendar', icon: CalendarRange },
    { id: 'me', label: 'Me', icon: User }, { id: 'spaces', label: 'Spaces', icon: LayoutGrid },
    { id: 'create', label: 'Create', icon: Plus },
  ];

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const out: { label: string; hint: string; go: () => void }[] = [];
    goals.forEach((g) => { if (g.title.toLowerCase().includes(q)) out.push({ label: g.title, hint: `Goal · ${g.category}`, go: () => { setTab('2027'); setSub('goals'); } }); });
    habits.forEach((h) => { if (h.name.toLowerCase().includes(q)) out.push({ label: h.name, hint: 'Habit', go: () => setTab('habits') }); });
    lists.forEach((l) => { if (l.title.toLowerCase().includes(q)) out.push({ label: l.title, hint: 'List', go: () => setTab('lists') }); });
    listItems.forEach((i) => { if (i.text.toLowerCase().includes(q)) out.push({ label: i.text, hint: `In ${lists.find((l) => l.key === i.listKey)?.title || 'a list'}`, go: () => setTab('lists') }); });
    txs.forEach((t) => { if (t.title.toLowerCase().includes(q)) out.push({ label: t.title, hint: `Money · ${shortDate(t.date)}`, go: () => setTab('money') }); });
    return out.slice(0, 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, entities]);

  const weekDays = useMemo(() => {
    const now = new Date();
    const sunday = addDays(now, -now.getDay());
    return Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
  }, []);
  const selectedChecks: string[] = checksFor(selectedDate)?.habitKeys || [];
  const selectedJournal = journalFor(selectedDate);

  return (
    <div data-safe-area-inset-root="true" className="min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--text)]"
      style={{ boxSizing: 'border-box', paddingTop: 'var(--safe-area-inset-top)' }}>
      {/* ambient glows */}
      <div className="pointer-events-none fixed -left-40 -top-40 h-96 w-96 rounded-full bg-[#8b7cff] opacity-[0.13] blur-3xl" />
      <div className="pointer-events-none fixed -right-40 top-1/3 h-96 w-96 rounded-full bg-[#ff7a9e] opacity-[0.09] blur-3xl" />

      <div className="relative flex">
        {/* sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[76px] shrink-0 flex-col border-r border-[var(--line)] px-3 py-5 sm:flex lg:w-60 lg:px-5"
          style={{ top: 'var(--safe-area-inset-top)' }}>
          <div className="mb-8 flex items-center gap-3 px-1">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8b7cff] via-[#ff7a9e] to-[#ffb454] font-display text-lg font-bold text-white">27</div>
            <div className="hidden lg:block">
              <p className="text-sm font-bold leading-tight">Life, planned</p>
              <p className="text-xs text-[var(--faint)]">2027 dashboard</p>
            </div>
          </div>
          <nav className="flex flex-col gap-1">
            {NAV.map((n) => {
              const Icon = n.icon;
              const active = n.id === 'me';
              return (
                <button key={n.id} type="button" onClick={() => nav(n.id)}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-[var(--surface-3)] text-white' : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-white'}`}>
                  <Icon size={19} className={active ? 'text-[#b7aaff]' : ''} />
                  <span className="hidden lg:inline">{n.label}</span>
                  {active && <span className="ml-auto hidden h-1.5 w-1.5 rounded-full bg-[#8b7cff] lg:block" />}
                </button>
              );
            })}
          </nav>
          <div className="mt-auto flex items-center gap-3 rounded-2xl bg-[var(--surface)] p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#54b9ff] to-[#8b7cff] text-sm font-bold text-white">M</div>
            <div className="hidden min-w-0 lg:block">
              <p className="truncate text-sm font-bold">Me</p>
              <p className="truncate text-xs text-[var(--faint)]">{daysTo2027 > 0 ? `${daysTo2027} days to 2027` : '2027 is here'}</p>
            </div>
          </div>
        </aside>

        {/* main */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1380px] px-4 pb-28 pt-5 sm:px-6 sm:pb-12 lg:px-8">
            <header data-safe-area-sticky-top="true" className="sticky z-30 -mx-2 mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 bg-[var(--bg)]/85 px-2 py-3 backdrop-blur-xl"
              style={{ top: 'var(--safe-area-inset-top)' }}>
              <h1 className="font-display text-3xl font-bold sm:text-4xl">Me</h1>
              <nav className="flex flex-wrap gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1" aria-label="Sections">
                {([['2027', '2027'], ['habits', 'Habits'], ['money', 'Money'], ['lists', 'Lists']] as [Tab, string][]).map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setTab(id)}
                    className={`rounded-full px-4 py-2 text-sm font-bold transition sm:px-5 ${tab === id ? 'bg-gradient-to-r from-[#8b7cff] to-[#ff7a9e] text-white shadow-lg shadow-[#8b7cff]/25' : 'text-[var(--muted)] hover:text-white'}`}>
                    {label}
                  </button>
                ))}
              </nav>
            </header>

            <p className="mb-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--muted)]">
              Saved automatically on this device
            </p>

            {/* ---------- TAB: 2027 ---------- */}
            {tab === '2027' && (
              <section key="2027" className="fade-up">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-extrabold">
                    {sub === 'goals' ? 'Goals for 2027' : sub === 'yearmap' ? 'Year map' : 'Look back at 2026'}
                  </h2>
                  <div className="flex flex-wrap gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1">
                    {([['goals', 'Goals'], ['yearmap', 'Year map'], ['lookback', 'Look back at 2026']] as [SubTab, string][]).map(([id, label]) => (
                      <button key={id} type="button" onClick={() => setSub(id)}
                        className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${sub === id ? 'bg-[var(--surface-3)] text-white' : 'text-[var(--muted)] hover:text-white'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {sub === 'goals' && (
                  <>
                    <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
                      {/* sunset card */}
                      <div className="relative min-h-[420px] overflow-hidden rounded-[28px] border border-white/10 shadow-2xl shadow-[#8b7cff]/10">
                        <Sunset />
                        <div className="relative flex h-full min-h-[420px] flex-col p-6">
                          <p className="font-display text-[clamp(4.5rem,14vw,6.5rem)] font-bold leading-none text-white drop-shadow-lg">2027</p>
                          <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-black/30 px-3 py-1 text-sm font-bold text-white backdrop-blur">
                            <Flame size={15} className="text-[#ffb454]" />
                            {daysTo2027 > 0 ? `${fmt(daysTo2027)} days to go` : daysTo2027 === 0 ? 'Today it begins' : `${fmt(-daysTo2027)} days into 2027`}
                          </p>
                          <div className="mt-auto rounded-3xl bg-black/35 p-4 backdrop-blur-md">
                            <label htmlFor="oneline" className="mb-1 block text-xs font-bold uppercase tracking-wider text-white/70">One line for the year</label>
                            <input id="oneline" value={meta.oneLine || ''} placeholder="2027 is the year I…"
                              onChange={(e) => updateLocal({ ...meta, oneLine: e.target.value })}
                              onBlur={(e) => saveEntity({ ...meta, oneLine: e.target.value })}
                              className="w-full border-0 bg-transparent text-lg font-bold text-white placeholder:font-semibold placeholder:text-white/50"
                              style={{ boxShadow: 'none' }} />
                          </div>
                        </div>
                      </div>

                      {/* goal cards */}
                      <div className="grid content-start gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                        {goals.map((g, i) => {
                          const pct = g.target ? (g.current / g.target) * 100 : 0;
                          return (
                            <article key={g.key} className="card-hover fade-up flex flex-col rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5"
                              style={{ animationDelay: `${i * 60}ms` }}>
                              <div className="mb-3 flex items-start justify-between gap-2">
                                <Ring pct={pct} color={g.color}>
                                  <span className="text-[13px] font-extrabold">{Math.round(pct)}%</span>
                                </Ring>
                                <div className="flex items-center gap-1">
                                  <span className="mr-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: `${g.color}22`, color: g.color }}>{g.category}</span>
                                  <button type="button" aria-label={`Edit ${g.title}`} onClick={() => setGoalDraft({ ...g })}
                                    className="rounded-full p-1.5 text-[var(--faint)] transition hover:bg-[var(--surface-3)] hover:text-white"><Pencil size={15} /></button>
                                  <button type="button" aria-label={`Delete ${g.title}`} onClick={() => deleteEntity(g)}
                                    className="rounded-full p-1.5 text-[var(--faint)] transition hover:bg-[#ff6b6b]/15 hover:text-[#ff8f8f]"><Trash2 size={15} /></button>
                                </div>
                              </div>
                              <h3 className="text-[17px] font-extrabold leading-snug [overflow-wrap:anywhere]">{g.title}</h3>
                              <p className="mt-1 text-sm font-semibold text-[var(--muted)]">
                                {g.unit === '%' ? `${fmt(g.current)}% there` : `${fmt(g.current)} of ${fmt(g.target)} ${g.unit}`}
                              </p>
                              {g.subtask && (
                                <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--muted)]">
                                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[var(--faint)]" />
                                  <span className="[overflow-wrap:anywhere]">{g.subtask}</span>
                                </p>
                              )}
                              {g.helper && (
                                <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[var(--faint)]">
                                  <Sparkles size={13} style={{ color: g.color }} /> Helped by {g.helper}
                                </p>
                              )}
                              <div className="mt-auto flex items-center gap-3 pt-4">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, pct)}%`, background: g.color }} />
                                </div>
                                <button type="button" disabled={g.current >= g.target}
                                  onClick={() => saveEntity({ ...g, current: Math.min(g.target, g.current + (g.step || 1)) })}
                                  className="shrink-0 rounded-full px-4 py-2 text-sm font-extrabold text-[#14141d] transition hover:brightness-110 active:scale-95 disabled:opacity-40"
                                  style={{ background: g.color }}>
                                  {g.current >= g.target ? 'Done 🎉' : `+${fmt(g.step || 1)}`}
                                </button>
                              </div>
                            </article>
                          );
                        })}
                        {goals.length === 0 && <p className="text-sm text-[var(--muted)]">No goals yet — add your first one below.</p>}
                      </div>
                    </div>

                    {/* add goal */}
                    <div className="mt-6 rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5">
                      <div className="flex flex-col gap-3 md:flex-row">
                        <input value={newGoal} onChange={(e) => setNewGoal(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') addGoal(); }}
                          placeholder="Add a goal — try “Read 12 books”" aria-label="Add a goal" className={`${inputCls} flex-1`} />
                        <input value={newGoalTarget} onChange={(e) => setNewGoalTarget(e.target.value)} inputMode="numeric"
                          placeholder="Target (optional)" aria-label="Goal target" className={`${inputCls} md:w-44`} />
                        <button type="button" onClick={addGoal}
                          className="flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#8b7cff] to-[#ff7a9e] px-6 py-3 text-sm font-extrabold text-white transition hover:brightness-110 active:scale-95">
                          <Plus size={17} /> Add goal
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {CATEGORIES.map((c) => (
                          <button key={c} type="button" onClick={() => setNewGoalCat(c)}
                            className="rounded-full border px-3.5 py-1.5 text-[13px] font-bold transition"
                            style={newGoalCat === c
                              ? { background: CAT_COLOR[c], borderColor: CAT_COLOR[c], color: '#14141d' }
                              : { borderColor: 'var(--line)', color: 'var(--muted)' }}>
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {sub === 'yearmap' && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {MONTHS.map((m, i) => (
                      <div key={m} className="card-hover fade-up rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5"
                        style={{ animationDelay: `${i * 40}ms` }}>
                        <div className="mb-3 flex items-baseline justify-between">
                          <h3 className="font-display text-2xl font-bold">{m}</h3>
                          <span className="text-xs font-bold" style={{ color: PALETTE[i % PALETTE.length] }}>2027</span>
                        </div>
                        <div className="mb-3 h-1 rounded-full" style={{ background: `linear-gradient(90deg, ${PALETTE[i % PALETTE.length]}, transparent)` }} />
                        <textarea rows={3} value={yearmap.months?.[m] || ''} placeholder="Add a focus for this month…"
                          aria-label={`${m} 2027 focus`}
                          onChange={(e) => updateLocal({ ...yearmap, months: { ...yearmap.months, [m]: e.target.value } })}
                          onBlur={(e) => saveEntity({ ...yearmap, months: { ...yearmap.months, [m]: e.target.value } })}
                          className="w-full resize-none rounded-2xl border border-transparent bg-[var(--surface-2)] px-3.5 py-3 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--faint)]" />
                      </div>
                    ))}
                  </div>
                )}

                {sub === 'lookback' && (
                  <>
                    <div className="mb-5 grid gap-4 sm:grid-cols-3">
                      <div className="rounded-[24px] border border-[var(--line)] bg-gradient-to-br from-[#54b9ff]/20 to-[var(--surface)] p-5">
                        <Droplets className="mb-3 text-[#54b9ff]" size={24} />
                        <p className="text-xl font-extrabold [overflow-wrap:anywhere]">{strongestHabit}</p>
                        <p className="mt-1 text-sm text-[var(--muted)]">Strongest habit this week</p>
                      </div>
                      <div className="rounded-[24px] border border-[var(--line)] bg-gradient-to-br from-[#ffb454]/20 to-[var(--surface)] p-5">
                        <Wallet className="mb-3 text-[#ffb454]" size={24} />
                        <p className="text-xl font-extrabold">{fmt(keptSinceJuly)}</p>
                        <p className="mt-1 text-sm text-[var(--muted)]">Kept since July</p>
                      </div>
                      <div className="rounded-[24px] border border-[var(--line)] bg-gradient-to-br from-[#ff7a9e]/20 to-[var(--surface)] p-5">
                        <Sparkles className="mb-3 text-[#ff7a9e]" size={24} />
                        <p className="text-xl font-extrabold">7</p>
                        <p className="mt-1 text-sm text-[var(--muted)]">Posts in December</p>
                      </div>
                    </div>
                    <div className="grid gap-4 lg:grid-cols-3">
                      {([
                        ['keep', 'Keep', 'What worked this year?', '#3ddc97'],
                        ['stop', 'Stop', 'What drained you?', '#ff6b6b'],
                        ['start', 'Start', 'What do you want more of?', '#54b9ff'],
                      ] as const).map(([field, title, q, color]) => (
                        <div key={field} className="rounded-[24px] border p-5" style={{ borderColor: `${color}44`, background: `linear-gradient(180deg, ${color}14, var(--surface) 55%)` }}>
                          <h3 className="font-display text-3xl font-bold" style={{ color }}>{title}</h3>
                          <p className="mb-4 mt-1 text-sm font-semibold text-[var(--muted)]">{q}</p>
                          <textarea rows={7} value={meta[field] || ''} placeholder={q} aria-label={`${title}: ${q}`}
                            onChange={(e) => updateLocal({ ...meta, [field]: e.target.value })}
                            onBlur={(e) => saveEntity({ ...meta, [field]: e.target.value })}
                            className="w-full resize-none rounded-2xl border border-[var(--line)] bg-black/25 px-4 py-3 text-[15px] leading-relaxed text-[var(--text)] placeholder:text-[var(--faint)]" />
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}

            {/* ---------- TAB: HABITS ---------- */}
            {tab === 'habits' && (
              <section key="habits" className="fade-up">
                <div className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1 sm:grid sm:grid-cols-7 sm:overflow-visible">
                  {weekDays.map((d) => {
                    const ds = iso(d);
                    const done = (checksFor(ds)?.habitKeys || []).filter((k: string) => habits.some((h) => h.key === k)).length;
                    const pct = habits.length ? (done / habits.length) * 100 : 0;
                    const mood = journalFor(ds)?.mood;
                    const selected = ds === selectedDate;
                    return (
                      <button key={ds} type="button" onClick={() => setSelectedDate(ds)}
                        className={`flex min-w-[76px] flex-1 flex-col items-center gap-1 rounded-[22px] border px-2 py-3 transition ${selected ? 'border-[#8b7cff]/60 bg-[var(--surface-3)] shadow-lg shadow-[#8b7cff]/10' : 'border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-2)]'}`}>
                        <span className={`text-xs font-bold ${selected ? 'text-white' : 'text-[var(--faint)]'}`}>
                          {d.toLocaleDateString('en-GB', { weekday: 'short' })}
                        </span>
                        <Ring pct={pct} size={46} stroke={5} color={pct === 100 ? '#3ddc97' : '#8b7cff'}>
                          <span className="text-[13px] font-extrabold">{d.getDate()}</span>
                        </Ring>
                        <span className="text-base leading-none">{mood ? FACES[mood - 1].e : '·'}</span>
                        <span className="text-[11px] font-semibold text-[var(--faint)]">{Math.round(pct)}%</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
                  <div className="min-w-0">
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <h2 className="text-xl font-extrabold sm:text-2xl">
                        {parseISO(selectedDate).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                        {selectedDate === todayISO() && <span className="ml-2 rounded-full bg-[#8b7cff]/20 px-2.5 py-0.5 align-middle text-xs font-bold text-[#b7aaff]">Today</span>}
                      </h2>
                      <span className="rounded-full bg-[var(--surface-3)] px-3 py-1 text-sm font-bold text-[var(--muted)]">
                        {selectedChecks.filter((k) => habits.some((h) => h.key === k)).length} of {habits.length}
                      </span>
                      <button type="button" onClick={() => setEditHabits(!editHabits)}
                        className={`ml-auto flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition ${editHabits ? 'bg-[#8b7cff] text-white' : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-white'}`}>
                        <Pencil size={14} /> {editHabits ? 'Done editing' : 'Edit habits'}
                      </button>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                      {habits.map((h, i) => {
                        const done = selectedChecks.includes(h.key);
                        const Icon = HABIT_ICONS[h.icon] || Sparkles;
                        return (
                          <div key={h.key} className="card-hover fade-up relative overflow-hidden rounded-[22px] border p-4"
                            style={{
                              animationDelay: `${i * 35}ms`,
                              borderColor: done ? `${h.color}66` : 'var(--line)',
                              background: `linear-gradient(140deg, ${h.color}${done ? '30' : '18'}, var(--surface) 65%)`,
                            }}>
                            {confetti?.habitKey === h.key && (
                              <div className="pointer-events-none absolute left-7 top-7 z-10">
                                {confetti.bits.map((b) => (
                                  <span key={b.id} className="confetti-bit absolute"
                                    style={{
                                      width: b.size, height: b.size, background: b.color,
                                      borderRadius: b.round ? '50%' : '2px',
                                      ['--tx' as any]: b.tx, ['--ty' as any]: b.ty,
                                    }} />
                                ))}
                              </div>
                            )}
                            <div className="mb-6 flex items-start justify-between">
                              <button type="button" onClick={() => toggleHabit(h)}
                                aria-label={`${done ? 'Uncheck' : 'Check'} ${h.name}`} aria-pressed={done}
                                className="flex h-8 w-8 items-center justify-center rounded-full border-2 transition active:scale-90"
                                style={done
                                  ? { background: h.color, borderColor: h.color, color: '#14141d' }
                                  : { borderColor: 'rgba(255,255,255,0.35)', color: 'transparent' }}>
                                {done && <Check size={17} strokeWidth={3.5} className="pop-in" />}
                              </button>
                              {editHabits ? (
                                <button type="button" aria-label={`Delete habit ${h.name}`}
                                  onClick={() => deleteEntity(h)}
                                  className="rounded-full bg-[#ff6b6b]/15 p-1.5 text-[#ff8f8f] transition hover:bg-[#ff6b6b]/30">
                                  <Trash2 size={15} />
                                </button>
                              ) : (
                                <span className="flex h-9 w-9 items-center justify-center rounded-2xl" style={{ background: `${h.color}26`, color: h.color }}>
                                  <Icon size={19} />
                                </span>
                              )}
                            </div>
                            <p className={`font-bold leading-snug [overflow-wrap:anywhere] ${done ? 'text-white' : 'text-[var(--text)]'}`}>{h.name}</p>
                            {done && <p className="mt-1 text-xs font-bold" style={{ color: h.color }}>Done ✓</p>}
                          </div>
                        );
                      })}
                    </div>

                    {editHabits && (
                      <div className="fade-up mt-4 flex flex-col gap-3 rounded-[22px] border border-dashed border-[var(--line)] bg-[var(--surface)] p-4 sm:flex-row">
                        <input value={newHabit} onChange={(e) => setNewHabit(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && newHabit.trim()) {
                              saveEntity({ key: uid('habit'), kind: 'habit', sort: habits.length + 1, name: newHabit.trim(), icon: 'sparkles', color: PALETTE[habits.length % PALETTE.length] });
                              setNewHabit('');
                            }
                          }}
                          placeholder="New habit — e.g. Read 10 pages" aria-label="New habit" className={`${inputCls} flex-1`} />
                        <button type="button"
                          onClick={() => {
                            if (!newHabit.trim()) return;
                            saveEntity({ key: uid('habit'), kind: 'habit', sort: habits.length + 1, name: newHabit.trim(), icon: 'sparkles', color: PALETTE[habits.length % PALETTE.length] });
                            setNewHabit('');
                          }}
                          className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#8b7cff] px-5 py-3 text-sm font-extrabold text-white transition hover:brightness-110 active:scale-95">
                          <Plus size={16} /> Add habit
                        </button>
                      </div>
                    )}
                  </div>

                  {/* journal */}
                  <aside className="rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5 lg:sticky lg:top-24">
                    <h3 className="mb-1 font-display text-2xl font-bold">Journal</h3>
                    <p className="mb-4 text-sm text-[var(--muted)]">{shortDate(selectedDate)} — how did it feel?</p>
                    <div className="mb-5 grid grid-cols-5 gap-1.5">
                      {FACES.map((f, i) => {
                        const active = selectedJournal?.mood === i + 1;
                        return (
                          <button key={f.l} type="button"
                            onClick={() => saveEntity({
                              key: selectedJournal?.key || `journal-${selectedDate}`, recordId: selectedJournal?.recordId,
                              kind: 'journal', date: selectedDate, mood: i + 1, text: selectedJournal?.text || '',
                            })}
                            className={`flex flex-col items-center gap-1 rounded-2xl border px-1 py-2.5 transition ${active ? 'border-[#ffb454]/70 bg-[#ffb454]/15 scale-[1.03]' : 'border-[var(--line)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)]'}`}>
                            <span className="text-[22px] leading-none">{f.e}</span>
                            <span className={`text-center text-[10px] font-bold leading-tight ${active ? 'text-[#ffd9a0]' : 'text-[var(--faint)]'}`}>{f.l}</span>
                          </button>
                        );
                      })}
                    </div>
                    <label htmlFor="journal" className={labelCls}>How was your day?</label>
                    <textarea id="journal" rows={6} value={selectedJournal?.text || ''}
                      placeholder="How was your day?"
                      onChange={(e) => updateLocal({
                        key: selectedJournal?.key || `journal-${selectedDate}`, recordId: selectedJournal?.recordId,
                        kind: 'journal', date: selectedDate, mood: selectedJournal?.mood || 0, text: e.target.value,
                      })}
                      onBlur={(e) => saveEntity({
                        key: selectedJournal?.key || `journal-${selectedDate}`, recordId: selectedJournal?.recordId,
                        kind: 'journal', date: selectedDate, mood: selectedJournal?.mood || 0, text: e.target.value,
                      })}
                      className="w-full resize-none rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed placeholder:text-[var(--faint)]" />
                    <p className="mt-2 text-xs text-[var(--faint)]">Saved for {shortDate(selectedDate)} as you write.</p>
                  </aside>
                </div>
              </section>
            )}

            {/* ---------- TAB: MONEY ---------- */}
            {tab === 'money' && (
              <section key="money" className="fade-up">
                <div className="mb-6">
                  <p className="text-sm font-bold uppercase tracking-wider text-[var(--faint)]">Kept in December</p>
                  <p className="font-display text-[clamp(3rem,10vw,5rem)] font-bold leading-none">
                    {fmt(moneyIn - moneyOut)}
                    <span className="ml-3 align-middle text-lg font-semibold text-[var(--faint)]">EGP</span>
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <span className="flex items-center gap-2 rounded-full border border-[#3ddc97]/30 bg-[#3ddc97]/10 px-4 py-2 text-sm font-bold text-[#7dedbb]">
                      <ArrowUpRight size={16} /> Money in&nbsp;<b>{fmt(moneyIn)}</b>
                    </span>
                    <span className="flex items-center gap-2 rounded-full border border-[#ff6b6b]/30 bg-[#ff6b6b]/10 px-4 py-2 text-sm font-bold text-[#ffa3a3]">
                      <ArrowDownRight size={16} /> Money out&nbsp;<b>{fmt(moneyOut)}</b>
                    </span>
                    <span className="flex items-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--faint)]">
                      Sample numbers, EGP
                    </span>
                  </div>
                </div>

                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                  <div className="min-w-0">
                    <div className="rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-extrabold">July – December 2026</h2>
                        <div className="flex gap-4 text-xs font-bold text-[var(--muted)]">
                          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#3ddc97]" /> Money in</span>
                          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#ff7a9e]" /> Money out</span>
                        </div>
                      </div>
                      <div className="flex h-48 items-end gap-1 sm:gap-3">
                        {chart.map((c) => (
                          <div key={c.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                            <div className="flex w-full flex-1 items-end justify-center gap-1 sm:gap-1.5">
                              <div title={`${c.label} in: ${fmt(c.inSum)}`}
                                className="w-3 rounded-t-lg bg-gradient-to-t from-[#1d9e6c] to-[#3ddc97] transition-all duration-700 sm:w-6"
                                style={{ height: `${Math.max(2, (c.inSum / chartMax) * 100)}%` }} />
                              <div title={`${c.label} out: ${fmt(c.outSum)}`}
                                className="w-3 rounded-t-lg bg-gradient-to-t from-[#d64d73] to-[#ff7a9e] transition-all duration-700 sm:w-6"
                                style={{ height: `${Math.max(2, (c.outSum / chartMax) * 100)}%` }} />
                            </div>
                            <span className="text-xs font-bold text-[var(--muted)]">{c.label}</span>
                            <span className={`text-[11px] font-bold ${c.inSum - c.outSum >= 0 ? 'text-[#3ddc97]' : 'text-[#ff8f8f]'}`}>
                              {c.inSum - c.outSum >= 0 ? '+' : '−'}{fmt(Math.abs(c.inSum - c.outSum))}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <h3 className="mb-3 mt-7 text-lg font-extrabold">Transactions</h3>
                    <div className="overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface)]">
                      {(showAllTx ? txs : txs.slice(0, 9)).map((t, i) => (
                        <div key={t.key} className={`flex items-center gap-3 px-4 py-3.5 sm:px-5 ${i > 0 ? 'border-t border-[var(--line)]' : ''}`}>
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${t.dir === 'in' ? 'bg-[#3ddc97]/15 text-[#3ddc97]' : 'bg-[#ff7a9e]/15 text-[#ff7a9e]'}`}>
                            {t.dir === 'in' ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold [overflow-wrap:anywhere]">{t.title}</p>
                            <p className="text-[13px] text-[var(--faint)]">{t.category} · {shortDate(t.date)}</p>
                          </div>
                          <span className={`shrink-0 font-extrabold ${t.dir === 'in' ? 'text-[#3ddc97]' : 'text-[var(--text)]'}`}>
                            {t.dir === 'in' ? '+' : '−'}{fmt(t.amount)}
                          </span>
                          <button type="button" aria-label={`Delete ${t.title}`} onClick={() => deleteEntity(t)}
                            className="shrink-0 rounded-full p-1.5 text-[var(--faint)] transition hover:bg-[#ff6b6b]/15 hover:text-[#ff8f8f]">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                      {txs.length === 0 && <p className="px-5 py-6 text-sm text-[var(--muted)]">No transactions yet.</p>}
                    </div>
                    {txs.length > 9 && (
                      <button type="button" onClick={() => setShowAllTx(!showAllTx)}
                        className="mt-3 flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--muted)] transition hover:text-white">
                        {showAllTx ? 'Show less' : `Show all ${txs.length} transactions`}
                        <ChevronDown size={15} className={showAllTx ? 'rotate-180 transition' : 'transition'} />
                      </button>
                    )}
                  </div>

                  {/* add transaction */}
                  <aside className="rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5 lg:sticky lg:top-24">
                    <h3 className="mb-4 font-display text-2xl font-bold">Add transaction</h3>
                    <div className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] p-1">
                      {([['out', 'Money out'], ['in', 'Money in']] as const).map(([dir, label]) => (
                        <button key={dir} type="button" onClick={() => setTxForm({ ...txForm, dir })}
                          className={`rounded-full py-2 text-sm font-extrabold transition ${txForm.dir === dir ? (dir === 'in' ? 'bg-[#3ddc97] text-[#0c2418]' : 'bg-[#ff7a9e] text-[#2b0f1a]') : 'text-[var(--muted)] hover:text-white'}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-col gap-3.5">
                      <div>
                        <label htmlFor="tx-title" className={labelCls}>What was it for?</label>
                        <input id="tx-title" value={txForm.title} onChange={(e) => setTxForm({ ...txForm, title: e.target.value })}
                          placeholder="e.g. Drum lesson" className={inputCls} />
                      </div>
                      <div>
                        <label htmlFor="tx-cat" className={labelCls}>Category</label>
                        <select id="tx-cat" value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })} className={inputCls}>
                          {['Food', 'Fun', 'Transport', 'Subscriptions', 'Work', 'Health', 'Home', 'Other'].map((c) => <option key={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="tx-amount" className={labelCls}>Amount</label>
                          <input id="tx-amount" value={txForm.amount} inputMode="decimal"
                            onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                            onKeyDown={(e) => { if (e.key === 'Enter') addTx(); }}
                            placeholder="0" className={inputCls} />
                        </div>
                        <div>
                          <label htmlFor="tx-date" className={labelCls}>Date</label>
                          <input id="tx-date" type="date" value={txForm.date}
                            onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                            className={`${inputCls} [color-scheme:dark]`} />
                        </div>
                      </div>
                      <button type="button" onClick={addTx}
                        className="mt-1 flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#ffb454] to-[#ff7a9e] px-5 py-3.5 text-sm font-extrabold text-[#241016] transition hover:brightness-110 active:scale-[0.98]">
                        <Plus size={17} /> Add {txForm.dir === 'in' ? 'money in' : 'money out'}
                      </button>
                    </div>
                  </aside>
                </div>
              </section>
            )}

            {/* ---------- TAB: LISTS ---------- */}
            {tab === 'lists' && (
              <section key="lists" className="fade-up">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-extrabold sm:text-2xl">My lists</h2>
                  <button type="button" onClick={() => setNewListOpen(!newListOpen)}
                    className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#8b7cff] to-[#ff7a9e] px-5 py-2.5 text-sm font-extrabold text-white transition hover:brightness-110 active:scale-95">
                    <Plus size={16} /> New list
                  </button>
                </div>
                {newListOpen && (
                  <div className="fade-up mb-5 flex flex-col gap-3 rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-4 sm:flex-row">
                    <input autoFocus value={newListTitle} onChange={(e) => setNewListTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newListTitle.trim()) {
                          saveEntity({ key: uid('list'), kind: 'list', sort: lists.length + 1, title: newListTitle.trim(), color: PALETTE[lists.length % PALETTE.length] });
                          setNewListTitle(''); setNewListOpen(false);
                        }
                      }}
                      placeholder="List name — e.g. Weekend ideas" aria-label="New list name" className={`${inputCls} flex-1`} />
                    <button type="button"
                      onClick={() => {
                        if (!newListTitle.trim()) return;
                        saveEntity({ key: uid('list'), kind: 'list', sort: lists.length + 1, title: newListTitle.trim(), color: PALETTE[lists.length % PALETTE.length] });
                        setNewListTitle(''); setNewListOpen(false);
                      }}
                      className="rounded-2xl bg-[#8b7cff] px-6 py-3 text-sm font-extrabold text-white transition hover:brightness-110 active:scale-95">
                      Create list
                    </button>
                  </div>
                )}
                <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {lists.map((l, li) => {
                    const items = listItems.filter((i) => i.listKey === l.key);
                    const doneCount = items.filter((i) => i.done).length;
                    return (
                      <article key={l.key} className="card-hover fade-up rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5"
                        style={{ animationDelay: `${li * 50}ms` }}>
                        <div className="mb-4 flex items-center gap-2.5">
                          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: l.color }} />
                          <h3 className="min-w-0 flex-1 truncate text-lg font-extrabold [overflow-wrap:anywhere]">{l.title}</h3>
                          <span className="shrink-0 rounded-full bg-[var(--surface-3)] px-2.5 py-0.5 text-xs font-bold text-[var(--muted)]">
                            {doneCount}/{items.length}
                          </span>
                          {confirmDeleteList === l.key ? (
                            <button type="button"
                              onClick={() => { items.forEach(deleteEntity); deleteEntity(l); setConfirmDeleteList(null); }}
                              className="shrink-0 rounded-full bg-[#ff6b6b] px-3 py-1 text-xs font-extrabold text-white">
                              Delete?
                            </button>
                          ) : (
                            <button type="button" aria-label={`Delete list ${l.title}`} onClick={() => setConfirmDeleteList(l.key)}
                              className="shrink-0 rounded-full p-1.5 text-[var(--faint)] transition hover:bg-[#ff6b6b]/15 hover:text-[#ff8f8f]">
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                        <ul className="flex flex-col">
                          {items.map((item) => (
                            <li key={item.key} className="group flex items-center gap-3 border-b border-[var(--line)] py-2.5 last:border-0">
                              <button type="button" aria-label={`${item.done ? 'Uncheck' : 'Check'} ${item.text}`} aria-pressed={item.done}
                                onClick={() => saveEntity({ ...item, done: !item.done })}
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90"
                                style={item.done
                                  ? { background: l.color, borderColor: l.color, color: '#14141d' }
                                  : { borderColor: 'rgba(255,255,255,0.3)', color: 'transparent' }}>
                                {item.done && <Check size={13} strokeWidth={3.5} className="pop-in" />}
                              </button>
                              <span className={`min-w-0 flex-1 text-[15px] font-semibold [overflow-wrap:anywhere] ${item.done ? 'text-[var(--faint)] line-through' : ''}`}>
                                {item.text}
                              </span>
                              <button type="button" aria-label={`Remove ${item.text}`} onClick={() => deleteEntity(item)}
                                className="shrink-0 rounded-full p-1 text-[var(--faint)] transition hover:bg-[#ff6b6b]/15 hover:text-[#ff8f8f]">
                                <X size={15} />
                              </button>
                            </li>
                          ))}
                          {items.length === 0 && <li className="py-2 text-sm text-[var(--faint)]">Nothing here yet.</li>}
                        </ul>
                        <div className="mt-4 flex gap-2">
                          <input value={listInputs[l.key] || ''}
                            onChange={(e) => setListInputs({ ...listInputs, [l.key]: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && (listInputs[l.key] || '').trim()) {
                                saveEntity({ key: uid('item'), kind: 'listItem', listKey: l.key, sort: items.length + 1, text: listInputs[l.key].trim(), done: false });
                                setListInputs({ ...listInputs, [l.key]: '' });
                              }
                            }}
                            placeholder={`Add to ${l.title}…`} aria-label={`Add to ${l.title}`}
                            className="min-w-0 flex-1 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm placeholder:text-[var(--faint)]" />
                          <button type="button" aria-label={`Add item to ${l.title}`}
                            onClick={() => {
                              if (!(listInputs[l.key] || '').trim()) return;
                              saveEntity({ key: uid('item'), kind: 'listItem', listKey: l.key, sort: items.length + 1, text: listInputs[l.key].trim(), done: false });
                              setListInputs({ ...listInputs, [l.key]: '' });
                            }}
                            className="flex shrink-0 items-center justify-center rounded-2xl px-3.5 text-[#14141d] transition hover:brightness-110 active:scale-95"
                            style={{ background: l.color }}>
                            <Plus size={17} strokeWidth={3} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {lists.length === 0 && <p className="text-sm text-[var(--muted)]">No lists yet — create your first one.</p>}
              </section>
            )}
          </div>
        </main>
      </div>

      {/* mobile bottom nav */}
      <nav className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-[26px] border border-[var(--line)] bg-[var(--surface)]/92 px-1 py-2 shadow-2xl backdrop-blur-xl sm:hidden"
        aria-label="Main">
        {NAV.filter((n) => n.id !== 'calendar').map((n) => {
          const Icon = n.icon;
          const active = n.id === 'me';
          return (
            <button key={n.id} type="button" onClick={() => nav(n.id)} aria-label={n.label}
              className={`flex flex-col items-center gap-0.5 rounded-2xl px-2.5 py-1.5 text-[10px] font-bold transition ${active ? 'bg-[var(--surface-3)] text-white' : 'text-[var(--muted)]'}`}>
              <Icon size={19} className={active ? 'text-[#b7aaff]' : ''} />
              {n.label}
            </button>
          );
        })}
      </nav>

      {/* search modal */}
      {modal === 'search' && (
        <Modal label="Search" onClose={() => setModal(null)}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">Search</h2>
            <button type="button" aria-label="Close search" onClick={() => setModal(null)}
              className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-3)] hover:text-white"><X size={18} /></button>
          </div>
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Goals, habits, lists, money…" aria-label="Search everything" className={inputCls} />
          <div className="mt-3 flex max-h-[50vh] flex-col overflow-y-auto">
            {query.trim() === '' && (
              <p className="py-3 text-sm text-[var(--faint)]">Try “Spanish”, “Siwa” or “drum”.</p>
            )}
            {query.trim() !== '' && searchResults.length === 0 && (
              <p className="py-3 text-sm text-[var(--faint)]">Nothing found for “{query}”.</p>
            )}
            {searchResults.map((r, i) => (
              <button key={i} type="button" onClick={() => { r.go(); setModal(null); setQuery(''); }}
                className="flex items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-[var(--surface-2)]">
                <span className="min-w-0 truncate font-bold [overflow-wrap:anywhere]">{r.label}</span>
                <span className="shrink-0 text-xs font-semibold text-[var(--faint)]">{r.hint}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {/* create modal */}
      {modal === 'create' && (
        <Modal label="Create" onClose={() => setModal(null)}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">Create</h2>
            <button type="button" aria-label="Close create" onClick={() => setModal(null)}
              className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-3)] hover:text-white"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'New goal', icon: Target, color: '#8b7cff', go: () => { setTab('2027'); setSub('goals'); } },
              { label: 'New habit', icon: Flame, color: '#3ddc97', go: () => { setTab('habits'); setEditHabits(true); } },
              { label: 'Transaction', icon: Wallet, color: '#ffb454', go: () => setTab('money') },
              { label: 'New list', icon: ListChecks, color: '#ff7a9e', go: () => { setTab('lists'); setNewListOpen(true); } },
            ].map((o) => {
              const Icon = o.icon;
              return (
                <button key={o.label} type="button" onClick={() => { o.go(); setModal(null); }}
                  className="flex flex-col items-start gap-3 rounded-3xl border border-[var(--line)] p-4 text-left transition hover:bg-[var(--surface-2)]"
                  style={{ background: `linear-gradient(140deg, ${o.color}1f, var(--surface-2) 70%)` }}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl" style={{ background: `${o.color}2b`, color: o.color }}>
                    <Icon size={20} />
                  </span>
                  <span className="font-extrabold">{o.label}</span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => { setTab('2027'); setSub('lookback'); setModal(null); }}
            className="mt-3 flex w-full items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3 text-sm font-bold text-[var(--muted)] transition hover:text-white">
            <History size={16} /> Look back at 2026
          </button>
        </Modal>
      )}

      {/* edit goal modal */}
      {goalDraft && (
        <Modal label="Edit goal" onClose={() => setGoalDraft(null)}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">Edit goal</h2>
            <button type="button" aria-label="Close edit goal" onClick={() => setGoalDraft(null)}
              className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-3)] hover:text-white"><X size={18} /></button>
          </div>
          <div className="flex flex-col gap-3.5">
            <div>
              <label htmlFor="g-title" className={labelCls}>Goal</label>
              <input id="g-title" value={goalDraft.title} onChange={(e) => setGoalDraft({ ...goalDraft, title: e.target.value })} className={inputCls} />
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button key={c} type="button"
                  onClick={() => setGoalDraft({ ...goalDraft, category: c, color: CAT_COLOR[c] })}
                  className="rounded-full border px-3.5 py-1.5 text-[13px] font-bold transition"
                  style={goalDraft.category === c
                    ? { background: CAT_COLOR[c], borderColor: CAT_COLOR[c], color: '#14141d' }
                    : { borderColor: 'var(--line)', color: 'var(--muted)' }}>
                  {c}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="g-current" className={labelCls}>Progress</label>
                <input id="g-current" inputMode="numeric" value={goalDraft.current}
                  onChange={(e) => setGoalDraft({ ...goalDraft, current: parseFloat(e.target.value) || 0 })} className={inputCls} />
              </div>
              <div>
                <label htmlFor="g-target" className={labelCls}>Target</label>
                <input id="g-target" inputMode="numeric" value={goalDraft.target}
                  onChange={(e) => setGoalDraft({ ...goalDraft, target: parseFloat(e.target.value) || 1 })} className={inputCls} />
              </div>
              <div>
                <label htmlFor="g-unit" className={labelCls}>Unit</label>
                <input id="g-unit" value={goalDraft.unit}
                  onChange={(e) => setGoalDraft({ ...goalDraft, unit: e.target.value })} className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="g-step" className={labelCls}>+ button step</label>
                <input id="g-step" inputMode="numeric" value={goalDraft.step}
                  onChange={(e) => setGoalDraft({ ...goalDraft, step: parseFloat(e.target.value) || 1 })} className={inputCls} />
              </div>
              <div>
                <label htmlFor="g-helper" className={labelCls}>Helped by</label>
                <input id="g-helper" value={goalDraft.helper || ''}
                  onChange={(e) => setGoalDraft({ ...goalDraft, helper: e.target.value })}
                  placeholder="e.g. Workout" className={inputCls} />
              </div>
            </div>
            <div>
              <label htmlFor="g-sub" className={labelCls}>Next small step</label>
              <input id="g-sub" value={goalDraft.subtask || ''}
                onChange={(e) => setGoalDraft({ ...goalDraft, subtask: e.target.value })}
                placeholder="e.g. Run 3K" className={inputCls} />
            </div>
            <div className="mt-1 flex gap-3">
              <button type="button" onClick={() => setGoalDraft(null)}
                className="flex-1 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] py-3 text-sm font-extrabold text-[var(--muted)] transition hover:text-white">
                Cancel
              </button>
              <button type="button"
                onClick={() => { if (goalDraft.title.trim()) { saveEntity(goalDraft); setGoalDraft(null); } }}
                className="flex-1 rounded-2xl bg-gradient-to-r from-[#8b7cff] to-[#ff7a9e] py-3 text-sm font-extrabold text-white transition hover:brightness-110 active:scale-[0.98]">
                Save goal
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
