// Sample data plus the user's own workouts. Samples are dated from today, so the app always looks alive.
// Later all of this comes from the server.
import { state, dayAt, today, sum, last7 } from './lib.js';

// pace = per ACTIVE minute (rest excluded), top = highest pace, run = most jumps without a miss,
// seconds = whole workout, tricks = how many of each difficulty
const SAMPLE = [
  { id: 1, type: 'rope', ago: 0, at: '07:51', count: 625, seconds: 482, pace: 132, top: 168, run: 214, misses: 4, kcal: 68, tricks: { easy: 4, medium: 3, hard: 1, epic: 0 } },
  { id: 2, type: 'rope', ago: 0, at: '07:18', count: 268, seconds: 241, pace: 125, top: 171, run: 142, misses: 3, kcal: 19, tricks: { easy: 1, medium: 1, hard: 0, epic: 0 } },
  { id: 3, type: 'rope', ago: 1, at: '18:00', count: 457, seconds: 452, pace: 95, top: 138, run: 126, misses: 6, kcal: 43, tricks: { easy: 3, medium: 2, hard: 1, epic: 1 } },
  { id: 4, type: 'rope', ago: 2, at: '17:35', count: 390, seconds: 375, pace: 104, top: 131, run: 97, misses: 7, kcal: 37, tricks: { easy: 3, medium: 1, hard: 0, epic: 0 } },
  { id: 7, type: 'rope', ago: 5, at: '18:10', count: 310, seconds: 330, pace: 98, top: 127, run: 88, misses: 6, kcal: 31, tricks: { easy: 2, medium: 1, hard: 0, epic: 0 } },
  { id: 8, type: 'rope', ago: 9, at: '17:40', count: 420, seconds: 445, pace: 96, top: 124, run: 91, misses: 8, kcal: 41, tricks: { easy: 3, medium: 1, hard: 0, epic: 0 } },
  { id: 9, type: 'rope', ago: 11, at: '18:25', count: 280, seconds: 310, pace: 92, top: 119, run: 74, misses: 7, kcal: 28, tricks: { easy: 2, medium: 0, hard: 0, epic: 0 } },
  { id: 5, type: 'box', ago: 0, at: '08:02', count: 138, seconds: 409, pace: 32, top: 58, kcal: 17, combos: 26, longest: 6, kicks: 14, types: { jab: 52, cross: 38, hook: 30, uppercut: 18 }, left: 76, rounds: [41, 52, 45] },
  { id: 6, type: 'box', ago: 1, at: '19:00', count: 205, seconds: 540, pace: 36, top: 64, kcal: 25, combos: 34, longest: 7, kicks: 9, types: { jab: 78, cross: 59, hook: 42, uppercut: 26 }, left: 112, rounds: [62, 74, 69] },
  { id: 10, type: 'box', ago: 4, at: '18:30', count: 120, seconds: 400, pace: 30, top: 49, kcal: 15, combos: 19, longest: 5, kicks: 6, types: { jab: 46, cross: 34, hook: 26, uppercut: 14 }, left: 66, rounds: [38, 42, 40] },
];

export function workouts(type) {
  const list = [...state.own, ...(state.settings.sample ? SAMPLE.map(w => ({ ...w, date: dayAt(-w.ago), sample: true })) : [])];
  return list.filter(w => !type || w.type === type).sort((a, b) => (b.date + b.at).localeCompare(a.date + a.at));
}
export const findWorkout = id => state.demo?.id == id ? state.demo : workouts().find(w => w.id == id);
export const inDays = (list, days) => list.filter(w => days.includes(w.date));

export function streak() {
  const days = new Set(workouts().map(w => w.date));
  let n = 0, i = days.has(today()) ? 0 : -1; // the streak is alive until the end of today
  while (days.has(dayAt(i--))) n++;
  return n;
}

export const CLUB = { name: 'Qanquer Demo Club', city: 'Almaty', country: 'Kazakhstan' };
// days = trained at home, oldest first, today last
const A = (id, name, jumps, punches, tricks, streak, days, more = {}) => ({ id, name, jumps, punches, tricks, streak, days: [...days].map(Number), club: CLUB.name, city: 'Almaty', country: 'Kazakhstan', ...more });
const ATHLETES = [
  A('a1', 'Alikhan S.', 3120, 640, 31, 12, '1111111'), A('a2', 'Dana K.', 2680, 390, 38, 7, '1111111'),
  A('a3', 'Miras T.', 2170, 720, 14, 4, '0101111'), A('a4', 'Aizere B.', 1890, 210, 26, 0, '1101100'),
  A('a5', 'Sanzhar O.', 1540, 580, 9, 1, '1010001'), A('a6', 'Tomiris A.', 1310, 160, 19, 2, '0100011'),
  A('a7', 'Yerlan M.', 980, 430, 6, 1, '1001010'), A('a8', 'Kamila R.', 640, 95, 11, 0, '0010000'),
  A('a9', 'Nurlan D.', 0, 0, 0, 0, '0000000'),
  A('b1', 'Arman Zh.', 3460, 810, 35, 15, '1111111', { club: 'Sample Boxing Gym' }), A('b2', 'Ruslan P.', 2410, 905, 12, 6, '0111111', { club: 'Sample Boxing Gym' }),
  A('b3', 'Inkar N.', 4020, 340, 52, 21, '1111111', { club: 'Sample Rope Team', city: 'Astana' }), A('b4', 'Daniyar E.', 2790, 760, 18, 3, '1010111', { club: 'Sample Rope Team', city: 'Astana' }),
  A('b5', 'Zhanel U.', 1980, 415, 29, 3, '1101110', { club: 'Sample Club', city: 'Shymkent' }),
  A('c1', 'Yuki H.', 5230, 120, 74, 34, '1111111', { club: 'Sample Skippers', city: 'Osaka', country: 'Japan' }), A('c2', 'Lucas F.', 3890, 1140, 27, 9, '1111111', { club: 'Sample Academy', city: 'São Paulo', country: 'Brazil' }),
  A('c3', 'Emma V.', 4480, 280, 61, 18, '1111111', { club: 'Sample Jumpers', city: 'Ghent', country: 'Belgium' }),
];
export function meAthlete() {
  const week = last7(), list = inDays(workouts(), week), rope = list.filter(w => w.type === 'rope');
  return {
    id: 'me', me: true, club: CLUB.name, city: CLUB.city, country: CLUB.country, streak: streak(),
    jumps: sum(rope, w => w.count), punches: sum(list.filter(w => w.type === 'box'), w => w.count),
    tricks: sum(rope, w => w.tricks ? sum(Object.values(w.tricks)) : 0), days: week.map(d => +list.some(w => w.date === d)),
  };
}
export const athletes = () => [...ATHLETES, meAthlete()];
export const homework = () => state.homework ?? [
  { id: 1, who: 'all', what: 'jumps', n: 1000 },
  { id: 2, who: 'me', what: 'five-punch', n: 20 },
];
export const titles = () => state.titles ?? [{ who: 'a1', text: 'Regional champion' }, { who: 'a2', text: 'City champion' }, { who: 'me', text: 'City finalist' }];
