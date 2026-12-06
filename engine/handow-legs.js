import { HL_VERSION } from "./hl-core.js";
import { HLHTMLParser } from "./html-parser.js";
import { HLRenderer } from "./renderer.js";

export class HandowLegs {
  constructor(options={}) {
    this.parser=new HLHTMLParser();
    this.canvas=options.canvas || null;
    this.renderer=this.canvas ? new HLRenderer(this.canvas) : null;
  }
  parse(source) { return this.parser.parse(source); }
  attachCanvas(canvas) {
    this.canvas=canvas;
    this.renderer=new HLRenderer(canvas);
    return this.renderer;
  }
  render(sourceOrDocument,options={}) {
    if (!this.renderer) {
      if (!options.canvas) throw new Error("Handow legs: call attachCanvas(canvas) first");
      this.attachCanvas(options.canvas);
    }
    const document=typeof sourceOrDocument==="string" ? this.parse(sourceOrDocument) : sourceOrDocument;
    if (!document || document.nodeType!==9) throw new TypeError("Handow legs: render expects HTML source or an HLDocument");
    const styleText=document.getElementsByTagName("style").map(element=>element.textContent).join("\n");
    return this.renderer.render(document,{cssText:styleText+"\n"+(options.cssText || ""),background:options.background || "#fff"});
  }
}
export { HL_VERSION };
export { HLDocument,HLElement,HLText,HLComment } from "./hl-core.js";
export { HLHTMLParser,parseHTML,decodeEntities } from "./html-parser.js";
export { parseCSS,parseDeclarations,matchesSelector } from "./css-parser.js";
export { HLRenderer } from "./renderer.js";
export default HandowLegs;
