import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";
import { readBuiltFile, readBuiltPage, tags } from "../helpers/built-pages.mjs";

test("the preloaded local font matches the shared stylesheet", async () => {
  await access(new URL("../../dist/assets/fonts/OFL.txt", import.meta.url));
  for (const route of ["/", "/launchpad", "/resources"]) {
    const links = tags(await readBuiltPage(route), "link");
    const fonts = links.filter((link) => link.rel === "preload" && link.as === "font");
    assert.equal(fonts.length, 1, route);
    const [font] = fonts;
    assert.equal(font.type, "font/woff2");
    assert.ok(Object.hasOwn(font, "crossorigin"));
    assert.match(font.href, /^\/_astro\/[^/]+\.woff2$/);
    await access(new URL(`../../dist${font.href}`, import.meta.url));

    const sheets = links.filter((link) => link.rel === "stylesheet");
    assert.ok(sheets.every((sheet) => sheet.href.startsWith("/")), route);
    const css = await Promise.all(sheets.map((sheet) => readBuiltFile(sheet.href)));
    assert.ok(css.some((text) => text.includes(font.href)), route);
  }
});

test("only the first two homepage photos load eagerly and the hero has priority", async () => {
  const html = await readBuiltPage("/");
  const photos = tags(html, "img").filter((img) => img.src.startsWith("/assets/landing/"));
  assert.ok(photos.length > 2);
  assert.deepEqual(photos.filter((img) => img.loading !== "lazy"), photos.slice(0, 2));
  assert.ok(photos.every((img) => img.fetchpriority !== "high" && img.srcset && img.sizes));
  const hero = tags(html, "link").find((link) => link.rel === "preload" && link.as === "image");
  assert.match(hero.href, /^\/assets\/hero\//);
  assert.equal(hero.fetchpriority, "high");
});

test("small portfolio marks have real thumbnails while detail pages keep the original", async () => {
  for (const route of ["/", "/portfolio", "/launchpad"]) {
    const logos = tags(await readBuiltPage(route), "img").filter((img) =>
      Number(img.width) > 144 && (
        /^\/assets\/portfolio\/.*\.(?:png|jpe?g)$/i.test(img.src) ||
        img.src === "/assets/portfolio/kardomo.webp" ||
        img.src === "/assets/programs/testimonials/sendjoy-logo.webp"
      ),
    );
    assert.ok(logos.length, route);
    for (const logo of logos) {
      const thumbnail = logo.src.replace(/\.[^.]+$/, "-144.webp");
      assert.equal(logo.srcset, `${thumbnail} 144w, ${logo.src} ${logo.width}w`);
      assert.equal(logo.sizes, route === "/launchpad" ? "46px" : "34px");
      const file = new URL(`../../dist${thumbnail}`, import.meta.url);
      const { width } = await sharp(await readFile(file)).metadata();
      assert.equal(width, 144, thumbnail);
    }
  }
  const profile = tags(await readBuiltPage("/portfolio/preciser"), "img");
  assert.ok(profile.some((img) => img.src === "/assets/portfolio/preciser.png" && !img.srcset));
});

test("event thumbnails keep their original covers as fallbacks", async () => {
  const covers = tags(await readBuiltPage("/events"), "img").filter((img) =>
    /^https:\/\/images\.lumacdn\.com\/(?:event-covers|gallery-images|uploads)\/[\w./-]+$/.test(img.src),
  );
  assert.ok(covers.length);
  for (const cover of covers) {
    const { origin, pathname } = new URL(cover.src);
    assert.ok(cover.srcset?.startsWith(`${origin}/cdn-cgi/image/`), cover.src);
    assert.ok(cover.srcset.includes(`onerror=redirect${pathname} `), cover.src);
    assert.match(cover.sizes, /^(88|148)px$/);
  }
});
