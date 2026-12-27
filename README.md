# LeetCode Practice

I solve LeetCode problems every day, starting with the daily question. This repository keeps a log of those questions, and my own solutions.

My profile: [leetcode.com/u/IdealAnkit](https://leetcode.com/u/IdealAnkit/)

## Daily question log

<!-- log:start -->
**365 daily questions in a row**, from 28 December 2025 to 27 December 2026: 97 easy, 184 medium, 84 hard.

On 53 of those days I submitted more than once: 7 more problems and 62 repeat submissions, listed on the month pages.

- [December 2026](log/2026/12-December.md) (27)
- [November 2026](log/2026/11-November.md) (30)
- [October 2026](log/2026/10-October.md) (31)
- [September 2026](log/2026/09-September.md) (30)
- [August 2026](log/2026/08-August.md) (31)
- [July 2026](log/2026/07-July.md) (31)
- [June 2026](log/2026/06-June.md) (30)
- [May 2026](log/2026/05-May.md) (31)
- [April 2026](log/2026/04-April.md) (30)
- [March 2026](log/2026/03-March.md) (31)
- [February 2026](log/2026/02-February.md) (28)
- [January 2026](log/2026/01-January.md) (31)
- [December 2025](log/2025/12-December.md) (4)
<!-- log:end -->

## Solutions

<!-- list:start -->
The first solution is on its way.
<!-- list:end -->

## About the dates

- Each commit is dated on the day I solved the problem on LeetCode.
- The daily question log up to 27 December 2026 was added on 27 December 2026, after checking every day in my LeetCode calendar. Those commits hold only the question and the day, not my code.
- LeetCode also shows how many times I submitted each day. Every submission after the first has its own commit. Those up to 27 December 2026 were added later, like the daily log. A repeat submission is usually another try at the same question.
- I started this repository on 27 December 2026. Solutions from earlier days were added later, and their commit messages give both dates.
- The time on those earlier commits is always 12:00, because only the day is recorded.
- A day here is LeetCode's day, which starts at 5:30 in the morning in India.

## How it works

| File | What it does |
|---|---|
| `log-today.cmd` | Logs today's daily question after I solve it, and pushes. On a second run it logs another submission |
| `1-today.cmd` | Makes a file for today's solution |
| `2-save.cmd` | Checks every finished file, commits each one and pushes |
| `3-past-days.cmd` | Opens the daily question of each earlier day, and files the solution I copy |

The script is [`scripts/practice.mjs`](scripts/practice.mjs). It needs only Node.js and Git. The dates of the daily questions come from [joric/leetcode](https://github.com/joric/leetcode).

Question text belongs to LeetCode, so each file has a link and a short note in my own words instead.
