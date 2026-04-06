import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db, customPagesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/custom-pages", async (req, res): Promise<void> => {
  const { showInNav } = req.query;
  let rows;
  if (showInNav === "true") {
    rows = await db.select().from(customPagesTable)
      .where(eq(customPagesTable.showInNav, true))
      .orderBy(asc(customPagesTable.createdAt));
  } else {
    rows = await db.select().from(customPagesTable).orderBy(asc(customPagesTable.createdAt));
  }
  res.json(rows.map(r => ({ ...r, id: String(r.id) })));
});

router.get("/custom-pages/:slug", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const [row] = await db.select().from(customPagesTable).where(eq(customPagesTable.slug, slug));
  if (!row) { res.status(404).json({ error: "Page not found" }); return; }
  res.json({ ...row, id: String(row.id) });
});

router.post("/custom-pages", async (req, res): Promise<void> => {
  const { slug, title, content, imageUrl, isPublished, showInNav, navLabel } = req.body;
  if (!slug || !title) { res.status(400).json({ error: "slug and title are required" }); return; }
  const cleanSlug = String(slug).toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "");
  if (!cleanSlug) { res.status(400).json({ error: "Invalid slug" }); return; }
  const existing = await db.select({ id: customPagesTable.id }).from(customPagesTable)
    .where(eq(customPagesTable.slug, cleanSlug));
  if (existing.length > 0) { res.status(409).json({ error: "A page with this slug already exists" }); return; }
  const [row] = await db.insert(customPagesTable).values({
    slug: cleanSlug,
    title: String(title),
    content: content ? String(content) : null,
    imageUrl: imageUrl ? String(imageUrl) : null,
    isPublished: isPublished !== false,
    showInNav: showInNav === true,
    navLabel: navLabel ? String(navLabel) : String(title),
  }).returning();
  res.status(201).json({ ...row, id: String(row.id) });
});

router.patch("/custom-pages/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { slug, title, content, imageUrl, isPublished, showInNav, navLabel } = req.body;
  const patch: Record<string, unknown> = {};
  if (slug !== undefined) {
    const cleanSlug = String(slug).toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "");
    if (cleanSlug) patch.slug = cleanSlug;
  }
  if (title !== undefined) patch.title = String(title);
  if (content !== undefined) patch.content = content ? String(content) : null;
  if (imageUrl !== undefined) patch.imageUrl = imageUrl ? String(imageUrl) : null;
  if (isPublished !== undefined) patch.isPublished = isPublished === true;
  if (showInNav !== undefined) patch.showInNav = showInNav === true;
  if (navLabel !== undefined) patch.navLabel = navLabel ? String(navLabel) : null;
  const [row] = await db.update(customPagesTable).set(patch).where(eq(customPagesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...row, id: String(row.id) });
});

router.delete("/custom-pages/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(customPagesTable).where(eq(customPagesTable.id, id));
  res.json({ ok: true });
});

export default router;
