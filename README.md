# Pocket Pace

# Expenses app — Lovable spec



Build a mobile-first expense tracker. Short labels. SGD + MYR.



## Screens

1. Home

2. Calendar

3. Insights

4. Goals

5. Add/Edit expense

6. Bills

7. Settings



## Home

- Month switcher ‹ ›

- Big number: budget left

- $/day to month end

- $/day to payday (27th)

- Spent / Unpaid bills / Later / Pace

- Budget progress bar

- Categories donut + tiles (%)

- Recent expenses (tap = edit)

- + Add expense button

- Pay card: gross landing 27th, spent+bills, difference

- Quick add: most repeated expenses, 1 tap = add today

- Upcoming bills (30 days)

- Wallets: SGD total, MYR total (RM + SGD)

- Bills list: tap = paid/unpaid, edit, add

- Search (note/category/date)



## Calendar

- Month grid, daily totals, heat colours

- Tap day = that day's expenses, tap = edit

- Month total



## Insights

- Category bars, tap = set monthly limit + Must/Need/Want

- Limit: amber 80%, red over

- Must / Need / Want split %

- Last 6 months bars

- Vs last month, avg/day



## Goals

- Ready to Assign: expected gross − budget = unassigned

- Savings goals: name, target, saved, % bar, left, add/edit/delete



## Add expense

- Calculator keypad (+ − × ÷)

- SGD ⇄ MYR toggle, live conversion, rate + date set

- Date picker, note, category grid with icons

- Keyword suggestion: Grab→Transport, kopi→Breakfast, rent→Bills, etc.

- Receipt photo attach

- Repeat monthly toggle → becomes a bill

- Delete (edit mode)



## Bills

- Name, amount, due day, monthly/yearly

- Paid tick per month

- Edit amount = past months keep old amount, new from this month

- Reminder day before due

- recurring bills



## Money logic

- Spent = expenses ≤ today + paid bills

- Committed = spent + unpaid bills + future-dated

- Left = budget − committed

- Pace = budget × day ÷ days in month

- Budget stored per month

- Category rename renames past expenses

- MYR: store RM paid + SGD converted at entry rate



## Data

- Expense: date, amount SGD, category, note, MYR amount?, photo?

- Bill: name, amount, due day, month (0=monthly), start month, end month?, paid months[]

- Budget per month, category limits, category types, goals, FX rate + date

- Categories: Bills, Breakfast, Lunch, Dinner, Snacks, Food, Eating out,

  Grocery, Transport, Taxi, Car, Phone, Communications, Clothes, Shopping,

  Electronics, Entertainment, Gifts, Gym, Haircut, Health, Travel, House,

  Toiletry, 请吃, Others



## Import / export

  Format: date,account,category,amount,currency,converted amount,currency,description (dd/MM/yyyy, negative = expense)

- Backup/restore 1 file (all data)

- Export month to Excel/CSV

- Share month summary text



## Reminders

- Bill due tomorrow

- Optional 9pm: nothing logged today

- Budget 80% / 100% alert



## Widget

- Safe $/day to payday, + Add button



## Style

- Clean cards, rounded, dark tab bar: Home / Calendar / Insights / Goals

- Short labels only, no long sentences

- Green add-expense screen, big amount, category tiles

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/805d3909-4e8b-414f-9006-2806069431b8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
