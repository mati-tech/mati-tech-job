# CV evidence inventory

> Working evidence map for the role-specific CV workflow. This is an inventory of public repository artefacts, not a finished CV and not proof of employment, authorship, production use, or personal course completion. Confirm personal contribution and context with the user before turning any item into a first-person CV claim.

## Career-path catalogue

Source: [Mati-Tech Academy career paths](https://github.com/mati-tech/mati-tech-academy/blob/main/curriculum/paths.json).

The current JSON contains **77 paths**: 76 role paths plus the general "Start in tech" orientation path. The catalogue is a role/skill taxonomy, not an individual credential record. Course steps marked "Coming soon" are planned curriculum, not completed training. A user's completion must be verified from their own Academy progress before it appears on a CV.

## Initial repository evidence

| Repository | Artefact inspected | Evidence supported by code/docs | CV use status |
|---|---|---|---|
| [voice-command-parser](https://github.com/Programming-with-Mati/voice-command-parser) | VoiceParserTopology.java, VoiceParserTopologyTest.java, README | Java Kafka Streams topology; filters undersized audio payloads; delegates speech-to-text and translation through injected clients; branches on confidence threshold; routes recognized/unrecognized commands; unit tests use TopologyTestDriver, JUnit 5 and Mockito. External STT/translation clients in the app are mocks, not proof of a production integration. | Strong project evidence for Java, Kafka Streams, event processing, topology testing and service abstraction, pending confirmation of the user's contribution. |
| [bank-transactions](https://github.com/Programming-with-Mati/bank-transactions) | BankBalanceTopology.java, BankBalanceTopologyTest.java, README | Java Kafka Streams stateful aggregation by account/balance key; materialized state store; emits balance updates and routes rejected transactions; tests exercise aggregation and rejection behavior with TopologyTestDriver. | Strong project evidence for Java, Kafka Streams, stateful processing, aggregation and automated tests, pending contribution/context confirmation. |
| [ksql-connect-tutorial](https://github.com/Programming-with-Mati/ksql-connect-tutorial) | README | Tutorial documents a Docker Compose stack with Kafka, ksqlDB/Kafka Connect, Schema Registry, MySQL and Redis; describes JDBC source and Redis sink connector configuration and Avro/binary data flow. | Documentation-level evidence only until repository configuration and working execution are inspected. |
| [bank-transactions-queries](https://github.com/Programming-with-Mati/bank-transactions-queries) | README | README duplicates the bank-transactions tutorial material. | Do not count as a separate project achievement unless distinct implementation is verified. |
| [kafka-streams-word-count](https://github.com/Programming-with-Mati/kafka-streams-word-count) | WordCountApp.java, README | Java Kafka Streams word-count pipeline: tokenizes input sentences, groups by token, maintains counts in a materialized state store and writes count updates to an output topic. | Project evidence for Java/Kafka Streams and basic stateful stream processing; contribution/context still needs confirmation. |
| [ksql-query-tutorial](https://github.com/Programming-with-Mati/ksql-query-tutorial) | README | ksqlDB tutorial describes Kafka source tables/streams, filtering, projections, aggregations, joins and sink tables that write results to Kafka; MySQL JDBC source connector setup is documented. | Tutorial/documentation evidence only until the actual scripts and runtime are inspected. |
| [restaurants-spring-data](https://github.com/Programming-with-Mati/restaurants-spring-data) | Spring Boot application entry point and context-load test | Spring Boot application scaffold with a JUnit 5 / SpringBootTest context-load test. The files inspected do not yet establish REST endpoints, persistence behavior or a complete Spring Data implementation. | Minimal Spring Boot project evidence; do not claim advanced Spring Data/JPA skills until controllers, entities, repositories and tests are inspected. |

## Initial role-family alignment

The strongest evidence cluster currently points toward:
- Java Backend Engineer / Software Engineer
- Kafka Streams / Event-Driven Backend Engineer
- Streaming Data Engineer
- Data Integration Engineer

This is a preliminary evidence alignment, not a recommendation to claim seniority or production experience. The same project may support several CV variants, but each version should select and emphasize only relevant, substantiated evidence.

## Evidence rules for generated CVs

1. A repository existing under an organization does not, by itself, prove the user's authorship or contribution. Confirm what the user personally designed, implemented, tested, maintained, or taught.
2. Keep tutorial, exercise, prototype, personal project, and production experience clearly distinguished.
3. Do not claim real external speech-to-text or translation integrations where the checked app uses mock clients.
4. Do not duplicate the same project as multiple achievements.
5. Every CV bullet should be traceable to a repository artefact or user-confirmed fact. Record the evidence URL and confidence internally; do not expose private account data.
6. Never infer dates, team size, users, traffic, business impact, performance gains, or measurable outcomes.
7. Academy curriculum content is not a user's course completion or qualification. Include only personally confirmed completed courses/certificates.

## Open evidence to collect

- Inspect the remaining repositories and their actual source/tests, prioritizing Spring applications, Gemini Trips, data engineering and deployment projects.
- Confirm the user's contribution and project context for each candidate repository.
- Collect user-confirmed employment, education, dates, certifications, languages, location/work authorization and target-market details before producing final CVs.
- Build role-to-evidence coverage across the 76 Academy role paths. Mark unsupported paths as "not enough evidence" rather than generating weak or misleading CVs.
