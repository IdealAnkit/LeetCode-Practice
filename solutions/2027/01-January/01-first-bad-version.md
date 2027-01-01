# 278. First Bad Version

- Link: https://leetcode.com/problems/first-bad-version/
- Level: Easy
- Solved on: 1 January 2027 (daily question)

## Solution

```cpp
// The API isBadVersion is defined for you.
// bool isBadVersion(int version);

class Solution {
public:
    int firstBadVersion(int n) {
        int low = 1, high = n;

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (isBadVersion(mid)) {
                high = mid;
            } 
            else {
                low = mid + 1;
            }
        }

        return low;
    }
};
```
