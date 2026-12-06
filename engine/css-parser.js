export function parseDeclarations(source) {
  const declarations = {};
  for (const piece of String(source).split(";")) {
    const colon = piece.indexOf(":");
    if (colon < 1) continue;
    const property = piece.slice(0, colon).trim().toLowerCase();
    const value = piece.slice(colon + 1).trim();
    if (property && value) declarations[property] = value;
  }
  return declarations;
}
function selectorSpecificity(selector) {
  const ids = (selector.match(/#[\w-]+/g) || []).length;
  const classes = (selector.match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) || []).length;
  const tags = (selector.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:[\w-]+/g, " ").match(/(?:^|\s|>)\s*[a-zA-Z][\w-]*/g) || []).length;
  return ids * 100 + classes * 10 + tags;
}
export function tokenizeSelector(selector) {
  const normalized = String(selector).trim().replace(/\s*>\s*/g, " > ");
  const raw = normalized.split(/\s+/).filter(Boolean);
  const parts = [];
  let relation = null;
  for (const token of raw) {
    if (token === ">") relation = "child";
    else {
      parts.push({ compound: token, relationToPrevious: parts.length ? (relation || "descendant") : null });
      relation = null;
    }
  }
  return parts;
}
function matchCompound(element, compound) {
  if (!element || element.nodeType !== 1) return false;
  let rest = compound;
  const tag = rest.match(/^[a-zA-Z][\w-]*/);
  if (tag) {
    if (element.localName !== tag[0].toLowerCase()) return false;
    rest = rest.slice(tag[0].length);
  } else if (rest.startsWith("*")) rest = rest.slice(1);
  for (const match of rest.matchAll(/#([\w-]+)/g)) if (element.id !== match[1]) return false;
  const classList = element.className.split(/\s+/);
  for (const match of rest.matchAll(/\.([\w-]+)/g)) if (!classList.includes(match[1])) return false;
  for (const match of rest.matchAll(/\[\s*([\w-]+)(?:\s*=\s*["']?([^\]"']+)["']?)?\s*\]/g)) {
    const value = element.getAttribute(match[1]);
    if (value === null || (match[2] !== undefined && value !== match[2])) return false;
  }
  return true;
}
export function matchesSelector(element, selectorOrParts) {
  const parts = Array.isArray(selectorOrParts) ? selectorOrParts : tokenizeSelector(selectorOrParts);
  if (!parts.length) return false;
  const matchAt = (current, index) => {
    if (!matchCompound(current, parts[index].compound)) return false;
    if (index === 0) return true;
    if (parts[index].relationToPrevious === "child") return matchAt(current.parentElement, index - 1);
    let ancestor = current.parentElement;
    while (ancestor) {
      if (matchAt(ancestor, index - 1)) return true;
      ancestor = ancestor.parentElement;
    }
    return false;
  };
  return matchAt(element, parts.length - 1);
}
export function parseCSS(source) {
  const css = String(source || "").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [];
  const pattern = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  let order = 0;
  while ((match = pattern.exec(css))) {
    const selectorText = match[1].trim();
    if (!selectorText || selectorText.startsWith("@")) continue;
    const declarations = parseDeclarations(match[2]);
    for (const selector of selectorText.split(",")) {
      const trimmed = selector.trim();
      if (!trimmed) continue;
      rules.push({ selector: trimmed, parts: tokenizeSelector(trimmed), specificity: selectorSpecificity(trimmed), declarations, order: order++ });
    }
  }
  return rules;
}
