import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media?sortByRating", () => {
  const SORT_NOT_ALLOWED =
    "Can't sort by rating: only completed items have a rating";

  async function addItems(): Promise<void> {
    const items = [
      { title: "Three", status: "completed", rating: 3 },
      { title: "Planned", status: "planned" },
      { title: "Old five", status: "completed", rating: 5 },
      { title: "One", status: "completed", rating: 1 },
      { title: "Unrated", status: "completed" },
      { title: "New five", status: "completed", rating: 5 },
    ];
    for (const item of items) {
      await agent.post("/media").send({ ...item, type: "book" });
    }
  }

  it.each([
    [
      "highest-lowest",
      ["New five", "Old five", "Three", "One", "Unrated", "Planned"],
    ],
    [
      "lowest-highest",
      ["One", "Three", "New five", "Old five", "Unrated", "Planned"],
    ],
  ])(
    "sorts %s with unrated items last and equal ratings newest first",
    async (sort, titles) => {
      await addItems();

      const res = await agent.get(`/media?sortByRating=${sort}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: titles.map((title) => ({ title })),
        totalItems: 6,
      });
    },
  );

  it("sorts completed items", async () => {
    await addItems();

    const res = await agent.get(
      "/media?status=completed&sortByRating=lowest-highest",
    );

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [
        { title: "One" },
        { title: "Three" },
        { title: "New five" },
        { title: "Old five" },
        { title: "Unrated" },
      ],
      totalItems: 5,
    });
  });

  it("sorts the whole list before splitting it into pages", async () => {
    await addItems();

    const res = await agent.get(
      "/media?sortByRating=highest-lowest&page=2&perPage=2",
    );

    expect(res.body).toMatchObject({
      items: [{ title: "Three" }, { title: "One" }],
      totalItems: 6,
      totalPages: 3,
    });
  });

  it.each(["planned", "in_progress"])(
    "rejects sorting %s items, even when the list is empty",
    async (status) => {
      const res = await agent.get(
        `/media?status=${status}&sortByRating=highest-lowest`,
      );

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: `sortByRating: ${SORT_NOT_ALLOWED}`,
        errors: { sortByRating: [SORT_NOT_ALLOWED] },
      });
    },
  );

  it.each([
    ["an invalid", "sortByRating=highest"],
    ["an empty", "sortByRating="],
    ["a repeated", "sortByRating=highest-lowest&sortByRating=highest-lowest"],
  ])("rejects %s value", async (_name, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sortByRating");
  });
});

describe("GET /media?type", () => {
  async function addItems(): Promise<void> {
    const items = [
      { title: "Book 3", type: "book", status: "completed", rating: 3 },
      { title: "Movie 2", type: "movie", status: "completed", rating: 2 },
      { title: "Planned book", type: "book", status: "planned" },
      { title: "Series", type: "series", status: "in_progress" },
      { title: "Book 5", type: "book", status: "completed", rating: 5 },
      { title: "Game", type: "game", status: "planned" },
      { title: "Book 1", type: "book", status: "completed", rating: 1 },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  }

  it.each([
    ["type=book", ["Book 1", "Book 5", "Planned book", "Book 3"]],
    ["type=movie", ["Movie 2"]],
    ["type=series", ["Series"]],
    ["type=game", ["Game"]],
    ["type=book&status=completed", ["Book 1", "Book 5", "Book 3"]],
    [
      "type=book&sortByRating=highest-lowest",
      ["Book 5", "Book 3", "Book 1", "Planned book"],
    ],
    [
      "type=book&status=completed&sortByRating=lowest-highest",
      ["Book 1", "Book 3", "Book 5"],
    ],
    ["type=movie&status=planned", []],
  ])("returns only the matching items for %s", async (query, titles) => {
    await addItems();

    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: titles.map((title) => ({ title })),
      totalItems: titles.length,
    });
  });

  it("filters the whole list before splitting it into pages", async () => {
    await addItems();

    const res = await agent.get("/media?type=book&page=2&perPage=3");

    expect(res.body).toMatchObject({
      items: [{ title: "Book 3" }],
      totalItems: 4,
      totalPages: 2,
    });
  });

  it.each(["planned", "in_progress"])(
    "still rejects sorting %s items by rating",
    async (status) => {
      const res = await agent.get(
        `/media?type=book&status=${status}&sortByRating=highest-lowest`,
      );

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.sortByRating");
    },
  );

  it.each([
    ["an unknown", "type=podcast"],
    ["an empty", "type="],
    ["a capitalized", "type=Book"],
    ["a repeated", "type=book&type=book"],
  ])("rejects %s value", async (_name, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
