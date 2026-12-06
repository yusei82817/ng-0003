import { HLDocument, HLText, HLComment } from "./hl-core.js";

const VOID_ELEMENTS = new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
const RAW_TEXT_ELEMENTS = new Set(["script", "style"]);
const RCDATA_ELEMENTS = new Set(["textarea", "title"]);

export function decodeEntities(value) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
  return String(value).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);?/gi, (whole, entity) => {
    if (entity[0] === "#") {
      const hex = entity[1]?.toLowerCase() === "x";
      const number = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(number) && number >= 0 && number <= 0x10ffff ? String.fromCodePoint(number) : "\ufffd";
    }
    return named[entity.toLowerCase()] ?? whole;
  });
}
function isNameChar(char) { return !!char && /[a-zA-Z0-9:_-]/.test(char); }

export class HLHTMLParser {
  parse(source) {
    const html = String(source ?? "");
    const document = new HLDocument();
    const stack = [document];
    let i = 0;
    const appendText = (text, decode = true) => {
      if (text) stack[stack.length - 1].appendChild(new HLText(decode ? decodeEntities(text) : text));
    };

    while (i < html.length) {
      if (html.startsWith("<!--", i)) {
        const end = html.indexOf("-->", i + 4);
        const stop = end < 0 ? html.length : end;
        stack[stack.length - 1].appendChild(new HLComment(html.slice(i + 4, stop)));
        i = end < 0 ? html.length : end + 3;
        continue;
      }
      if (/^<!doctype\b/i.test(html.slice(i, i + 10))) {
        const end = html.indexOf(">", i + 2);
        i = end < 0 ? html.length : end + 1;
        continue;
      }
      if (html.startsWith("</", i)) {
        let cursor = i + 2;
        while (/\s/.test(html[cursor] || "")) cursor++;
        const start = cursor;
        while (isNameChar(html[cursor])) cursor++;
        const name = html.slice(start, cursor).toLowerCase();
        const end = html.indexOf(">", cursor);
        i = end < 0 ? html.length : end + 1;
        if (name) {
          for (let s = stack.length - 1; s > 0; s--) {
            if (stack[s].localName === name) { stack.length = s; break; }
          }
        }
        continue;
      }
      if (html[i] === "<" && /[a-zA-Z]/.test(html[i + 1] || "")) {
        let cursor = i + 1;
        const nameStart = cursor;
        while (isNameChar(html[cursor])) cursor++;
        const tagName = html.slice(nameStart, cursor).toLowerCase();
        const element = document.createElement(tagName);
        let selfClosing = false;
        while (cursor < html.length) {
          while (/\s/.test(html[cursor] || "")) cursor++;
          if (html[cursor] === ">") { cursor++; break; }
          if (html[cursor] === "/" && html[cursor + 1] === ">") { selfClosing = true; cursor += 2; break; }
          if (cursor >= html.length) break;
          const attrStart = cursor;
          while (cursor < html.length && !/[\s=/>]/.test(html[cursor])) cursor++;
          if (cursor === attrStart) { cursor++; continue; }
          const attrName = html.slice(attrStart, cursor).toLowerCase();
          while (/\s/.test(html[cursor] || "")) cursor++;
          let attrValue = "";
          if (html[cursor] === "=") {
            cursor++;
            while (/\s/.test(html[cursor] || "")) cursor++;
            const quote = html[cursor] === '"' || html[cursor] === "'" ? html[cursor++] : null;
            const valueStart = cursor;
            if (quote) {
              while (cursor < html.length && html[cursor] !== quote) cursor++;
              attrValue = html.slice(valueStart, cursor);
              if (html[cursor] === quote) cursor++;
            } else {
              while (cursor < html.length && !/[\s>]/.test(html[cursor])) cursor++;
              attrValue = html.slice(valueStart, cursor);
            }
          }
          if (!element.hasAttribute(attrName)) element.setAttribute(attrName, decodeEntities(attrValue));
        }
        stack[stack.length - 1].appendChild(element);
        i = cursor;
        if (!selfClosing && !VOID_ELEMENTS.has(tagName)) {
          stack.push(element);
          if (RAW_TEXT_ELEMENTS.has(tagName) || RCDATA_ELEMENTS.has(tagName)) {
            const closePattern = new RegExp("</\\s*" + tagName + "\\s*>", "ig");
            closePattern.lastIndex = i;
            const close = closePattern.exec(html);
            const stop = close ? close.index : html.length;
            appendText(html.slice(i, stop), RCDATA_ELEMENTS.has(tagName));
            i = close ? closePattern.lastIndex : html.length;
            if (stack[stack.length - 1] === element) stack.pop();
          }
        }
        continue;
      }
      const nextTag = html.indexOf("<", i + 1);
      const stop = nextTag < 0 ? html.length : nextTag;
      appendText(html.slice(i, stop));
      i = stop;
    }
    return document;
  }
}
export function parseHTML(source) { return new HLHTMLParser().parse(source); }
