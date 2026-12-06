export const HL_VERSION = "0.1.0";

export class HLNode {
  constructor(nodeType, nodeName) {
    this.nodeType = nodeType;
    this.nodeName = nodeName;
    this.parentNode = null;
    this.childNodes = [];
  }
  appendChild(node) {
    if (!(node instanceof HLNode)) throw new TypeError("Handow legs: child must be an HLNode");
    if (node === this || node.contains(this)) throw new Error("Handow legs: cyclic node insertion");
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    this.childNodes.push(node);
    return node;
  }
  removeChild(node) {
    const index = this.childNodes.indexOf(node);
    if (index < 0) throw new Error("Handow legs: node is not a child");
    this.childNodes.splice(index, 1);
    node.parentNode = null;
    return node;
  }
  contains(target) {
    if (this === target) return true;
    return this.childNodes.some(child => child.contains(target));
  }
  get textContent() {
    if (this.nodeType === 3) return this.data;
    if (this.nodeType === 8) return "";
    return this.childNodes.map(child => child.textContent).join("");
  }
  set textContent(value) {
    this.childNodes.forEach(child => { child.parentNode = null; });
    this.childNodes = [];
    const text = String(value ?? "");
    if (text) this.appendChild(new HLText(text));
  }
  get children() { return this.childNodes.filter(node => node.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  getElementsByTagName(tagName) {
    const target = String(tagName).toLowerCase();
    const found = [];
    const visit = node => {
      for (const child of node.childNodes) {
        if (child.nodeType === 1 && (target === "*" || child.localName === target)) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }
}

export class HLText extends HLNode {
  constructor(data) { super(3, "#text"); this.data = String(data); }
  get textContent() { return this.data; }
  set textContent(value) { this.data = String(value ?? ""); }
}
export class HLComment extends HLNode {
  constructor(data) { super(8, "#comment"); this.data = String(data); }
}
export class HLElement extends HLNode {
  constructor(tagName) {
    const name = String(tagName).toLowerCase();
    super(1, name.toUpperCase());
    this.localName = name;
    this.attributes = new Map();
  }
  setAttribute(name, value) { this.attributes.set(String(name).toLowerCase(), String(value)); }
  getAttribute(name) {
    const key = String(name).toLowerCase();
    return this.attributes.has(key) ? this.attributes.get(key) : null;
  }
  hasAttribute(name) { return this.attributes.has(String(name).toLowerCase()); }
  removeAttribute(name) { this.attributes.delete(String(name).toLowerCase()); }
  get id() { return this.getAttribute("id") || ""; }
  get className() { return this.getAttribute("class") || ""; }
  get children() { return this.childNodes.filter(node => node.nodeType === 1); }
  matchesSimpleSelector(selector) {
    let rest = selector.trim();
    const tag = rest.match(/^[a-zA-Z][\w-]*/);
    if (tag && this.localName !== tag[0].toLowerCase()) return false;
    if (tag) rest = rest.slice(tag[0].length);
    if (rest.startsWith("*")) rest = rest.slice(1);
    for (const match of rest.matchAll(/(#|\.)([\w-]+)/g)) {
      if (match[1] === "#" && this.id !== match[2]) return false;
      if (match[1] === "." && !this.className.split(/\s+/).includes(match[2])) return false;
    }
    for (const item of rest.matchAll(/\[\s*([\w-]+)(?:\s*=\s*["']?([^\]"']+)["']?)?\s*\]/g)) {
      const actual = this.getAttribute(item[1]);
      if (actual === null || (item[2] !== undefined && actual !== item[2])) return false;
    }
    return true;
  }
  querySelectorAll(selector) {
    const simple = String(selector).trim();
    if (!simple || /[ >+~,:]/.test(simple)) return [];
    return this.getElementsByTagName("*").filter(element => element.matchesSimpleSelector(simple));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}
export class HLDocument extends HLNode {
  constructor() { super(9, "#document"); }
  createElement(tagName) { return new HLElement(tagName); }
  createTextNode(data) { return new HLText(data); }
  createComment(data) { return new HLComment(data); }
  get documentElement() { return this.children.find(node => node.localName === "html") || this.children[0] || null; }
  get body() { return this.getElementsByTagName("body")[0] || null; }
  getElementById(id) { return this.getElementsByTagName("*").find(element => element.id === String(id)) || null; }
  querySelectorAll(selector) {
    const simple = String(selector).trim();
    if (!simple || /[ >+~,:]/.test(simple)) return [];
    return this.getElementsByTagName("*").filter(element => element.matchesSimpleSelector(simple));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}
