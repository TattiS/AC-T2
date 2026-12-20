# Mediateka API: product requirements

## Product

Mediateka is a REST API for a personal list of books, movies, series and games. It is for people who want to record what they plan to read, watch or play, what they have started, and what they have finished and how they rate it.

This is a learning project with fictional data. It has no frontend.

## Main functions

- Register, log in, log out and get the current user.
- Add, view, change and delete media items.
- List items page by page, newest first or sorted by rating, with optional type and status filters.
- Read the API documentation at `/docs` and send requests from it.

## Business rules

### Accounts and sessions

- An email belongs to one account. Letter case does not matter.
- A password has at least 8 characters.
- Registration also logs the user in.
- A session ends 7 days after login. Activity does not extend it.
- A user can have several sessions. Logout ends only the current one.
- There are no roles. Every user has the same rights.

### Media items

- All media functions require a login.
- A list is private. An item of another user looks like an item that does not exist.
- An item has a title of 1 to 100 characters, without spaces at the start or end.
- The type is book, movie, series or game. It can be changed later.
- The status is planned, in progress or completed. The default is planned. Any status can change to any other.
- Duplicates are allowed.
- Deletion is permanent.
- A list page has 20 items by default and 100 at most.

### Rating and completion date

- Only a completed item can have a rating. The rating is optional: a whole number from 1 to 5.
- The rating can be changed, but not removed on its own.
- The server sets the completion date when an item becomes completed. The user cannot enter or change it.
- The date stays the same while the item stays completed.
- When an item is no longer completed, its rating and completion date are erased. If it is completed again, it gets a new date.

### Filtering by type

- The list can be filtered by one type. Without the filter, it has items of every type.
- The filter works together with the status filter and with sorting by rating. An item must match both filters.
- The number of items and pages counts only the items that match the filters.
- If no items match, the list is empty.
- An invalid, empty or repeated type is an error. Letter case matters.

### Sorting by rating

- The list can be sorted from the highest rating to the lowest, or from the lowest to the highest. Without sorting, the newest items come first.
- In both directions, items without a rating come last, and items with the same rating are ordered by the date they were added, newest first.
- Sorting works without a status filter and with completed. Together with planned or in progress it is an error, because these items never have a rating.
- An invalid, empty or repeated sort value is an error.

### API documentation

- The page `/docs` is open without a login in every environment, including production. It works without internet access.
- It describes every `/auth` and `/media` endpoint in English. It can send real requests, with the same login and privacy rules.
- The login of the demo user is filled in. Anyone can therefore change the demo data; this is accepted, because the data is fictional.
- The OpenAPI file has no address of its own, and `/` does not lead to `/docs`.
- When an endpoint changes, its description changes with it.

## Decisions

On 2026-12-19 the owner answered "not important" to every product question: next feature, API clients, erasing of rating and date, manual completion date, rating removal, duplicates, more statuses, time zone, other rules and existing data. The current behavior of the code is therefore the rule.

On 2026-12-20 the owner chose the rules in "API documentation". The details are in `specs/api-docs.md`.

On 2026-12-20 the owner chose the rules in "Sorting by rating". The details are in `specs/sort-by-rating.md`.

On 2026-12-20 the owner chose the rules in "Filtering by type". The details are in `specs/filter-by-type.md`.

## Assumptions

The code does not define these points, and the owner did not choose a value:

- Reports for a day, month or year would use UTC.
- Existing data must be kept when the database changes.

## Open questions

None. Every question has an answer in Decisions.
