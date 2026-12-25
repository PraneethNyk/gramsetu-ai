# Architecture — Day 1 proposal

Client: multilingual mobile-first UI, voice/text input, assisted access.
AI: Sarvam STT → structured intent extraction and tool calling → Sarvam TTS. The model cannot directly mutate booking state.
Backend: FastAPI modular monolith, validated tool contracts, authentication, role-based authorisation, matching, reservations, audit events and escalation.
Storage: SQLite locally; PostgreSQL/PostGIS in production. Store timestamps in UTC and display in the user's timezone. Use integer paise for monetary amounts.

## Proposed schema

| Entity | Key fields |
|---|---|
| villages | id, name, mandal, district, state |
| users | id, phone, preferred_language, village_id |
| providers | id, user_id, verification_status |
| service_types | id, code, requirements_schema_version |
| provider_services | provider_id, service_type_id |
| resources | id, provider_id, type, capacity |
| service_requests | id, customer_id, service_type_id, requirements_json |
| quotes | id, request_id, provider_id, amount_paise, expires_at, terms_json |
| bookings | id, request_id, quote_id, status, version |
| reservations | id, booking_id, resource_id, start_at, end_at, status |
| booking_events | id, booking_id, actor_id, event_type, timestamp, idempotency_key |
| trust_evidence | id, provider_id, type, verification_status |
| reviews | id, booking_id, reviewer_id, rating |
| disputes | id, booking_id, status, reason |
| payments | id, booking_id, amount_paise, method, status |
| consents | id, user_id, purpose, granted_at, revoked_at |

## Invariants

Validate category-specific requirements; reserve resources atomically; enforce role permissions and quote expiry; retain accepted terms; use append-only audit events; keep payment status independent. Recovery must release failed reservations and obtain fresh approval for replacement terms. Government assistance requires a separate case workflow.

This is a conceptual schema, not a database migration or implemented backend.