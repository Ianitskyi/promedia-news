// Блок «Від редакції» (:::note … :::), рішення Андрія Яніцького 26.12.2026.
import assert from "node:assert/strict";
import { test } from "node:test";
import { markdownToHtml, markdownToPlainText } from "../src/lib/markdown.js";

test("editor note renders as boxed aside with label and inner markdown", () => {
  const html = markdownToHtml("Текст.\n\n:::note Від редакції\nПерший **абзац** з [посиланням](https://example.org).\n\nДругий абзац.\n:::\n\nПісля.");
  assert.match(html, /<aside class="editor-note"><span class="editor-note__label">Від редакції<\/span><p>Перший <strong>абзац<\/strong>/);
  assert.match(html, /<p>Другий абзац\.<\/p><\/aside>/);
  assert.match(html, /<p>Після\.<\/p>/);
  assert.doesNotMatch(html, /:::/);
});

test("editor note without label and plain text drops markers", () => {
  const html = markdownToHtml(":::note\nЛише текст.\n:::");
  assert.equal(html.includes('editor-note__label'), false);
  assert.match(html, /<aside class="editor-note"><p>Лише текст\.<\/p><\/aside>/);
  assert.equal(markdownToPlainText(":::note Від редакції\nТекст.\n:::"), "Текст.");
});
