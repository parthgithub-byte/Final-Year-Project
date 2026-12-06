# Typology: Mule Accounts

Policy code: TYP-02 | Version: 1 | Owner: Fraud Operations

## Definition

A mule account is an account that receives and passes on proceeds of fraud on behalf of someone else. The holder may be a knowing participant, a recruited student or jobseeker lured by a "work from home" or "commission" offer, or a person whose identity was misused to open the account. Mule accounts are the layering stage of most cyber-fraud: money from many victims is collected in a few accounts and quickly moved out.

## Core pattern

The signature of a mule account is many small credits followed by fast outflow. A typical profile at Sahyadri Cooperative Bank is:

- 10 or more incoming UPI credits from 8 or more unrelated senders within 24 hours, each between INR 500 and INR 9,999.
- 70 percent or more of the credited total leaving the account within 60 minutes of receipt, often by a single large transfer, an ATM cash withdrawal, or a transfer to a crypto exchange or a wallet.
- A balance that returns close to zero at the end of each day.
- Little or no ordinary spending such as groceries, fuel, utilities or EMI payments.

## Additional indicators

- A newly opened account, less than 90 days old, or a long-dormant account that suddenly becomes active.
- A student or low-income savings account with turnover far above the declared income band.
- Several accounts sharing one device ID, one mobile number for alerts, or one IP address.
- Credits with narrations such as "refund", "task", "part payment" or random words.
- Sender complaints: one or more incoming credits later disputed as fraud through the national cybercrime portal or by a remitter bank.
- Round-amount credits at regular intervals, which suggests scripted collection.

## Mule ring indicators

When three or more accounts show the same inflow-outflow pattern and share a beneficiary, device or location, treat them as a ring. In ring cases, the unit of investigation is the network, not the single account. Common examples include groups of student accounts opened in the same college area and funnelling to one individual.

## Distinguishing from legitimate activity

Small-trader accounts, event collections, chit funds and tuition fees can also show many small credits. The difference is that legitimate collectors keep funds for longer, send money out to the same known destinations, and have a history that supports the pattern. Before holding, check the account's declared occupation and the previous 6 months of activity.

## Recommended action

An analyst who sees the core pattern with a risk score of 70 or above places a hold on outgoing debits under SOP-04 and escalates to an investigator, who decides on a freeze. Customer-facing communication must avoid accusing the holder; follow POL-04. Where a ring is suspected, the investigator prepares a network summary and informs the Principal Officer for regulatory reporting under GUI-04.

## Related documents

SOP-03 Mule Account Investigation, SOP-07 Velocity Checks, GUI-04 Reporting to Regulators, case report CR-2025-021.
