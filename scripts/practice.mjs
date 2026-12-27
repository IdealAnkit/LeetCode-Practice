// Saves LeetCode solutions, one commit for each problem.
//   node scripts/practice.mjs new                 a file for today
//   node scripts/practice.mjs new 2026-01-05      a file for one earlier day
//   node scripts/practice.mjs new 2026-01         a file for every day of a month
//   node scripts/practice.mjs save                commit and push every finished file
// Add py, java, js or another ending after "new" for a language other than C++.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const inbox = join(root, 'inbox');
const solutions = join(root, 'solutions');
const comment = { cpp: '//', c: '//', java: '//', js: '//', ts: '//', go: '//', py: '#', sql: '--' };
const marker = '===== Paste your solution below this line =====';
const labels = { link: 'Link', level: 'Level', question: 'Question in my own words', idea: 'My idea' };
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const nice = (s) => `${+s.slice(8)} ${months[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const git = (args, env = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
const squash = (code) => code.replace(/\s+/g, '');
const titleOf = (slug) => slug.split('-').map((w) => (/^(ii|iii|iv|vi|vii|viii|ix)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(' ');

/* Every saved solution, read back from its file. */
function saved() {
  if (!existsSync(solutions)) return [];
  return readdirSync(solutions, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => {
    const path = join(f.parentPath ?? f.path, f.name);
    const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
    const head = text.slice(0, text.indexOf('\n\n'));
    return {
      path: relative(root, path).replaceAll('\\', '/'),
      ext: extname(path).slice(1),
      title: head.match(/^\S+ (.+?)(?: \((Easy|Medium|Hard)\))?$/m)[1],
      level: head.match(/\((Easy|Medium|Hard)\)$/m)?.[1] ?? '',
      slug: head.match(/problems\/([a-z0-9-]+)/)[1],
      date: head.match(/Solved on (\d{4}-\d{2}-\d{2})/)[1],
      daily: /, daily question$/m.test(head),
      code: squash(text.slice(text.indexOf('\n\n'))),
    };
  }).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

function create(args) {
  const ext = args.find((a) => comment[a]) ?? 'cpp';
  const when = args.find((a) => !comment[a]) ?? today();
  let days;
  if (isDate(when)) days = [when];
  else if (/^\d{4}-(0[1-9]|1[0-2])$/.test(when)) {
    const last = new Date(Date.UTC(+when.slice(0, 4), +when.slice(5), 0)).getUTCDate();
    const done = new Set(saved().map((s) => s.date));
    days = Array.from({ length: last }, (_, i) => `${when}-${String(i + 1).padStart(2, '0')}`).filter((d) => d <= today() && !done.has(d));
  } else throw new Error(`"${when}" is not a day like 2026-01-05 or a month like 2026-01.`);
  if (days.some((d) => d > today())) throw new Error(`${when} is in the future.`);

  mkdirSync(inbox, { recursive: true });
  const c = comment[ext];
  const blank = [...Object.values(labels).map((l) => `${c} ${l}:`), `${c} ${marker}`, '', ''].join('\n');
  const files = days.map((d) => join(inbox, `${d}.${ext}`));
  const fresh = files.filter((f) => !existsSync(f));
  for (const f of fresh) writeFileSync(f, blank);
  if (!files.length) return console.log(`Every day of ${when} is already saved.`);
  console.log(files.length === 1 ? `Ready: inbox/${days[0]}.${ext}` : `Ready: ${files.length} files in the inbox folder, one for each day of ${when}.`);
  console.log('Fill in the link, paste your solution under the line, press Ctrl + S, then run 2-save.');
  if (!process.env.PRACTICE_NO_OPEN) open(files.length === 1 ? files : [inbox, files[0]]);
}

function open(paths) {
  const vscode = join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Microsoft VS Code', 'bin', 'code.cmd');
  if (existsSync(vscode)) spawnSync(`"${vscode}" ${paths.map((p) => `"${p}"`).join(' ')}`, { shell: true, stdio: 'ignore' });
  else if (process.platform === 'win32') spawnSync('explorer', [paths[0]], { stdio: 'ignore' });
}

/* Reads one inbox file. Returns { empty }, { problem } or the finished entry. */
function read(name, known) {
  const [day, ext] = [name.slice(0, name.lastIndexOf('.')), extname(name).slice(1)];
  const date = day.slice(0, 10);
  const text = readFileSync(join(inbox, name), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const cut = lines.findIndex((l) => l.includes(marker));
  if (!isDate(date) || !comment[ext]) return { problem: 'the file name must look like 2026-01-05.cpp' };
  if (date > today()) return { problem: 'this day is in the future' };
  if (cut < 0) return { problem: `the line "${marker}" is missing` };

  const field = {};
  let current;
  for (const raw of lines.slice(0, cut)) {
    const line = raw.trim().replace(/^(\/\/|#|--)\s?/, '').trim();
    const hit = Object.entries(labels).find(([, l]) => line.toLowerCase().startsWith(l.toLowerCase() + ':'));
    if (hit) { current = hit[0]; field[current] = line.slice(hit[1].length + 1).trim(); }
    else if (current && line) field[current] = `${field[current]} ${line}`.trim();
  }
  const code = lines.slice(cut + 1).join('\n').trim();
  if (!field.link && !code) return { empty: true };

  const slug = field.link?.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i)?.[1].toLowerCase();
  if (!slug) return { problem: 'the LeetCode link is missing' };
  if (squash(code).length < 15) return { problem: 'the solution is missing' };
  const level = field.level ? { e: 'Easy', m: 'Medium', h: 'Hard' }[field.level[0].toLowerCase()] : '';
  if (level === undefined) return { problem: 'Level must be Easy, Medium or Hard' };
  if (/example 1|constraints:/i.test(field.question ?? '') || (field.question ?? '').length > 500) return { problem: "write the question in one or two lines of your own, because LeetCode's text is copyrighted" };
  const daily = field.link.match(/envId=(\d{4}-\d{2}-\d{2})/)?.[1];
  if (daily && daily !== date) return { problem: `this link is the daily question of ${nice(daily)}, but the file says ${nice(date)}. If you really solved it on ${nice(date)}, delete everything after the ? in the link` };
  const same = known.find((k) => k.slug === slug && k.date === date) ?? known.find((k) => k.code === squash(code));
  if (same) return { problem: `this solution is already saved in ${same.path}` };
  return { date, ext, slug, title: titleOf(slug), level, daily: Boolean(daily), question: field.question, idea: field.idea, body: code, code: squash(code) };
}

function readme(list) {
  const count = (l) => list.filter((s) => s.level === l).length;
  const out = [`**${list.length}** ${list.length === 1 ? 'solution' : 'solutions'} saved here: ${count('Easy')} easy, ${count('Medium')} medium, ${count('Hard')} hard.`];
  const groups = Map.groupBy ? Map.groupBy(list, (s) => s.date.slice(0, 7)) : list.reduce((m, s) => m.set(s.date.slice(0, 7), [...(m.get(s.date.slice(0, 7)) ?? []), s]), new Map());
  let first = true;
  for (const [month, items] of groups) {
    out.push('', `<details${first ? ' open' : ''}>`, `<summary><b>${months[+month.slice(5) - 1]} ${month.slice(0, 4)}</b> (${items.length})</summary>`, '', '| Solved on | Problem | Level | Code |', '|---|---|---|---|');
    for (const s of items) out.push(`| ${+s.date.slice(8)} ${months[+month.slice(5) - 1].slice(0, 3)}${s.daily ? ' (daily)' : ''} | [${s.title}](https://leetcode.com/problems/${s.slug}/) | ${s.level} | [${s.ext}](${encodeURI(s.path)}) |`);
    out.push('', '</details>');
    first = false;
  }
  const path = join(root, 'README.md');
  const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const next = text.replace(/(<!-- list:start -->\n)[\s\S]*?(<!-- list:end -->)/, (_, a, b) => `${a}${list.length ? out.join('\n') : 'The first solution is on its way.'}\n${b}`);
  writeFileSync(path, next);
}

function commit(e) {
  const c = comment[e.ext];
  const folder = `solutions/${e.date.slice(0, 4)}/${e.date.slice(5, 7)}-${months[+e.date.slice(5, 7) - 1]}`;
  const path = `${folder}/${e.date.slice(8)}-${e.slug}.${e.ext}`;
  const head = [`${e.title}${e.level ? ` (${e.level})` : ''}`, `https://leetcode.com/problems/${e.slug}/`, `Solved on ${e.date}${e.daily ? ', daily question' : ''}`];
  if (e.question) head.push(`${labels.question}: ${e.question}`);
  if (e.idea) head.push(`${labels.idea}: ${e.idea}`);
  mkdirSync(join(root, folder), { recursive: true });
  writeFileSync(join(root, path), `${head.map((l) => `${c} ${l}`).join('\n')}\n\n${e.body}\n`);
  const late = e.date !== today();
  const message = [`Solve ${e.title}${e.level ? ` (${e.level})` : ''}`];
  if (late) message.push(`Solved on ${nice(e.date)}. Added to this repository on ${nice(today())}.`);
  try {
    readme(saved());
    git(['add', '--', path, 'README.md']);
    // The author date is the day the problem was solved. Git keeps the real saving time as the commit date.
    // Only the day is known for earlier problems, so their time is always 12:00.
    git(['commit', '-q', ...message.flatMap((m) => ['-m', m]), '--', path, 'README.md'], late ? { GIT_AUTHOR_DATE: `${e.date}T12:00:00+05:30` } : {});
  } catch (error) {
    try { git(['reset', '-q', '--', path, 'README.md']); } catch { /* nothing was staged */ }
    rmSync(join(root, path), { force: true });
    readme(saved());
    throw error;
  }
  return path;
}

function save() {
  const names = existsSync(inbox) ? readdirSync(inbox).filter((n) => !n.startsWith('.')).sort() : [];
  let done = 0, empty = 0;
  const problems = [];
  for (const name of names) {
    const entry = read(name, saved());
    if (entry.empty) { empty++; continue; }
    if (entry.problem) { problems.push(`  inbox/${name}: ${entry.problem}.`); continue; }
    const path = commit(entry);
    rmSync(join(inbox, name));
    console.log(`Saved: ${nice(entry.date)}, ${entry.title}  ->  ${path}`);
    done++;
  }
  if (problems.length) console.log(`\nPlease fix ${problems.length === 1 ? 'this file' : 'these files'} and save again:\n${problems.join('\n')}`);
  if (empty) console.log(`\n${empty} ${empty === 1 ? 'file is' : 'files are'} still empty, so nothing was saved for ${empty === 1 ? 'it' : 'them'}.`);
  if (!names.length) console.log('Nothing to save. Run 1-today first.');

  const waiting = +git(['rev-list', '--count', 'origin/main..HEAD']);
  if (waiting) {
    try { git(['push', '-q', 'origin', 'main']); console.log(`\nSent to GitHub: ${waiting} ${waiting === 1 ? 'commit' : 'commits'}.`); }
    catch (error) { console.log(`\nSaved on this laptop, but not sent to GitHub yet. Check your internet and run 2-save again.\n${error.stderr ?? ''}`); process.exitCode = 1; }
  }
  if (problems.length) process.exitCode = 1;
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'new') create(args.filter(Boolean));
  else if (command === 'save') save();
  else console.log('Use "new" or "save".');
} catch (error) {
  console.log(`Stopped: ${error.stderr || error.message}`);
  process.exitCode = 1;
}
