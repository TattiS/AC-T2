# API documentation

Sources: `PRD.md` and the owner's answers of 2026-12-20. This file says what the feature does.

## Goal

A person opens one page, learns how every endpoint behaves, logs in there as the demo user and runs real requests. The OpenAPI description behind the page stays in step with the code.

## Behavior: done when…

### Page

- `/docs` shows a Swagger UI page with every `/auth` and `/media` endpoint.
- The page opens without a login in every environment, including production.
- `/docs` is the only new address. Under it, the server serves only the page and the files that the page loads; everything else there returns 404. `/` still returns 404.
- The page works without internet access.

### Requests from the page

- "Try it out" works for every endpoint and sends real requests that change real data.
- `POST /auth/login` is prefilled with the demo user's email and password, so "Try it out" and then "Execute" logs the person in.
- After that login, requests to `/media` from the page run as the demo user.
- The login and privacy rules in `PRD.md` apply to these requests unchanged.
- The page introduction tells the person to log in first and then call `/media`. It also says that the demo user exists only after `npm run db:reset`.

### Content

- The description is in English.
- Each endpoint describes its successful response and every error below that a client can cause there, with examples:

  | Status | Meaning                                                                      |
  | ------ | ---------------------------------------------------------------------------- |
  | 400    | Validation error or malformed JSON; the body has `message` and `errors`      |
  | 401    | No valid session, or wrong login details                                     |
  | 404    | The item does not exist or belongs to another user; both cases look the same |
  | 409    | The email is already taken                                                   |

- 413 (request body too large) and 500 are described once, in the general description.
- The business rules in `PRD.md` appear next to the fields they affect. For example, `rating` says that only a completed item can have one, and `status` says that leaving `completed` erases the rating and completion date.

### Staying in step with the code

- `npm test` fails when the endpoints in the code and in the description differ, in either direction: an endpoint is missing from the description, or the description has an endpoint that the code does not. `/docs` itself is not in the description, and the comparison ignores it.
- `CLAUDE.md` has the rule that a change to an endpoint updates the description in the same change.

### Project docs

- `README.md` has a short section about `/docs`.
- `PRD.md` has the agreed rules of this feature.

## Edge cases

- **No demo user in the database:** the prefilled login returns 401.
- **Demo data changed or deleted by a visitor:** this is accepted, because the data is fictional. `npm run db:reset` restores it and deletes all other data in the database.
- **Production without HTTPS:** login from the page does not keep the session, because the session cookie is `Secure` in production. The page itself still opens.
- **Session ended (7 days after login, or logout):** `/media` requests from the page return 401 until the person logs in again.

## Out of scope

- A separate address for the OpenAPI file. It is available only in the repository.
- A redirect from `/` to `/docs`.
- An automatic check of fields, limits and texts against the code. The author of a change keeps them correct.
- Changes to the behavior of existing endpoints. Report oddities found while describing them separately.
- Sorting by rating and filtering by type. Each is described together with its own code.
- Extra protection or automatic restore of the demo data.
- API versioning, such as `/v1`.
- Client generation and a Postman collection.
- A custom page design.
- Translations.

## Open questions

None.
