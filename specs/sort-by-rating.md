# Sort the list by rating

Sources: `PRD.md` and the owner's answers of 2026-12-20. This file says what the feature does.

## Goal

A person can list their media items by rating and see their best or worst rated items first.

## Behavior: done when…

### Order

- The query parameter `sortByRating` sets the direction: `highest-lowest` puts the highest rating first, `lowest-highest` puts the lowest first.
- Items without a rating come last in both directions.
- Items with the same rating are ordered by the date they were added, newest first, in both directions. Items without a rating follow the same order among themselves.
- Without `sortByRating`, the list keeps its current order: newest first.

### With the status filter

- Sorting by rating works without a status filter and with `completed`.
- Sorting by rating together with `planned` or `in_progress` returns 400. The error names `sortByRating` and has the text "Can't sort by rating: only completed items have a rating".

### With pages and privacy

- The order applies to the whole list, which is then split into pages. The page size rules in `PRD.md` stay the same.
- The list requires a login and contains only the person's own items.

### Project docs

- `PRD.md` has the agreed rules of this feature, including the rejected status filters.
- `docs/openapi.yaml` describes the sorting, its order rules and its 400 errors.

## Edge cases

- **Invalid or empty `sortByRating` value, or `sortByRating` more than once in a request:** 400, and the error names `sortByRating`.
- **`planned` or `in_progress` with sorting, and no matching items:** still 400. The result does not depend on the data.
- **No rated items in the list:** 200, newest first.

## Out of scope

- Sorting by other fields, such as title, completion date or type.
- Sorting by several fields that the person chooses.
- Filtering by rating.
- Filtering by type. It is a separate task in `ROADMAP.md`.
- Remembering the chosen sorting for a person.
- Changes to the default order, the rating rules or the fields in the response.

## Open questions

None.
