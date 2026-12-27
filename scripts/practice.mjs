// Saves LeetCode solutions, one commit for each problem.
//   node scripts/practice.mjs log                 log today's daily question as solved; run it again to log another submission
//   node scripts/practice.mjs page                refresh the numbers on the front page
//   node scripts/practice.mjs new                 a file for today
//   node scripts/practice.mjs new 2026-01-05      a file for one earlier day
//   node scripts/practice.mjs past                add earlier days one after another, by copying each solution
//   node scripts/practice.mjs past 2026-03-01     the same, starting from that day
//   node scripts/practice.mjs save                commit and push every finished file
// Add py, java, js or another ending after "new" for a language other than C++.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const inbox = join(root, 'inbox');
const solutions = join(root, 'solutions');
const lists = join(root, 'lists');
const comment = { cpp: '//', c: '//', java: '//', js: '//', ts: '//', go: '//', py: '#', sql: '--' };
const marker = '===== Paste your solution below this line =====';
const labels = { link: 'Link', level: 'Level', question: 'Question in my own words', idea: 'My idea' };
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// LeetCode's day is the UTC day, so a new one starts at 5:30 in the morning in India.
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const today = () => now().slice(0, 10);
const nextDay = (s) => new Date(Date.parse(s) + 864e5).toISOString().slice(0, 10);
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const nice = (s) => `${+s.slice(8)} ${months[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const git = (args, env = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
const squash = (code) => code.replace(/\s+/g, '');
const titleOf = (slug) => slug.split('-').map((w) => (/^(ii|iii|iv|vi|vii|viii|ix)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(' ');

/* Daily questions of earlier days: [date, slug, number, level, title]. The list stays on my laptop. */
function questions() {
  const file = join(lists, 'daily-questions.tsv');
  return existsSync(file) ? readFileSync(file, 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split('\t')) : [];
}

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
  if (!isDate(when)) throw new Error(`"${when}" is not a day like 2026-01-05.`);
  if (when > today()) throw new Error(`${when} is in the future.`);

  mkdirSync(inbox, { recursive: true });
  const c = comment[ext];
  const file = join(inbox, `${when}.${ext}`);
  if (!existsSync(file)) writeFileSync(file, [...Object.values(labels).map((l) => `${c} ${l}:`), `${c} ${marker}`, '', ''].join('\n'));
  console.log(`Ready: inbox/${when}.${ext}`);
  console.log('Fill in the link, paste your solution under the line, press Ctrl + S, then run 2-save.');
  if (!process.env.PRACTICE_TEST) open([file]);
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
  const [, , , listLevel = '', title = titleOf(slug)] = questions().find((q) => q[1] === slug) ?? [];
  return { date, ext, slug, title, level: level || listLevel, daily: Boolean(daily), question: field.question, idea: field.idea, body: code, code: squash(code) };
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
    git(['commit', '-q', ...message.flatMap((m) => ['-m', m]), '--', path, 'README.md'], { GIT_AUTHOR_DATE: late ? `${e.date}T12:00:00+05:30` : now() });
  } catch (error) {
    try { git(['reset', '-q', '--', path, 'README.md']); } catch { /* nothing was staged */ }
    rmSync(join(root, path), { force: true });
    readme(saved());
    throw error;
  }
  return path;
}

// On a month page, submissions after the daily question are listed under this heading.
const more = '## More submissions';

/* Every logged daily question, or every further submission, read back from the month pages. */
function logged(further = false) {
  const base = join(root, 'log');
  if (!existsSync(base)) return [];
  return readdirSync(base).flatMap((year) => readdirSync(join(base, year)).flatMap((name) => {
    const month = `${year}-${name.slice(0, 2)}`;
    return (readFileSync(join(base, year, name), 'utf8').split(more)[further ? 1 : 0] ?? '').split(/\r?\n/).filter((l) => /^\| \d/.test(l))
      .map((row) => ({ date: `${month}-${row.match(/\d+/)[0].padStart(2, '0')}`, level: row.match(/(Easy|Medium|Hard) \|$/)?.[1], row }));
  })).sort((a, b) => a.date.localeCompare(b.date));
}

/* The public list of daily questions. A new question arrives there before about noon in India. */
async function download() {
  const answer = await fetch('https://raw.githubusercontent.com/joric/leetcode/main/daily.csv', { signal: AbortSignal.timeout(20000) });
  if (!answer.ok) throw new Error(`the list answered ${answer.status}`);
  const list = (await answer.text()).trim().split(/\r?\n/).slice(1)
    .map((l) => l.match(/^(\d{4}-\d{2}-\d{2}),([a-z0-9-]+),(\d+),("(?:[^"]|"")+"|[^",]+),(Easy|Medium|Hard),/))
    .filter((m) => m && isDate(m[1]))
    .map(([, date, slug, number, title, level]) => [date, slug, number, level, title.replace(/^"|"$/g, '').replaceAll('""', '"').replace(/[\t<>]/g, ' ').trim()]);
  if (list.length > questions().length) {
    mkdirSync(lists, { recursive: true });
    writeFileSync(join(lists, 'daily-questions.tsv'), ['date\tslug\tnumber\tlevel\ttitle', ...list.map((q) => q.join('\t'))].join('\n') + '\n');
  }
  return list;
}

function commitLog([date, slug, number, level, title], at) {
  const month = months[+date.slice(5, 7) - 1];
  const file = `log/${date.slice(0, 4)}/${date.slice(5, 7)}-${month}.md`;
  const page = join(root, file);
  const front = join(root, 'README.md');
  const before = [existsSync(page) ? readFileSync(page, 'utf8') : undefined, readFileSync(front, 'utf8')];
  try {
    const row = `| ${+date.slice(8)} ${month.slice(0, 3)} | [${number}. ${title.replace(/[|[\]]/g, '\\$&')}](https://leetcode.com/problems/${slug}/) | ${level} |`;
    const rows = [...logged().filter((e) => e.date.startsWith(date.slice(0, 7))), { date, row }].sort((a, b) => a.date.localeCompare(b.date)).map((e) => e.row);
    mkdirSync(dirname(page), { recursive: true });
    writeFileSync(page, `# ${month} ${date.slice(0, 4)}\n\n| Solved on | Daily question | Level |\n|---|---|---|\n${rows.join('\n')}\n${before[0]?.includes(more) ? `\n${more}${before[0].split(more)[1]}` : ''}`);
    frontPage();
    git(['add', '--', file, 'README.md']);
    const note = date === today() ? [] : ['-m', `Solved on ${nice(date)}, logged on ${nice(today())}.`];
    git(['commit', '-q', '-m', `Solve ${number}. ${title}`, ...note, '--', file, 'README.md'], { GIT_AUTHOR_DATE: at });
  } catch (error) {
    try { git(['reset', '-q', '--', file, 'README.md']); } catch { /* nothing was staged */ }
    if (before[0] === undefined) rmSync(page, { force: true }); else writeFileSync(page, before[0]);
    writeFileSync(front, before[1]);
    throw error;
  }
}

/* Another submission on a day whose daily question is already logged: the same question again, or another problem. */
function commitMore(date, slug) {
  const month = months[+date.slice(5, 7) - 1];
  const file = `log/${date.slice(0, 4)}/${date.slice(5, 7)}-${month}.md`;
  const page = join(root, file);
  const front = join(root, 'README.md');
  const before = [readFileSync(page, 'utf8'), readFileSync(front, 'utf8')];
  const count = logged(true).filter((e) => e.date === date).length + 2;
  const [, , number, level = '', title = slug && titleOf(slug)] = questions().find((q) => q[1] === slug) ?? [];
  const name = `${number ? `${number}. ` : ''}${title}`;
  const entry = slug ? `[${name.replace(/[|[\]]/g, '\\$&')}](https://leetcode.com/problems/${slug}/)` : `Repeat submission (${count})`;
  try {
    const text = before[0].replace(/\r\n/g, '\n');
    writeFileSync(page, `${text}${text.includes(more) ? '' : `\n${more}\n\n| Day | Submission | Level |\n|---|---|---|\n`}| ${+date.slice(8)} ${month.slice(0, 3)} | ${entry} | ${level} |\n`);
    frontPage();
    git(['add', '--', file, 'README.md']);
    git(['commit', '-q', '-m', slug ? `Solve ${name}` : `Submit again (${count})`, '--', file, 'README.md'], { GIT_AUTHOR_DATE: now() });
  } catch (error) {
    try { git(['reset', '-q', '--', file, 'README.md']); } catch { /* nothing was staged */ }
    writeFileSync(page, before[0]);
    writeFileSync(front, before[1]);
    throw error;
  }
  return slug ? name : `submission ${count} of the day`;
}

/* Refreshes the numbers on the front page. */
function frontPage() {
  const front = join(root, 'README.md');
  writeFileSync(front, readFileSync(front, 'utf8').replace(/\r\n/g, '\n').replace(/(<!-- log:start -->\n)[\s\S]*?(<!-- log:end -->)/, (_, a, b) => a + summary(logged()) + b));
}

function summary(entries) {
  const further = logged(true);
  const problems = further.filter((e) => e.row.includes('leetcode.com')).length;
  const extra = further.length ? `\n\nOn ${new Set(further.map((e) => e.date)).size} of those days I submitted more than once: ${problems} more ${problems === 1 ? 'problem' : 'problems'} and ${further.length - problems} repeat ${further.length - problems === 1 ? 'submission' : 'submissions'}, listed on the month pages.` : '';
  const count = (l) => entries.filter((e) => e.level === l).length;
  const run = entries.reduce((n, e, i) => (i && nextDay(entries[i - 1].date) === e.date ? n + 1 : 1), 0);
  const total = run === entries.length ? `**${run} daily questions in a row**` : `**${entries.length} daily questions**${run > 1 ? `, the last ${run} in a row` : ''}`;
  const pages = new Map();
  for (const e of entries) pages.set(e.date.slice(0, 7), (pages.get(e.date.slice(0, 7)) ?? 0) + 1);
  const links = [...pages].reverse().map(([m, n]) => { const name = months[+m.slice(5) - 1]; return `- [${name} ${m.slice(0, 4)}](log/${m.slice(0, 4)}/${m.slice(5)}-${name}.md) (${n})`; });
  return `${total}, from ${nice(entries[0].date)} to ${nice(entries.at(-1).date)}: ${count('Easy')} easy, ${count('Medium')} medium, ${count('Hard')} hard.${extra}\n\n${links.join('\n')}\n`;
}

/* Logs today's daily question. Running it means "I solved it today". */
async function log() {
  const file = join(lists, 'solved.txt');
  // Days that are noted but not logged yet: the day, then the moment it was noted, or "no" when it was not solved.
  const notes = new Map(existsSync(file) ? readFileSync(file, 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => l.split(' ')) : []);
  const keep = () => { mkdirSync(lists, { recursive: true }); writeFileSync(file, [...notes].map((n) => n.join(' ') + '\n').join('')); };
  const done = new Set(logged().map((e) => e.date));
  const day = today();
  const input = createInterface({ input: process.stdin });
  const answers = input[Symbol.asyncIterator]();
  const ask = async (question) => { process.stdout.write(question); const { value, done: closed } = await answers.next(); if (closed) console.log(); return closed ? undefined : value.trim(); };

  if (done.has(day)) {
    console.log(`The daily question of ${nice(day)} is already logged.\n`);
    const answer = await ask('Did you submit again on LeetCode?\n  y       the same question again\n  a link  another problem you solved\n  Enter   no\n> ');
    const link = answer?.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i)?.[1].toLowerCase();
    // The link of a problem that is already listed today means the same question again.
    const slug = [...logged(), ...logged(true)].some((e) => e.date === day && e.row.includes(`/problems/${link}/`)) ? undefined : link;
    if (link || /^y(es)?$/i.test(answer ?? '')) console.log(`Logged: ${nice(day)}, ${commitMore(day, slug)}`);
    else console.log(answer && !/^no?$/i.test(answer) ? 'That was not y or a LeetCode link, so nothing was added.' : 'Nothing was added.');
  } else if (!notes.has(day)) { notes.set(day, now()); keep(); }

  const missed = [];
  for (let d = nextDay([...done].sort().at(-1) ?? day); d < day; d = nextDay(d)) if (!done.has(d) && !notes.has(d)) missed.push(d);
  for (const d of missed) {
    const answer = await ask(`You did not log ${nice(d)}. Did you solve that daily question on that day? y or n: `);
    if (answer === undefined) break;
    if (/^y/i.test(answer)) notes.set(d, `${d}T12:00:00+05:30`);
    else if (/^n/i.test(answer)) notes.set(d, 'no');
  }
  if (missed.length) keep();
  input.close();

  const waiting = [...notes].filter(([d, at]) => at !== 'no' && !done.has(d)).sort();
  if (waiting.length) {
    let list = [], offline = false;
    try { list = await download(); } catch { offline = true; }
    for (const [d, at] of waiting) {
      const question = list.find((q) => q[0] === d);
      if (question) {
        commitLog(question, at);
        notes.delete(d);
        keep();
        console.log(`Logged: ${nice(d)}, ${question[2]}. ${question[4]} (${question[3]})`);
      } else if (offline) console.log(`${nice(d)} is noted, but there is no internet. Double-click again later to send it.`);
      else console.log(`${nice(d)} is noted. Its question is not in the public list yet (it usually arrives before noon), so your next double-click will send it.`);
    }
  }
  send();
}

/* Pushes every commit that is not on GitHub yet. */
function send() {
  const waiting = +git(['rev-list', '--count', 'origin/main..HEAD']);
  if (waiting) {
    try { git(['push', '-q', 'origin', 'main']); console.log(`\nSent to GitHub: ${waiting} ${waiting === 1 ? 'commit' : 'commits'}.`); }
    catch (error) { console.log(`\nSaved on this laptop, but not sent to GitHub yet. Check your internet and double-click again later.\n${error.stderr ?? ''}`); process.exitCode = 1; }
  }
}

/* Goes through earlier days. I open each solution and copy it myself; this only opens the page and files the code. */
async function past(start = '2026-01-01') {
  if (!isDate(start)) throw new Error(`"${start}" is not a day like 2026-01-05.`);
  const skipFile = join(lists, 'skipped.txt');
  if (!questions().length) throw new Error('lists/daily-questions.tsv is missing.');
  const skipped = new Set(existsSync(skipFile) ? readFileSync(skipFile, 'utf8').split(/\s+/) : []);
  const have = new Set(saved().map((s) => `${s.date} ${s.slug}`));
  const known = new Set(saved().map((s) => s.slug));
  const queue = questions()
    .filter(([date, slug]) => date >= start && date < today() && /^[a-z0-9-]+$/.test(slug) && !have.has(`${date} ${slug}`) && !known.has(slug) && !skipped.has(date));

  console.log(`${queue.length} earlier days left from ${nice(start)}.\n\nFor each day:\n  1. Open your accepted solution on the page that opens, and check its date.\n  2. Copy the code.\n  3. Come back here and press Enter.\n\nOther answers:\n  2026-01-06   you solved it on that day instead\n  s            skip this day\n  q            stop and send everything to GitHub\n`);
  const input = createInterface({ input: process.stdin });
  const answers = input[Symbol.asyncIterator]();
  let done = 0, last = '';
  outer: for (const [i, [date, slug, number, level, title]] of queue.entries()) {
    console.log(`\n[${i + 1} of ${queue.length}]  ${nice(date)}:  ${number}. ${title} (${level})`);
    if (!process.env.PRACTICE_TEST) browse(`https://leetcode.com/problems/${slug}/submissions/`);
    while (true) {
      process.stdout.write('Copied your code? Enter = save, or a date, s, q: ');
      const { value, done: closed } = await answers.next();
      const answer = (value ?? 'q').trim().toLowerCase();
      if (closed || answer === 'q') break outer;
      if (answer === 's') { mkdirSync(lists, { recursive: true }); writeFileSync(skipFile, [...skipped.add(date)].filter(Boolean).join('\n') + '\n'); break; }
      if (answer && !isDate(answer)) { console.log('  Please press Enter, or type a date like 2026-01-06, s or q.'); continue; }
      const solvedOn = answer || date;
      if (solvedOn > today()) { console.log('  That day is in the future.'); continue; }
      const body = clipboard();
      const ext = language(body);
      if (!ext) { console.log('  The copied text does not look like a solution. Copy the code and press Enter again.'); continue; }
      if (squash(body) === last) { console.log('  This is still the code from the last question. Copy the new one and press Enter again.'); continue; }
      const same = saved().find((k) => k.code === squash(body));
      if (same) { console.log(`  This code is already saved in ${same.path}. Copy the right one and press Enter again.`); continue; }
      commit({ date: solvedOn, ext, slug, title, level, daily: solvedOn === date, body, code: squash(body) });
      last = squash(body);
      done++;
      console.log(`  Saved ${body.split('\n').length} lines of ${ext} for ${nice(solvedOn)}.`);
      break;
    }
  }
  input.close();
  console.log(`\n\n${done} ${done === 1 ? 'solution' : 'solutions'} added this time.`);
  send();
}

function browse(url) {
  if (process.platform === 'win32') spawnSync('rundll32', ['url.dll,FileProtocolHandler', url], { stdio: 'ignore' });
  else spawnSync(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { stdio: 'ignore' });
}

/* The clipboard is read only when Enter is pressed. */
function clipboard() {
  const text = process.env.PRACTICE_TEST
    ? readFileSync(process.env.PRACTICE_TEST, 'utf8')
    : execFileSync('powershell', ['-NoProfile', '-Command', '[Console]::OutputEncoding = [Text.Encoding]::UTF8; Get-Clipboard -Raw'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
}

/* The language of a pasted LeetCode solution, or nothing when it is not code. */
function language(code) {
  if (squash(code).length < 15) return undefined;
  if (/^class \w+(\(.*\))?:|^\s*def \w+\(/m.test(code)) return 'py';
  if (/\bpublic\s*:|#include|\bvector<|\w::\w/.test(code)) return 'cpp';
  if (/^\s*(public\s+)?class \w+[\s\S]*\bpublic\s+[\w<>[\], ]+\(/m.test(code)) return 'java';
  if (/^(var|let|const) \w+ = (async )?(function|\()|^function \w+\(/m.test(code)) return 'js';
  if (/^\s*(select|with|delete|update)\b[\s\S]*\b(from|set)\b/i.test(code)) return 'sql';
  if (/^\s*class \w+[\s\S]*\{[\s\S]*\}/m.test(code)) return 'cpp';
  return undefined;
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

  send();
  if (problems.length) process.exitCode = 1;
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'log') await log();
  else if (command === 'new') create(args.filter(Boolean));
  else if (command === 'save') save();
  else if (command === 'past') await past(...args.filter(Boolean));
  else if (command === 'page') frontPage();
  else console.log('Use "log", "new", "save" or "past".');
} catch (error) {
  console.log(`Stopped: ${error.stderr || error.message}`);
  process.exitCode = 1;
}
