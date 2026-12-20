import { readFileSync } from "node:fs";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";
import { docsRouter } from "./docs.router.ts";

// The parts of an Express 5 router that the types do not describe.
type Layer = {
  rawPath: unknown;
  handle: { stack?: Layer[] };
  route?: { path: string; stack: { method?: string }[] };
};

const METHODS = ["get", "post", "put", "patch", "delete", "head", "options"];

function endpointsInCode(stack: Layer[], prefix = ""): string[] {
  return stack.flatMap(({ rawPath, handle, route }) => {
    if (route !== undefined) {
      const path = route.path === "/" && prefix !== "" ? "" : route.path;
      const fullPath = `${prefix}${path}`.replace(/:(\w+)/g, "{$1}");
      const methods = new Set(route.stack.map(({ method }) => method ?? "all"));
      return [...methods].map((method) => `${method} ${fullPath}`);
    }
    // The documentation page does not describe itself.
    if (handle.stack === undefined || handle === (docsRouter as unknown)) {
      return [];
    }
    if (typeof rawPath !== "string") {
      throw new Error("Cannot read the path of a mounted router");
    }
    return endpointsInCode(
      handle.stack,
      rawPath === "/" ? prefix : `${prefix}${rawPath}`,
    );
  });
}

function endpointsInDescription(): string[] {
  const { paths } = parse(readFileSync("docs/openapi.yaml", "utf8")) as {
    paths: Record<string, Record<string, unknown>>;
  };
  return Object.entries(paths).flatMap(([path, item]) =>
    Object.keys(item)
      .filter((key) => METHODS.includes(key))
      .map((method) => `${method} ${path}`),
  );
}

describe("GET /docs", () => {
  it("shows the Swagger UI page without a login", async () => {
    const res = await request(app).get("/docs").redirects(1);

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain("swagger-ui");
  });

  it("serves the files that the page loads", async () => {
    const page = await request(app).get("/docs/");
    const files = [...page.text.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map(
      ([, file]) => file,
    );

    expect(files).not.toHaveLength(0);
    for (const file of files) {
      const res = await request(app).get(`/docs/${file}`);
      expect(res.status, file).toBe(200);
    }
  });

  // The package has its own demo page, which loads the external Petstore API.
  it.each(["index.html", "swagger-initializer.js", "README.md"])(
    "does not serve %s from the Swagger UI package",
    async (file) => {
      const res = await request(app).get(`/docs/${file}`);

      expect(res.status).toBe(404);
    },
  );

  it("does not serve the OpenAPI file or a page at /", async () => {
    const fileRes = await request(app).get("/docs/openapi.yaml");
    const rootRes = await request(app).get("/");

    expect(fileRes.status).toBe(404);
    expect(rootRes.status).toBe(404);
  });
});

describe("docs/openapi.yaml", () => {
  it("describes exactly the endpoints in the code", () => {
    const inCode = endpointsInCode(app.router.stack as unknown as Layer[]);

    expect(endpointsInDescription().sort()).toEqual(inCode.sort());
  });
});
