# LeetCode Practice

I solve LeetCode problems every day, starting with the daily question. This repository keeps a log of those questions, and my own solutions.

My profile: [leetcode.com/u/IdealAnkit](https://leetcode.com/u/IdealAnkit/)

## Daily question log

<!-- log:start -->
**371 daily questions in a row**, from 28 December 2025 to 2 January 2027: 101 easy, 185 medium, 85 hard.

On 53 of those days I submitted more than once: 7 more problems and 62 repeat submissions, listed on the month pages.

- [January 2027](log/2027/01-January.md) (2)
- [December 2026](log/2026/12-December.md) (31)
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
<details open>
<summary><b>January 2027</b> (2)</summary>

| Solved on | Solution | Level |
|---|---|---|
| 2 Jan | [1796. Second Largest Digit in a String](solutions/2027/01-January/02-second-largest-digit-in-a-string.md) | Easy |
| 1 Jan | [278. First Bad Version](solutions/2027/01-January/01-first-bad-version.md) | Easy |

</details>

<details>
<summary><b>December 2026</b> (4)</summary>

| Solved on | Solution | Level |
|---|---|---|
| 31 Dec | [1791. Find Center of Star Graph](solutions/2026/12-December/31-find-center-of-star-graph.md) | Easy |
| 30 Dec | [2053. Kth Distinct String in an Array](solutions/2026/12-December/30-kth-distinct-string-in-an-array.md) | Easy |
| 29 Dec | [3530. Maximum Profit from Valid Topological Order in DAG](solutions/2026/12-December/29-maximum-profit-from-valid-topological-order-in-dag.md) | Hard |
| 28 Dec | [3964. Minimum Lights to Illuminate a Road](solutions/2026/12-December/28-minimum-lights-to-illuminate-a-road.md) | Medium |

</details>
<!-- list:end -->

## About the dates

- Each commit is dated on the day I solved the problem on LeetCode.
- The daily question log up to 27 December 2026 was added on 27 December 2026, after checking every day in my LeetCode calendar. Those commits hold only the question and the day, not my code.
- LeetCode also shows how many times I submitted each day. Every submission after the first has its own commit. Those up to 27 December 2026 were added later, like the daily log. A repeat submission is usually another try at the same question.
- I started this repository on 27 December 2026. Solutions from earlier days were added later, and their commit messages give both dates.
- The time on those earlier commits is always 12:00, because only the day is recorded.
- A day here is LeetCode's day, which starts at 5:30 in the morning in India.

## How it works

The number in a file name means how many days ago I solved the problem.

| File | Day |
|---|---|
| `0-today.cmd` | Today |
| `1-yesterday.cmd` | Yesterday |
| `2-days-ago.cmd` to `6-days-ago.cmd` | 2 to 6 days ago |

Each one asks for the LeetCode link, then for my solution. It writes a Markdown file with the name, the link and the code, commits it and pushes it.

The script is [`scripts/practice.mjs`](scripts/practice.mjs). It needs only Node.js and Git. The numbers and levels of the daily questions come from [joric/leetcode](https://github.com/joric/leetcode).

Question text belongs to LeetCode, so each file has a link instead.
