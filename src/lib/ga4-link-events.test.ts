import assert from "node:assert/strict";
import { test } from "node:test";
import { ga4LinkEvent, ga4LinkPurpose } from "./ga4-link-events";

const origin = "https://www.shivanyams.com";

test("official action events use explicit purpose and external destinations", () => {
  assert.equal(ga4LinkEvent("https://example.gov.in/apply?token=secret", origin, ga4LinkPurpose("Apply Online")), "official_apply_click");
  assert.equal(ga4LinkEvent("https://example.gov.in/notice.PDF?token=secret", origin, ga4LinkPurpose("Official Notification")), "notification_pdf_click");
  assert.equal(ga4LinkEvent("https://example.gov.in/", origin, ga4LinkPurpose("Official Website")), "official_website_click");
  assert.equal(ga4LinkEvent("/jobs/example", origin, "apply"), null);
  assert.equal(ga4LinkPurpose("Click Here"), "");
});

test("download intent distinguishes PDFs from unrelated or local generated data", () => {
  assert.equal(ga4LinkEvent("/public/notice.pdf", origin), "portal_download_click");
  assert.equal(ga4LinkEvent("https://example.org/download", origin, "", true), "portal_download_click");
  assert.equal(ga4LinkEvent("blob:https://www.shivanyams.com/123", origin, "", true), null);
  assert.equal(ga4LinkEvent("https://example.org/page?file=notice.pdf", origin), null);
});

test("only actual WhatsApp channel paths receive channel events", () => {
  assert.equal(ga4LinkEvent("https://whatsapp.com/channel/abc?utm_source=site", origin), "whatsapp_channel_click");
  assert.equal(ga4LinkEvent("https://wa.me/?text=share", origin), null);
  assert.equal(ga4LinkEvent("https://whatsapp.com.example.org/channel/abc", origin), null);
  assert.equal(ga4LinkEvent("https://user:password@whatsapp.com/channel/abc", origin), null);
});
