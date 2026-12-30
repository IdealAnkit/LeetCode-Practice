# 2053. Kth Distinct String in an Array

- Link: https://leetcode.com/problems/kth-distinct-string-in-an-array/
- Level: Easy
- Solved on: 30 December 2026 (daily question)

## Solution

```cpp
class Solution {
public:
    string kthDistinct(vector<string>& arr, int k) {
        unordered_map<string, int> freq;

        // Count frequency of each string
        for (const string& s : arr) {
            freq[s]++;
        }

        // Find the kth distinct string
        for (const string& s : arr) {
            if (freq[s] == 1) {
                k--;

                if (k == 0) {
                    return s;
                }
            }
        }

        return "";
    }
};
```
