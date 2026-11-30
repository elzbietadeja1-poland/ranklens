# Data model and provenance

The evaluation sample covers 32 institutions across QS World University Rankings 2024–2027. It contains 128 ranking observations and 32 institutional profile records.

## Files

- `src/data/sources/qs-rankings.csv`: published positions, edition, interval bounds, ties, source URL and retrieval date.
- `src/data/sources/qs-profile-facts.csv`: students, staff, ownership, reporting-period metadata, source URL and retrieval date.
- `src/data/rankings.cjs`: the checked-in runtime representation consumed by the application.

The data was carried forward from the original RankLens prototype. Source records show retrieval on 30 November 2026. A source URL can now display a newer edition; the application preserves the captured label and edition.

## Rules

An observation is an interval. `=258` is a tied exact position at `[258, 258]`; `801–850` is a published band. Exact movements require exact observations. Overlapping bands do not establish which institution is ahead. Band midpoints are used for plotting and ordering only.

Missing values are not estimated or replaced with zero. Historic pace uses the least-squares slope of exact positions; volatility uses population standard deviation of exact positions. Peer suggestions report similarity and available evidence separately.

The runtime dataset and CSVs must stay consistent. Changes to institutions, editions or values require reviewing the runtime representation and regression tests together. The original data-generation pipeline is not included in this migration; no automatic ingestion is claimed.

QS indicator scores are not in the sample. Overall ranking movement does not identify its causes. The region grouping used for peer selection is a RankLens grouping rather than a published QS field.
