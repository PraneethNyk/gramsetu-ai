# GramSetu AI

**One voice. Every village. Every opportunity.**

A multilingual, voice-first rural service and livelihood network powered by Sarvam AI.

**Sarvam Year-End Hackathon 2026 | Day 1: The Blueprint | Proposed track: Open Initiative**

## The problem

Rural India has skilled people, productive assets and existing services, but finding reliable help can require multiple calls, personal contacts and travel. Farmers need labour and machinery, workers need consistent employment, families need local professionals, and residents need accessible guidance on education and public services.

## Our solution

GramSetu aims to turn a spoken request in a person's preferred language into a coordinated, verifiable service outcome. Rather than merely listing providers, the platform will discover suitable providers, collect quotations, obtain consent, track fulfilment and attempt recovery when a provider cancels.

## Who it serves

- Farmers: agricultural labour, tractors, harvesters and expert referrals.
- Workers and local professionals: jobs, tailoring, repairs and skill-based opportunities.
- Students and job aspirants: mentorship, scholarships and career guidance.
- Rural households: local services, transport and authorised government and banking assistance.

## Rural-first user experience

- English, Telugu and Hindi initially, with extensible Indian-language localisation.
- Large voice control, familiar icons, simple navigation and spoken confirmations.
- Low-bandwidth design, offline request drafts and planned assisted phone access.
- Cash and UPI support, transparent prices and landmark-based addresses.
- Human assistance when automation cannot reliably resolve a request.

## Planned Sarvam integrations

| Capability | Purpose |
|---|---|
| Speech-to-text (Saaras) | Understand regional-language requests |
| Sarvam LLM | Extract requirements, reason and invoke tools |
| Text-to-speech (Bulbul) | Explain options and read back agreements |
| Voice Agents (future) | Coordinate with consenting users and providers by phone |

Exact model versions and API contracts will be verified during integration. No live API tests are claimed yet.

## Architecture

```mermaid
flowchart TD
 A[Resident or provider] --> B[Multilingual voice or text interface]
 B --> C[Sarvam speech recognition]
 C --> D[Sarvam reasoning and workflow orchestration]
 D --> E[Validated backend tools]
 E --> F[Provider discovery and trust checks]
 E --> G[Transactional booking engine]
 E --> H[Recovery and human escalation]
 F --> I[(Database and audit events)]
 G --> I
 H --> I
 E --> J[Sarvam speech synthesis]
 J --> A
```

## Trust and reliability

- Progressive identity, skill and equipment verification.
- Evidence-based service history, with fair opportunities for new workers.
- Explicit provider and customer approval of price, scope and schedule.
- Transactional resource reservations to prevent overlapping bookings.
- Auditable state transitions, idempotent operations and dispute resolution.
- No fabricated availability, guaranteed government benefits or unauthorised payments.
- Consent-based data collection; no caste or religion in provider ranking.

## Hackathon MVP

The primary demonstration will focus on agricultural machinery booking: a farmer requests a tractor by voice, receives a verified quotation, approves the booking and is offered a replacement if the provider cancels. Tailoring and welfare guidance are proposed extensions.

## Technology stack (proposed)

Python, FastAPI, SQLAlchemy, SQLite for local development, PostgreSQL/PostGIS for production, LangGraph where useful, and Sarvam AI APIs.

## Development roadmap

| Day | Milestone |
|---|---|
| Dec 25 | Blueprint, schema and booking lifecycle design |
| Dec 26 | API smoke tests, database and booking engine |
| Dec 27 | Multilingual voice interface and trust workflows |
| Dec 28 | Recovery, additional use cases and failure testing |
| Dec 29 | Demo, documentation and submission |

## Day 1 status

This repository contains design documentation and configuration templates. The application is not yet deployed. No real providers, bookings, payments or field-test results are claimed.

## Privacy and responsible AI

Never commit API keys, personal documents, private recordings or real customer data. Use synthetic data for development. Government and banking workflows must refer users to official or authorised channels. External actions require appropriate consent and backend authorisation.

## Vision

GramSetu aims to become trusted coordination infrastructure for rural India, while creating meaningful opportunities for Indian-language AI adoption through Sarvam.