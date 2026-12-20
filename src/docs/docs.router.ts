import { readFileSync } from "node:fs";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { parse } from "yaml";

const descriptionUrl = new URL("../../docs/openapi.yaml", import.meta.url);
const description = parse(
  readFileSync(descriptionUrl, "utf8"),
) as swaggerUi.JsonObject;

// The Swagger UI package also has a demo page for an external API, so only the
// page and the files it loads are served.
const PAGE_PATHS = new Set([
  "/",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
  "/swagger-ui.css",
  "/swagger-ui-bundle.js",
  "/swagger-ui-init.js",
  "/swagger-ui-standalone-preset.js",
]);

export const docsRouter = Router();

docsRouter.use((req, _res, next) => {
  if (PAGE_PATHS.has(req.path)) {
    next();
  } else {
    next("router");
  }
});
docsRouter.use(swaggerUi.serve);
docsRouter.get(
  "/",
  swaggerUi.setup(description, {
    customSiteTitle: "Mediateka API",
    // The default validator is an external service.
    swaggerOptions: { validatorUrl: null },
  }),
);
