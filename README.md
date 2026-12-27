# LeetCode Practice

I solve LeetCode problems every day, starting with the daily question. This repository keeps my own solutions.

My profile: [leetcode.com/u/IdealAnkit](https://leetcode.com/u/IdealAnkit/)

## Solutions

<!-- list:start -->
The first solution is on its way.
<!-- list:end -->

## About the dates

- Each commit is dated on the day I solved the problem on LeetCode.
- I started this repository on 27 December 2026. Solutions from earlier days were added later, and their commit messages give both dates.
- The time on those earlier commits is always 12:00, because only the day is recorded.

## How it works

| File | What it does |
|---|---|
| `1-today.cmd` | Makes a file for today's problem |
| `2-save.cmd` | Checks every finished file, commits each one and pushes |
| `3-past-days.cmd` | Opens the daily question of each earlier day, and files the solution I copy |

The script is [`scripts/practice.mjs`](scripts/practice.mjs). It needs only Node.js and Git. The dates of the daily questions come from [joric/leetcode](https://github.com/joric/leetcode), kept on my laptop as `lists/daily-questions.tsv`.

Question text belongs to LeetCode, so each file has a link and a short note in my own words instead.
