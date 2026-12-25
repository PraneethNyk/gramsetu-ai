# Booking state machine — proposed

```mermaid
stateDiagram-v2
 [*] --> Requested
 Requested --> Matching
 Matching --> Quoted
 Quoted --> ProviderAccepted
 ProviderAccepted --> Confirmed
 Confirmed --> InProgress
 InProgress --> CompletionPending
 CompletionPending --> Completed
 Confirmed --> Recovering
 ProviderAccepted --> Recovering
 Recovering --> Matching
 Recovering --> Escalated
 Matching --> Escalated
 Escalated --> Matching
 Escalated --> Cancelled
 CompletionPending --> Disputed
 InProgress --> Disputed
 Disputed --> Completed
 Disputed --> Cancelled
 Requested --> Cancelled
 Confirmed --> Cancelled
```

Confirmation requires authenticated customer approval, provider acceptance, a valid quote and atomic resource reservation. Completion requires customer verification or documented human resolution. Cancellation and recovery must release reservations transactionally. Disputes require authorised human resolution. Every transition must record actor, evidence, timestamp and idempotency key. The AI proposes actions; the backend enforces them.

## Planned tests

Invalid transitions, duplicate requests, expired quotations, conflicting reservations, unauthorised confirmation, cancellation recovery, price changes, API outages and disputed completion.

Design only; implementation and tests are pending.