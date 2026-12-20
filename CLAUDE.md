# mediateka-api

REST API for a personal list of books, movies, series and games. No frontend.

## Docs

- `PRD.md`: product scope, business rules, assumptions and open questions. Read it before you add or change an endpoint, a validation limit, or anything about status, rating, completion date, ownership or deletion. Update it in the same change when a rule changes.
- `ROADMAP.md`: read it when you choose or start the next task.
- `docs/openapi.yaml`: the API description that `/docs` shows. When you add, change or remove an endpoint, update it in the same change. `npm test` compares only the set of endpoints, so check fields, limits, errors and texts yourself.
- `specs/`: one specification per feature. Read the spec of a feature before you plan, build, test or change that feature.

## Checks

Run all three after every change. They only read the project.

```sh
npm run lint
npm run typecheck
npm run format:check
```

`format:check` also covers Markdown files.

## Structure

Each feature folder in `src/` has a router, controller, service and schema, with tests beside them. Controllers stay thin: they read validated input, call the service and send the response. Services take `userId` as the first argument when they work with user data.

## Reuse these helpers

| Need                                   | Use                                                                                    |
| -------------------------------------- | -------------------------------------------------------------------------------------- |
| Validate body, query or params         | `validate({ body, query, params })` from `src/middleware/validate.ts`                  |
| Require a login                        | `authenticate` from `src/middleware/authenticate.ts`                                   |
| Get the current user in a controller   | `getAuthUser(res)` from `src/middleware/authenticate.ts`                               |
| Read, set or clear the session cookie  | `readSessionToken`, `setSessionCookie`, `clearSessionCookie` from the same file        |
| Hash a session token                   | `hashToken` from `src/helpers/hash-token.ts`                                           |
| Set status, rating and completion date | `applyCompletionRule` from `src/media/completion-rule.ts`                              |
| Return an error                        | Throw `createError(status, message)` from `http-errors`                                |
| Choose the returned media fields       | `mediaSelect` in `src/media/media.service.ts`                                          |
| Database, log, environment variables   | `prisma` (`src/db/prisma.ts`), `logger` (`src/logger.ts`), `env` (`src/config/env.ts`) |

`errorHandler` formats every thrown error, including `ZodError`. Express 5 passes rejected promises to it, so async handlers need no wrapper.

## Reuse these schemas

- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema` for single fields; `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema` for requests. Extend `listMediaQuerySchema` for new list filters.
- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`.
- Infer input types from the schemas with `z.infer`, as these files do.
- Use `z.strictObject` for request bodies.

## Pitfalls

- **Validated input:** `validate` replaces `req.body`, but puts parsed query and params in `res.locals.query` and `res.locals.params`. `req.query` and `req.params` keep the raw strings.
- **Completion rule:** SQLite has no constraints for status, type, rating range or the link between status, rating and date. A direct Prisma write can store invalid data, so send status and rating changes through `applyCompletionRule`.
- **Ownership:** include `userId` in the `where` of every media query. Another user's item returns 404, the same as a missing item.
- **Query parameters:** `listMediaQuerySchema` is not strict, so unknown parameters are ignored without an error. A new filter also needs a change in the `list` controller and service, which name each field.
- **New media fields:** a field that is not in `mediaSelect` does not appear in responses.
- **TypeScript:** Node runs the `.ts` files directly. Write the `.ts` extension in relative imports, use `import type` for types, and use union types or `z.enum` in place of TypeScript `enum`.
- **Generated client:** `generated/` is git-ignored and built from `prisma/schema.prisma`. Edit the schema, then regenerate the client.
- **Data loss:** `npm run db:reset` deletes all data in `dev.db`. Get the user's approval first.
- **Tests write to a database:** the Vitest global setup deletes `test.db` and applies the migrations again. `dev.db` is not used.
- **Session file:** the README curl examples create `cookies.txt` with a live session token. It is not in `.gitignore`, so stage files by name.
