# 3964. Minimum Lights to Illuminate a Road

- Link: https://leetcode.com/problems/minimum-lights-to-illuminate-a-road/
- Level: Medium
- Solved on: 28 December 2026 (daily question)

## Solution

```cpp
class Solution {
public:
    int minLights(vector<int>& lights) {
        int n = lights.size();
        vector<int> diff(n + 1, 0);

        // Mark coverage of existing bulbs
        for (int i = 0; i < n; i++) {
            if (lights[i] > 0) {
                int l = max(0, i - lights[i]);
                int r = min(n - 1, i + lights[i]);

                diff[l]++;
                diff[r + 1]--;
            }
        }

        int active = 0;
        int ans = 0;
        int coveredUntil = -1;

        for (int i = 0; i < n; i++) {
            active += diff[i];

            if (active > 0 || i <= coveredUntil)
                continue;

            // Place an additional bulb at i + 1 if possible,
            // to cover the current position and as many future
            // positions as possible.
            int pos = min(n - 1, i + 1);

            ans++;
            coveredUntil = min(n - 1, pos + 1);
        }

        return ans;
    }
};
```
