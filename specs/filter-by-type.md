# Filter the list by type

Sources: `PRD.md` and the owner's answers of 2026-12-20. This file says what the feature does.

## Goal

A person can list only their books, movies, series or games.

## Behavior: done when…

### Filter

- The query parameter `type` returns only the items of one type: `book`, `movie`, `series` or `game`.
- Without `type`, the list has items of every type, as now.
- The number of items and the number of pages in the response count only the items that match the filters.

### With the status filter and sorting

- `type` works together with `status`: the list has only the items that match both, for example completed books.
- `type` works together with `sortByRating`, with and without `status`. The order rules in `PRD.md` stay the same.
- `sortByRating` together with the status `planned` or `in_progress` still returns 400, with any `type`.

### With pages and privacy

- The filter applies to the whole list, which is then split into pages. The default order and the page size rules in `PRD.md` stay the same.
- The list requires a login and contains only the person's own items.

### Project docs

- `PRD.md` has the agreed rules of this feature.
- `docs/openapi.yaml` describes the filter and its 400 error.

## Edge cases

- **Invalid `type`:** 400, and the error names `type`. This covers an unknown value, an empty value, a different letter case (`Book`) and `type` more than once in a request.
- **No items match:** 200 with an empty list.

## Out of scope

- Several types in one request.
- Excluding a type, such as everything except games.
- New types, or changes to the existing four.
- The number of items of each type.
- Sorting by type.
- Filters by other fields: title, rating or completion date.
- Remembering the chosen filter for a person.
- Changes to the status filter, the sorting rules, the default order or the fields in the response.

## Open questions

None.
