import assert from "node:assert/strict";
import { test } from "node:test";
import { getArticleImageUrl } from "./article-image";
test("article images allow HTTPS and loopback HTTP only", () => {
  assert.equal(getArticleImageUrl("https://api.shivanyams.com/api/v1/portal/article-images/example.webp"), "https://api.shivanyams.com/api/v1/portal/article-images/example.webp");
  assert.equal(getArticleImageUrl("http://localhost:8001/api/v1/portal/article-images/example.webp"), "http://localhost:8001/api/v1/portal/article-images/example.webp");
  for (const url of ["", "javascript:alert(1)", "data:image/png;base64,xxx", "http://example.com/a.png", "https://user:pass@example.com/a.png", "//example.com/a.png"]) assert.equal(getArticleImageUrl(url), "");
});
