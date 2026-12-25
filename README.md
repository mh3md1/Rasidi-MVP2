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
