# Rasidi | رصيدي

A mobile electricity subscription calculator for Arabic-speaking households.
The balance is an estimate for a single rate period. It excludes fixed fees and
does not read a provider account. Run as static files over HTTP from app/.
Use Node 20+ and run `node --test` in the project directory for the checks.

## Acceptance criteria

1. Enter two cumulative meter readings (kWh). Reject a decrease, malformed input
   and nonpositive rates. Accept Arabic or Western digits and two decimal places.
2. Review the rate, readings, signed opening balance and payments since the
   earlier reading. Go back and correct any entry without losing the others.
3. Show usage, the rounded charge and a separate credit, settlement or debt.
   Sample: 1200 to 1212 at 2.50 costs 30.00. Opening credit 40 plus a new
   payment of 10 leaves 20.00. At 3.00 the same usage would cost 36.00.
4. A sample must never replace a household's values. Remember only the latest
   confirmed reading, balance and rate if requested on a personal device.
   Start the next period with a zero payment. Provide a way to clear saved data.

No login, analytics, model API, provider connection, transactions or remote database.

## How to run

From the project root with Python 3 installed, run
`python -m http.server 8000 --bind 127.0.0.1 --directory app`.
Open http://127.0.0.1:8000/ in a modern browser. There are no dependencies to install.
Use the second home button for a disposable example. To retain a baseline, use
the first home button and opt in on the review screen before confirming.

## Checks on 25 December 2026

All 25 programmatic checks passed with Node 24. The 20 balance checks cover
nine calculations, nine invalid entries and two consecutive-period cases.
Five storage tests cover minimisation, deletion, stale tabs, bad data and
blocked writes. All numbers are illustrative.

In a browser the sample price was changed to 3.00, then corrected to 2.50.
The charge went from 36.00 to 30.00 and the final credit was 20.00.
A separate manual check rejected a meter drop from 100 to 99. Replacing 99
with 114 at 2.50, with a starting credit of 20 and a payment of 10, gave a
debt of 5. After opt-in and reload the next reading started at 114, with a
debt of 5 and payment of 0. Removal restored the blank starting state.

## Privacy and limitations

Inputs are processed in the browser. localStorage is not encrypted or
isolated by household. Avoid saving on shared devices. The home screen can
remove this app's saved values. No user-entered values go into page URLs.
Calculations use one tariff and round the charge once to the nearest 0.01
shekel, with ties rounded up. If the meter resets or the tariff changes,
check the provider's statement. This estimate is not an invoice.
