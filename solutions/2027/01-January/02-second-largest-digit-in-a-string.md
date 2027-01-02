# 1796. Second Largest Digit in a String

- Link: https://leetcode.com/problems/second-largest-digit-in-a-string/
- Level: Easy
- Solved on: 2 January 2027 (daily question)

## Solution

```cpp
class Solution {
public:
    int secondHighest(string s) {
        set<int> digits;

        for (char ch : s) {
            if (isdigit(ch)) {
                digits.insert(ch - '0');
            }
        }

        if (digits.size() < 2) return -1;

        auto it = digits.rbegin();
        ++it;

        return *it;
    }
};
```
