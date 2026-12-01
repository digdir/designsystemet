---
"@digdir/designsystemet-react": major
---

**Types**: Removed the `MergeRight` type. Define it in your own project with `type MergeRight<T1, T2> = Omit<T1, keyof T2> & T2` if you need it.
