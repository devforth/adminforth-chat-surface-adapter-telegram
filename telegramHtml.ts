import { escapeHtml } from "./renderers.js";

// code blocks (a cut one has no end), inline code, links and escaped characters: nothing inside them is Markdown
const LITERAL_RE = /```[^\n`]*\n([\s\S]*?)(?:```|$)|`([^`\n]+)`|(https?:\/\/[^\s<>()*\]]+)|\\([_*`[])/g;

/**
 * Converts the Markdown of the model to the HTML of the Telegram Bot API.
 * Underscores are never formatting here: they are part of ids, emails and column names.
 */
export function markdownToTelegramHtml(markdown: string) {
  const literals: string[] = [];
  const text = markdown.replace(LITERAL_RE, (_match, block, inlineCode, url, escapedChar) => {
    const literal = escapeHtml(block ?? inlineCode ?? url ?? escapedChar);
    literals.push(
      block !== undefined ? `<pre>${literal.trimEnd()}</pre>` : inlineCode !== undefined ? `<code>${literal}</code>` : literal,
    );
    return `${url === undefined ? "\uE000" : "\uE001"}${literals.length - 1}\uE002`;
  });

  return escapeHtml(text)
    .replace(/^#{1,6} +(.+?) *$/gm, (_match, title) => `**${title.replaceAll("**", "")}**`)
    .replace(/^(\s*)\* +/gm, "$1• ")
    .replace(/(?<!\w)\*\*(?=[^\s*])(.+?)(?<=\S)\*\*(?!\w)/g, "<b>$1</b>")
    .replace(/(?<![\w*])\*(?=[\p{L}\p{N}])([^*\n]+?)(?<=[\p{L}\p{N}.:!?])\*(?![\w*])/gu, "<i>$1</i>")
    .replace(/\[([^\]\n]+)\]\((\uE001\d+\uE002)\)/g, '<a href="$2">$1</a>')
    // Telegram cannot open a path of the admin panel, only the name of the record is of use there
    .replace(/\[([^\]\n]+)\]\(\/[^)\s]*\)/g, "$1")
    .replace(/[\uE000\uE001](\d+)\uE002/g, (_match, index) => literals[index] ?? "");
}
