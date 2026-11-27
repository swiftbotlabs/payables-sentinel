# Statement check: 06-bank-export.csv

10 rows read: 4 clean, 6 with problems (not counted).

| Line | Transaction | Problem |
| --- | --- | --- |
| 3 | T-1002 | unbalanced quote; 3 columns, expected 5 |
| 4 | T-1003;2026-11-05;Phone plan;-18.00;bills | uses ';' instead of ',' |
| 5 | T-1004 | impossible or unreadable date "2026-13-07" |
| 6 | T-1005 | 6 columns, expected 5 |
| 7 | T-1005 | duplicate transaction id (also on line 6) |
| 10 | T-1008 | impossible or unreadable date "2026-11-31" |

Sum of the clean rows: 2289.30.
The file states a total of 1000.00, which does NOT match: not used. Please check the rows above.
