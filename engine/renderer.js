import { parseCSS, parseDeclarations, matchesSelector } from "./css-parser.js";

const BLOCK_TAGS = new Set(["address","article","aside","blockquote","body","div","dl","fieldset","figcaption","figure","footer","form","h1","h2","h3","h4","h5","h6","header","hr","main","nav","ol","p","pre","section","table","ul","li"]);
const HIDDEN_TAGS = new Set(["head","style","script","title","meta","link","noscript"]);
const INHERITED = ["color","font-family","font-size","font-weight","font-style","line-height","text-align"];
const DEFAULTS = { color:"#202124", "font-family":"Arial, sans-serif", "font-size":"16px", "font-weight":"400", "font-style":"normal", "line-height":"1.4", "text-align":"left", display:"inline", "background-color":"transparent", margin:"0", padding:"0", border:"0" };

function length(value, reference, fallback = 0, fontSize = 16) {
  if (value == null || value === "" || value === "auto") return fallback;
  const input = String(value).trim();
  const number = Number.parseFloat(input);
  if (!Number.isFinite(number)) return fallback;
  if (input.endsWith("%")) return reference * number / 100;
  if (input.endsWith("rem")) return number * 16;
  if (input.endsWith("em")) return number * fontSize;
  return number;
}
function splitBox(value) {
  const values = String(value || "0").trim().split(/\s+/);
  if (values.length === 1) return [values[0],values[0],values[0],values[0]];
  if (values.length === 2) return [values[0],values[1],values[0],values[1]];
  if (values.length === 3) return [values[0],values[1],values[2],values[1]];
  return values.slice(0,4);
}
function fontString(style) {
  return (style["font-style"] || "normal") + " " + (style["font-weight"] || "400") + " " + (style["font-size"] || "16px") + " " + (style["font-family"] || "Arial, sans-serif");
}
function mergeStyle(parent, declarations) {
  const style = { ...DEFAULTS };
  for (const property of INHERITED) if (parent && parent[property] !== undefined) style[property] = parent[property];
  Object.assign(style, declarations);
  return style;
}

export class HLRenderer {
  constructor(canvas) {
    if (!canvas || typeof canvas.getContext !== "function") throw new TypeError("Handow legs: a Canvas element is required");
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    if (!this.context) throw new Error("Handow legs: Canvas 2D is unavailable");
    this.rules = [];
    this.commands = [];
  }
  computeStyle(element, parentStyle) {
    const declarations = {};
    const matched = this.rules.filter(rule => matchesSelector(element, rule.parts)).sort((a,b) => a.specificity-b.specificity || a.order-b.order);
    for (const rule of matched) Object.assign(declarations, rule.declarations);
    Object.assign(declarations, parseDeclarations(element.getAttribute("style") || ""));
    const style = mergeStyle(parentStyle, declarations);
    if (style.display === "inline" && BLOCK_TAGS.has(element.localName)) style.display = "block";
    if (element.localName === "br" || element.localName === "img") style.display = "inline";
    if (HIDDEN_TAGS.has(element.localName)) style.display = "none";
    return style;
  }
  addText(text, x, y, style) {
    if (text) this.commands.push({type:"text",text,x,y,color:style.color,font:fontString(style)});
  }
  drawInline(nodes, x, y, width, parentStyle) {
    const ctx = this.context;
    let cursorX = x, cursorY = y;
    let lineHeight = length(parentStyle["font-size"],100,16) * 1.4;
    let lineHasContent = false;
    const newLine = () => { cursorX=x; cursorY+=lineHeight; lineHasContent=false; };
    const writeText = (text, style) => {
      const fontSize = length(style["font-size"],100,16);
      lineHeight = Math.max(lineHeight,fontSize*1.2);
      ctx.font = fontString(style);
      const tokens = String(text).replace(/\r/g,"").split(/(\s+)/);
      for (const token of tokens) {
        if (!token) continue;
        if (/^\s+$/.test(token)) {
          if (lineHasContent) {
            const w = ctx.measureText(" ").width;
            if (cursorX+w > x+width) newLine(); else cursorX+=w;
          }
          continue;
        }
        const pieces = token.split("\n");
        for (let p=0;p<pieces.length;p++) {
          const word = pieces[p];
          if (word) {
            const wordWidth = ctx.measureText(word).width;
            if (cursorX>x && cursorX+wordWidth>x+width) newLine();
            if (wordWidth>width) {
              let chunk="";
              for (const char of word) {
                if (chunk && ctx.measureText(chunk+char).width>width) {
                  this.addText(chunk,cursorX,cursorY+fontSize,style);
                  newLine(); chunk=char;
                } else chunk+=char;
              }
              if (chunk) { this.addText(chunk,cursorX,cursorY+fontSize,style); cursorX+=ctx.measureText(chunk).width; }
            } else {
              this.addText(word,cursorX,cursorY+fontSize,style);
              cursorX+=wordWidth;
            }
            lineHasContent=true;
          }
          if (p<pieces.length-1) newLine();
        }
      }
    };
    const visit = (node, inheritedStyle) => {
      if (node.nodeType===3) { writeText(node.data,inheritedStyle); return; }
      if (node.nodeType!==1) return;
      if (node.localName==="br") { newLine(); return; }
      const style=this.computeStyle(node,inheritedStyle);
      if (style.display==="none") return;
      if (node.localName==="img") { writeText(node.getAttribute("alt") || "[image]",style); return; }
      for (const child of node.childNodes) visit(child,style);
    };
    for (const node of nodes) visit(node,parentStyle);
    return cursorY+lineHeight;
  }
  layoutBlock(element,x,y,availableWidth,parentStyle) {
    const style=this.computeStyle(element,parentStyle);
    if (style.display==="none") return y;
    const fontSize=length(style["font-size"],100,16);
    const margin=splitBox(style.margin).map(v=>length(v,availableWidth,0,fontSize));
    const padding=splitBox(style.padding).map(v=>length(v,availableWidth,0,fontSize));
    const borderWidth=length(style["border-width"] || (style.border && style.border!=="0" ? style.border.split(/\s+/)[0] : "0"),availableWidth,0,fontSize);
    const boxX=x+margin[3], boxY=y+margin[0];
    const explicitWidth=style.width && style.width!=="auto" ? length(style.width,availableWidth,availableWidth,fontSize) : availableWidth-margin[1]-margin[3];
    const boxWidth=Math.max(0,Math.min(availableWidth,explicitWidth));
    const contentX=boxX+padding[3]+borderWidth, contentY=boxY+padding[0]+borderWidth;
    const contentWidth=Math.max(1,boxWidth-padding[1]-padding[3]-borderWidth*2);
    const boxCommand={type:"box",x:boxX,y:boxY,width:boxWidth,height:0,background:style["background-color"],borderColor:style["border-color"] || "transparent",borderWidth};
    if (style["background-color"]!=="transparent" || borderWidth>0) this.commands.push(boxCommand);
    let cursorY=contentY, inlineNodes=[];
    const flushInline=()=>{ if(inlineNodes.length){cursorY=this.drawInline(inlineNodes,contentX,cursorY,contentWidth,style);inlineNodes=[];} };
    const isFlex=style.display==="flex"||style.display==="inline-flex";
    if(isFlex){
      flushInline();
      const items=element.children.filter(child=>this.computeStyle(child,style).display!=="none");
      const direction=style["flex-direction"]||"row";
      const row=direction!=="column"&&direction!=="column-reverse";
      const reverse=direction==="row-reverse"||direction==="column-reverse";
      const gap=length(style.gap||style["column-gap"]||"0",contentWidth,0,fontSize);
      const available=Math.max(0,(row?contentWidth:Math.max(1,items.length*fontSize*1.4))-gap*Math.max(0,items.length-1));
      const itemWidth=row?(items.length?available/items.length:contentWidth):contentWidth;
      let maxHeight=0,flexCursorX=contentX,flexCursorY=contentY;
      const ordered=reverse?items.slice().reverse():items;
      for(const child of ordered){
        const childHeight=this.layoutBlock(child,row?flexCursorX:contentX,row?contentY:flexCursorY,row?itemWidth:contentWidth,style);
        if(row){maxHeight=Math.max(maxHeight,childHeight-contentY);flexCursorX+=itemWidth+gap;}
        else flexCursorY=childHeight+gap;
      }
      cursorY=row?contentY+maxHeight:flexCursorY-(items.length?gap:0);
    }else{
      for (const child of element.childNodes) {
        if (child.nodeType===3) { inlineNodes.push(child); continue; }
        if (child.nodeType!==1) continue;
        const childStyle=this.computeStyle(child,style);
        if (childStyle.display==="none") continue;
        if (childStyle.display==="block" || BLOCK_TAGS.has(child.localName)) {
          flushInline();
          cursorY=this.layoutBlock(child,contentX,cursorY,contentWidth,style);
        } else inlineNodes.push(child);
      }
      flushInline();
    }
    const naturalHeight=cursorY-contentY;
    const declaredHeight=style.height && style.height!=="auto" ? length(style.height,availableWidth,0,fontSize) : 0;
    const contentHeight=Math.max(naturalHeight,declaredHeight);
    boxCommand.height=contentHeight+padding[0]+padding[2]+borderWidth*2;
    return boxY+boxCommand.height+margin[2];
  }
  render(document,options={}) {
    this.rules=parseCSS(options.cssText || "");
    this.commands=[];
    const rect=this.canvas.getBoundingClientRect();
    const width=Math.max(1,Math.floor(rect.width || this.canvas.clientWidth || 800));
    const height=Math.max(1,Math.floor(rect.height || this.canvas.clientHeight || 600));
    const ratio=Math.min(2,Math.max(1,globalThis.devicePixelRatio || 1));
    this.canvas.width=Math.round(width*ratio);
    this.canvas.height=Math.round(height*ratio);
    this.context.setTransform(ratio,0,0,ratio,0,0);
    this.context.clearRect(0,0,width,height);
    this.context.fillStyle=options.background || "#fff";
    this.context.fillRect(0,0,width,height);
    const root=document.body || document.documentElement;
    if (root) this.layoutBlock(root,0,0,width,mergeStyle(null,{}));
    for (const command of this.commands) {
      if (command.type==="box") {
        if (command.background && command.background!=="transparent") {
          this.context.fillStyle=command.background;
          this.context.fillRect(command.x,command.y,command.width,command.height);
        }
        if (command.borderWidth>0 && command.borderColor!=="transparent") {
          this.context.strokeStyle=command.borderColor;
          this.context.lineWidth=command.borderWidth;
          this.context.strokeRect(command.x,command.y,command.width,command.height);
        }
      } else {
        this.context.font=command.font;
        this.context.fillStyle=command.color;
        this.context.textAlign="left";
        this.context.textBaseline="alphabetic";
        this.context.fillText(command.text,command.x,command.y);
      }
    }
    return {version:"0.2.0",width,height,commands:this.commands.length};
  }
}
