import { test } from "node:test";
import assert from "node:assert/strict";
import * as u from "@dh-zhouzheng/utils";
import { JSDOM } from "jsdom";
const { window } = new JSDOM("<main></main>");
for (const key of [
  "window",
  "document",
  "Element",
  "SVGElement",
  "HTMLElement",
])
  globalThis[key] = window[key];
window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
window.HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
const { openFilePreview, FileView } = await import("@dh-zhouzheng/file-view");
const { createApp } = await import("vue");
test("color and number", () => {
  assert.equal(u.rgbToHex(u.hexToRgb("#aB0")), "#aabb00");
  assert.throws(() => u.rgbToHex(-1, 1, 2));
  assert.ok(u.isNumericString(" -.2e3 "));
  assert.ok(!u.isNumericString(" "));
  assert.match(u.getUUID(), /^.{8}-.{4}-4/);
});
test("unordered tree", () => {
  const rows = [{ id: 2, parentId: 1 }, { id: 1 }];
  const tree = u.listToTree(rows);
  assert.equal(u.findNodeById(tree, 2), tree[0].children[0]);
  assert.equal(rows[1].children, undefined);
  assert.throws(() => u.listToTree([{ id: 1, parentId: 1 }]));
});
test("inline preview", () => {
  const app = createApp(FileView, { url: "/demo.pdf", dialog: false });
  app.mount("main");
  assert.equal(
    document.querySelector("iframe").getAttribute("src"),
    "/demo.pdf",
  );
  app.unmount();
});
test("single instance and gallery", () => {
  let calls = 0;
  const url = "https://example.org/甲.png";
  const first = openFilePreview(url, { onClose: () => calls++ });
  const second = openFilePreview(url, {
    imgs: [url],
    kkHost: "https://example.org/kk/",
    watermarkTxt: "测试",
  });
  first.close();
  assert.equal(calls, 1);
  const src = new URL(document.querySelector("iframe").src);
  assert.equal(src.pathname, "/kk/picturesPreview");
  assert.equal(
    Buffer.from(src.searchParams.get("urls"), "base64").toString(),
    url,
  );
  assert.equal(src.searchParams.get("watermarkTxt"), "测试");
  second.close();
  assert.equal(document.querySelector("dialog"), null);
});
