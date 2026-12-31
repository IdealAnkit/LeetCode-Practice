# 1791. Find Center of Star Graph

- Link: https://leetcode.com/problems/find-center-of-star-graph/
- Level: Easy
- Solved on: 31 December 2026 (daily question)

## Solution

```cpp
class Solution {
public:
    int findCenter(vector<vector<int>>& edges) {
        if (edges[0][0] == edges[1][0] ||
            edges[0][0] == edges[1][1]) {
            return edges[0][0];
        }

        return edges[0][1];
    }
};
```
