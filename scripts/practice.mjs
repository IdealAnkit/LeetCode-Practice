// Saves LeetCode solutions: one Markdown file and one commit for each submission.
//   node scripts/practice.mjs add 0     a solution of today
//   node scripts/practice.mjs add 3     a solution of three days ago
//   node scripts/practice.mjs page      refresh the numbers on the front page
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (path) => join(root, path);
const files = ['0-today', '1-yesterday', '2-days-ago', '3-days-ago', '4-days-ago', '5-days-ago', '6-days-ago'];
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// On a month page, submissions after the daily question are listed under this heading.
const more = '## More submissions';

// LeetCode's day is the UTC day, so a new one starts at 5:30 in the morning in India.
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const shift = (date, days) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);
const today = () => now().slice(0, 10);
const nice = (s) => `${+s.slice(8)} ${months[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const short = (s) => `${+s.slice(8)} ${months[+s.slice(5, 7) - 1].slice(0, 3)}`;
const folder = (s) => `${s.slice(0, 4)}/${s.slice(5, 7)}-${months[+s.slice(5, 7) - 1]}`;
const load = (path) => (existsSync(at(path)) ? readFileSync(at(path), 'utf8').replace(/\r\n/g, '\n') : undefined);
const git = (args, env = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
const squash = (code) => code.replace(/\s+/g, '');
const escape = (text) => text.replace(/[|[\]]/g, '\\$&');

/* ---------- the question ---------- */

const titleOf = (slug) => slug.split('-').filter(Boolean).map((w) => (/^(ii|iii|iv|vi|vii|viii|ix)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(' ');

/* The public list of daily questions, kept in "lists": [date, slug, number, level, title]. */
const questions = () => (load('lists/daily-questions.tsv') ?? '').trim().split('\n').slice(1).map((l) => l.split('\t'));

async function download() {
  const answer = await fetch('https://raw.githubusercontent.com/joric/leetcode/main/daily.csv', { signal: AbortSignal.timeout(10000) });
  if (!answer.ok) return;
  const list = (await answer.text()).trim().split(/\r?\n/).slice(1)
    .map((l) => l.match(/^(\d{4}-\d{2}-\d{2}),([a-z0-9-]+),(\d+),("(?:[^"]|"")+"|[^",]+),(Easy|Medium|Hard),/))
    .filter(Boolean)
    .map(([, date, slug, number, title, level]) => [date, slug, number, level, title.replace(/^"|"$/g, '').replaceAll('""', '"').replace(/[\t<>]/g, ' ').trim()]);
  if (list.length <= questions().length) return;
  mkdirSync(at('lists'), { recursive: true });
  writeFileSync(at('lists/daily-questions.tsv'), ['date\tslug\tnumber\tlevel\ttitle', ...list.map((q) => q.join('\t'))].join('\n') + '\n');
}

/* The name comes from the link. The list adds the number, the level and the exact spelling when it has them. */
async function lookUp(slug, date) {
  if (!questions().some((q) => q[0] === date)) await download().catch(() => {});
  const [, , number, level = '', title = titleOf(slug)] = questions().find((q) => q[1] === slug) ?? [];
  return { slug, level, name: number ? `${number}. ${title}` : title, daily: questions().find((q) => q[0] === date)?.[1] };
}

/* ---------- the pages ---------- */

const pages = (base) => (existsSync(at(base)) ? readdirSync(at(base)).sort().flatMap((year) => readdirSync(at(`${base}/${year}`)).sort().map((name) => `${base}/${year}/${name}`)) : []);

/* Every logged daily question, or every further submission, read back from the month pages. */
function logged(further = false) {
  return pages('log').flatMap((page) => {
    const month = page.slice(4, 11).replace('/', '-');
    return (load(page).split(more)[further ? 1 : 0] ?? '').split('\n').filter((l) => /^\| \d/.test(l))
      .map((row) => ({ date: `${month}-${row.match(/\d+/)[0].padStart(2, '0')}`, slug: row.match(/problems\/([a-z0-9-]+)/)?.[1], level: row.match(/(Easy|Medium|Hard) \|$/)?.[1], row }));
  }).sort((a, b) => a.date.localeCompare(b.date));
}

/* Every saved solution file. */
function saved() {
  return pages('solutions').flatMap((dir) => readdirSync(at(dir)).filter((n) => n.endsWith('.md')).map((name) => {
    const path = `${dir}/${name}`, text = load(path);
    return {
      path, slug: name.slice(3, -3), date: `${dir.slice(10, 14)}-${dir.slice(15, 17)}-${name.slice(0, 2)}`,
      name: text.match(/^# (.+)$/m)[1], level: text.match(/^- Level: (\w+)$/m)?.[1] ?? '',
      codes: [...text.matchAll(/^(`{3,})\w*\n([\s\S]*?)\n\1$/gm)].map((m) => squash(m[2])),
    };
  })).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

function monthPage(date, row, further) {
  const [main = '', tail] = (load(`log/${folder(date)}.md`) ?? '').split(more);
  const rows = main.split('\n').filter((l) => /^\| \d/.test(l));
  const rest = (tail ?? '').split('\n').filter((l) => /^\| \d/.test(l));
  (further ? rest : rows).push(row);
  const byDay = (a, b) => parseInt(a.slice(2)) - parseInt(b.slice(2));
  return `# ${months[+date.slice(5, 7) - 1]} ${date.slice(0, 4)}\n\n| Solved on | Daily question | Level |\n|---|---|---|\n${rows.sort(byDay).map((l) => l + '\n').join('')}`
    + (rest.length ? `\n${more}\n\n| Day | Submission | Level |\n|---|---|---|\n${rest.sort(byDay).map((l) => l + '\n').join('')}` : '');
}

function logSection() {
  const entries = logged(), further = logged(true);
  const count = (l) => entries.filter((e) => e.level === l).length;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const run = entries.reduce((n, e, i) => (i && shift(entries[i - 1].date, 1) === e.date ? n + 1 : 1), 0);
  const total = run === entries.length ? `**${run} daily questions in a row**` : `**${entries.length} daily questions**${run > 1 ? `, the last ${run} in a row` : ''}`;
  const problems = further.filter((e) => e.slug).length;
  const extra = further.length ? `\n\nOn ${new Set(further.map((e) => e.date)).size} of those days I submitted more than once: ${problems} more ${problems === 1 ? 'problem' : 'problems'} and ${plural(further.length - problems, 'repeat submission')}, listed on the month pages.` : '';
  const perMonth = new Map();
  for (const e of entries) perMonth.set(folder(e.date), (perMonth.get(folder(e.date)) ?? 0) + 1);
  const links = [...perMonth].reverse().map(([m, n]) => `- [${m.slice(8)} ${m.slice(0, 4)}](log/${m}.md) (${n})`);
  return `${total}, from ${nice(entries[0].date)} to ${nice(entries.at(-1).date)}: ${count('Easy')} easy, ${count('Medium')} medium, ${count('Hard')} hard.${extra}\n\n${links.join('\n')}\n`;
}

function solutionSection() {
  const list = saved();
  if (!list.length) return 'The first solution is on its way.\n';
  const perMonth = new Map();
  for (const s of list) perMonth.set(folder(s.date), [...(perMonth.get(folder(s.date)) ?? []), s]);
  return [...perMonth].map(([m, items], i) => `<details${i ? '' : ' open'}>\n<summary><b>${m.slice(8)} ${m.slice(0, 4)}</b> (${items.length})</summary>\n\n| Solved on | Solution | Level |\n|---|---|---|\n${items.map((s) => `| ${short(s.date)} | [${escape(s.name)}](${s.path}) | ${s.level} |\n`).join('')}\n</details>\n`).join('\n');
}

function frontPage() {
  const fill = (text, name, body) => text.replace(new RegExp(`(<!-- ${name}:start -->\\n)[\\s\\S]*?(<!-- ${name}:end -->)`), (_, a, b) => a + body + b);
  writeFileSync(at('README.md'), fill(fill(load('README.md'), 'log', logSection()), 'list', solutionSection()));
}

/* ---------- saving ---------- */

function store({ date, question, code, language, isDaily }) {
  const { slug, name, level } = question;
  const file = `solutions/${folder(date)}/${date.slice(8)}-${slug}.md`;
  const month = `log/${folder(date)}.md`;
  const old = load(file);
  const inLog = [...logged(), ...logged(true)].some((e) => e.date === date && e.slug === slug);
  const ticks = '`'.repeat(Math.max(3, ...[...code.matchAll(/`+/g)].map((m) => m[0].length + 1)));
  const block = `${ticks}${language}\n${code}\n${ticks}\n`;
  const late = date !== today();
  const title = `[${escape(name)}](https://leetcode.com/problems/${slug}/)`;

  let text, row, further = true, message, when = late ? `${date}T12:00:00+05:30` : now();
  let note = late ? `Solved on ${nice(date)}, added on ${nice(today())}.` : '';
  if (old) {
    const count = logged(true).filter((e) => e.date === date).length + 2;
    // The same code again changes nothing in the file. It is only one more submission.
    const same = saved().find((s) => s.path === file).codes.includes(squash(code));
    text = same ? old : `${old.trimEnd()}\n\n## Solution ${saved().find((s) => s.path === file).codes.length + 1}\n\n${block}`;
    row = `| ${short(date)} | Repeat submission (${count}) | |`;
    message = `Submit ${name} again`;
  } else {
    text = `# ${name}\n\n- Link: https://leetcode.com/problems/${slug}/\n${level ? `- Level: ${level}\n` : ''}- Solved on: ${nice(date)}${isDaily ? ' (daily question)' : ''}\n\n## Solution\n\n${block}`;
    message = `Solve ${name}`;
    if (inLog) {
      // The day already has a commit for this question, so adding the code is work of right now.
      message = `Add my solution of ${name}`;
      note = `Solved on ${nice(date)}.`;
      when = now();
    } else {
      row = `| ${short(date)} | ${title} | ${level} |`;
      further = !isDaily;
    }
  }

  const changed = [file, 'README.md', ...(row ? [month] : [])];
  const before = changed.map((p) => [p, load(p)]);
  try {
    for (const p of changed) mkdirSync(dirname(at(p)), { recursive: true });
    writeFileSync(at(file), text);
    if (row) writeFileSync(at(month), monthPage(date, row, further));
    frontPage();
    git(['add', '--', ...changed]);
    git(['commit', '-q', '-m', message, ...(note ? ['-m', note] : []), '--', ...changed], { GIT_AUTHOR_DATE: when });
  } catch (error) {
    try { git(['reset', '-q', '--', ...changed]); } catch { /* nothing was staged */ }
    for (const [p, was] of before) if (was === undefined) rmSync(at(p), { force: true }); else writeFileSync(at(p), was);
    throw error;
  }
  return { file, message };
}

function send() {
  const waiting = +git(['rev-list', '--count', 'origin/main..HEAD']);
  if (!waiting) return;
  try {
    git(['push', '-q', 'origin', 'main']);
    console.log(`Sent to GitHub: ${waiting} ${waiting === 1 ? 'commit' : 'commits'}.`);
  } catch {
    console.log('Saved on this laptop, but not sent to GitHub yet. Check your internet. It will be sent with your next solution.');
    process.exitCode = 1;
  }
}

/* ---------- the window ---------- */

/* Reads what is typed or pasted. Pasted text can have many lines: only an Enter pressed on its own ends it. */
function ask(question, { manyLines = false } = {}) {
  const { stdin, stdout } = process;
  stdout.write(`${question}\x1b[?2004h`);
  stdin.setEncoding('utf8');
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve) => {
    let text = '', last = 0, timer;
    const add = (part) => {
      const clean = part.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/[^\n\t\x20-\x7e\u00a1-\uffff]/g, '');
      text += clean;
      stdout.write(clean.replaceAll('\n', '\r\n'));
    };
    const end = () => {
      stdin.off('data', on);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\x1b[?2004l\r\n');
      // Windows Terminal marks the start and the end of pasted text. The marks are not part of the code.
      resolve(text.replace(/\[20[01]~/g, '').trim());
    };
    const on = (chunk) => {
      const quiet = Date.now() - last;
      last = Date.now();
      if (timer) { clearTimeout(timer.id); timer = undefined; add('\n'); }
      if (chunk.includes('\x03')) { end(); console.log('Stopped. Nothing was saved.'); process.exit(1); }
      if (chunk === '\x16') { add(clipboard()); last = Date.now(); return; }
      if (chunk === '\b' || chunk === '\x7f') { if (text && !text.endsWith('\n')) { text = text.slice(0, -1); stdout.write('\b \b'); } return; }
      const part = chunk.replace(/\x1b\[[0-9;?]*[A-Za-z~]/g, '');
      const alone = /^[\r\n]+$/.test(part) && quiet > 200;
      if (alone || (!manyLines && /[\r\n]$/.test(part))) {
        add(part.replace(/[\r\n]+$/, ''));
        timer = { id: setTimeout(end, 150) };
      } else add(part);
    };
    stdin.on('data', on);
  });
}

function clipboard() {
  try { return execFileSync('powershell', ['-NoProfile', '-Command', '[Console]::OutputEncoding = [Text.Encoding]::UTF8; Get-Clipboard -Raw'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/^\uFEFF/, ''); } catch { return ''; }
}

/* The language of a solution, or nothing when the text does not look like code. */
function languageOf(code) {
  if (squash(code).length < 15) return undefined;
  if (/^class \w+(\(.*\))?:|^\s*def \w+\(/m.test(code)) return 'python';
  if (/\bpublic\s*:|#include|\bvector<|\w::\w/.test(code)) return 'cpp';
  if (/^\s*(public\s+)?class \w+[\s\S]*\bpublic\s+[\w<>[\], ]+\(/m.test(code)) return 'java';
  if (/^(var|let|const) \w+ = (async )?(function|\()|^(async )?function \w+\(/m.test(code)) return /\)\s*:\s*\w+[^\n]*(\{|=>)/.test(code) ? 'typescript' : 'javascript';
  if (/^\s*(select|with|delete|update)\b[\s\S]*\b(from|set)\b/im.test(code)) return 'sql';
  if (/^func \w*\(/m.test(code)) return 'go';
  if (/^\s*class \w+[\s\S]*\{[\s\S]*\}/m.test(code)) return 'cpp';
  if (/^[\w*\s]+\([^)]*\)\s*\{/m.test(code)) return 'c';
  return undefined;
}

/* True when brackets do not close, which means that the start or the end was not copied. */
function looksCut(code) {
  const bare = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '');
  const n = (c) => bare.split(c).length;
  return n('{') !== n('}') || n('(') !== n(')') || n('[') !== n(']');
}

async function add(days) {
  if (!files[days]) throw new Error('Choose a number from 0 (today) to 6 (six days ago).');
  if (!process.stdin.isTTY) throw new Error('Please double-click the file, so that it opens in its own window.');
  const date = shift(today(), -days);
  console.log(`Solution of ${nice(date)} (${days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`})`);
  if (new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()) !== today()) console.log("It is before 5:30 in the morning, so LeetCode's new day has not started yet.");

  let link, slug;
  while (true) {
    link = await ask('\n1. Paste the LeetCode link and press Enter:\n> ');
    slug = link.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i)?.[1].toLowerCase();
    if (slug && titleOf(slug)) break;
    console.log('That is not a LeetCode problem link. It looks like https://leetcode.com/problems/two-sum/');
  }
  const linkDay = link.match(/envType=daily-question&envId=(\d{4}-\d{2}-\d{2})/)?.[1];
  if (linkDay && linkDay !== date) {
    const right = files[Math.round((Date.parse(today()) - Date.parse(linkDay)) / 864e5)];
    console.log(`\nThis link is the daily question of ${nice(linkDay)}, but you opened the file for ${nice(date)}.${right ? `\nFor ${nice(linkDay)}, close this window and open ${right}.cmd.` : ''}`);
    if (!/^y/i.test(await ask(`Did you really solve it on ${nice(date)}? y or n: `))) return console.log('Nothing was saved.');
  }

  const question = await lookUp(slug, date);
  console.log(`\nProblem: ${question.name}${question.level ? ` (${question.level})` : ''}`);
  const hasDaily = logged().some((e) => e.date === date);
  let isDaily = linkDay === date || question.daily === slug;
  if (!isDaily && !question.daily && !hasDaily) isDaily = !/^n/i.test(await ask(`Is this the daily question of ${nice(date)}? Enter = yes, n = no: `));

  let code, language;
  while (true) {
    code = await ask('\n2. Paste your solution and press Enter:\n', { manyLines: true });
    if (!code) { code = clipboard().replace(/\r\n?/g, '\n').trim(); if (languageOf(code)) console.log('Nothing was pasted, so I took the code you copied.'); }
    language = languageOf(code);
    const twins = code ? saved().filter((s) => s.codes.includes(squash(code))) : [];
    if (twins.length && twins.every((s) => s.slug !== slug)) { console.log(`\nThis code is already saved for another problem: ${twins[0].name}. Copy the right one and paste it.`); continue; }
    if (twins.some((s) => s.date === date)) {
      if (!/^y/i.test(await ask('\nThis code is already saved for this day. Did you submit the same code again? y = yes, Enter = paste a different one: '))) continue;
      break;
    }
    if (language && !looksCut(code)) break;
    console.log(language ? '\nSome brackets do not close, so a part of the code may be missing.' : '\nThat does not look like a full solution.');
    if (code && /^y/i.test(await ask('Save it anyway? y = yes, Enter = paste again: '))) break;
  }

  try { git(['pull', '-q', '--ff-only']); } catch { /* offline: it is sent later */ }
  const { file, message } = store({ date, question, code, language: language ?? '', isDaily });
  console.log(`\nSaved ${code.split('\n').length} lines: ${message}\nFile: ${file}`);
  send();

  const have = new Set(logged().map((e) => e.date));
  const missing = files.map((name, i) => [name, shift(today(), -i)]).slice(1).filter(([, d]) => !have.has(d) && d > logged()[0].date);
  if (missing.length) console.log(`\nNot saved yet:\n${missing.map(([name, d]) => `  ${nice(d)}  ->  ${name}.cmd`).join('\n')}`);
}

const [command, value] = process.argv.slice(2);
try {
  if (command === 'add') await add(Number(value ?? 0));
  else if (command === 'page') frontPage();
  else console.log('Use "add 0" to "add 6", or "page".');
} catch (error) {
  console.log(`\nStopped, nothing was saved: ${error.stderr || error.message}`);
  process.exitCode = 1;
}
