function splitTopLevel(source, delimiter) {
  const parts=[]; let start=0, quote="", depth=0;
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(quote){if(c==="\\\\")i++;else if(c===quote)quote="";continue;}
    if(c==="'"||c==='"'){quote=c;continue;}
    if(c==="("||c==="[")depth++;
    else if(c===")"||c==="]")depth=Math.max(0,depth-1);
    else if(c===delimiter&&depth===0){parts.push(source.slice(start,i));start=i+1;}
  }
  parts.push(source.slice(start));return parts;
}
export function parseDeclarations(source) {
  const declarations={};
  for(const piece of splitTopLevel(String(source),";")){
    const pair=splitTopLevel(piece,":");
    if(pair.length<2)continue;
    const property=pair.shift().trim().toLowerCase();
    const value=pair.join(":").trim();
    if(property&&value)declarations[property]=value;
  }
  return declarations;
}
function selectorSpecificity(selector) {
  const ids=(selector.match(/#[\\w-]+/g)||[]).length;
  const classes=(selector.match(/\\.[\\w-]+|\\[[^\\]]+\\]|:(?!:)[\\w-]+(?:\\([^)]*\\))?/g)||[]).length;
  const tags=(selector.replace(/#[\\w-]+|\\.[\\w-]+|\\[[^\\]]+\\]|:(?!:)[\\w-]+(?:\\([^)]*\\))?/g," ").match(/(?:^|\\s|>)\\s*[a-zA-Z][\\w-]*/g)||[]).length;
  return ids*100+classes*10+tags;
}
export function tokenizeSelector(selector) {
  const source=String(selector).trim();const parts=[];let token="",quote="",brackets=0,relation=null;
  const push=()=>{const value=token.trim();if(value){parts.push({compound:value,relationToPrevious:parts.length?(relation||"descendant"):null});token="";relation=null;}};
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(quote){token+=c;if(c==="\\\\")token+=source[++i]||"";else if(c===quote)quote="";continue;}
    if(c==="'"||c==='"'){quote=c;token+=c;continue;}
    if(c==="["||c==="(")brackets++;
    if(c==="]"||c===")")brackets=Math.max(0,brackets-1);
    if(!brackets&&c===">"){push();relation="child";continue;}
    if(!brackets&&/\\s/.test(c)){push();continue;}
    token+=c;
  }
  push();return parts;
}
function matchCompound(element,compound){
  if(!element||element.nodeType!==1)return false;
  let rest=compound;
  const tag=rest.match(/^[a-zA-Z][\\w-]*/);
  if(tag){if(element.localName!==tag[0].toLowerCase())return false;rest=rest.slice(tag[0].length);}
  else if(rest.startsWith("*"))rest=rest.slice(1);
  for(const m of rest.matchAll(/#([\\w-]+)/g))if(element.id!==m[1])return false;
  const classes=element.className.split(/\\s+/).filter(Boolean);
  for(const m of rest.matchAll(/\\.([\\w-]+)/g))if(!classes.includes(m[1]))return false;
  for(const m of rest.matchAll(/\\[\\s*([\\w-]+)(?:\\s*([~|^$*]?=)\\s*(?:"([^"]*)"|'([^']*)'|([^\\]\\s]+)))?\\s*\\]/g)){
    const actual=element.getAttribute(m[1]);if(actual===null)return false;
    const expected=m[3]??m[4]??m[5];
    if(expected!==undefined){
      const value=actual;
      if(m[2]==="="&&value!==expected)return false;
      if(m[2]==="~="&&!value.split(/\\s+/).includes(expected))return false;
      if(m[2]==="|="&&value!==expected&&!value.startsWith(expected+"-"))return false;
      if(m[2]==="^="&&!value.startsWith(expected))return false;
      if(m[2]==="$="&&!value.endsWith(expected))return false;
      if(m[2]==="*="&&!value.includes(expected))return false;
    }
  }
  for(const m of rest.matchAll(/:(first-child|last-child|only-child|nth-child\\(([^)]+)\\)|not\\(([^)]+)\\))/g)){
    const siblings=element.parentElement?.children||[];const index=siblings.indexOf(element)+1;
    if(m[1]==="first-child"&&index!==1)return false;
    if(m[1]==="last-child"&&index!==siblings.length)return false;
    if(m[1]==="only-child"&&siblings.length!==1)return false;
    if(m[2]){
      const n=m[2].trim();if(n==="odd"&&index%2!==1)return false;if(n==="even"&&index%2!==0)return false;
      if(/^\\d+$/.test(n)&&index!==Number(n))return false;
    }
    if(m[3]&&matchCompound(element,m[3]))return false;
  }
  return true;
}
export function matchesSelector(element,selectorOrParts){
  const parts=Array.isArray(selectorOrParts)?selectorOrParts:tokenizeSelector(selectorOrParts);
  if(!parts.length)return false;
  const matchAt=(current,index)=>{
    if(!matchCompound(current,parts[index].compound))return false;
    if(index===0)return true;
    if(parts[index].relationToPrevious==="child")return matchAt(current.parentElement,index-1);
    let ancestor=current.parentElement;
    while(ancestor){if(matchAt(ancestor,index-1))return true;ancestor=ancestor.parentElement;}
    return false;
  };
  return matchAt(element,parts.length-1);
}
function splitSelectors(source){return splitTopLevel(source,",").map(s=>s.trim()).filter(Boolean);}
export function parseCSS(source){
  const css=String(source||"").replace(/\\/\\*[\\s\\S]*?\\*\\//g,"");
  const rules=[];let i=0,order=0;
  while(i<css.length){
    while(/\\s/.test(css[i]||""))i++;
    const open=css.indexOf("{",i);if(open<0)break;
    const selectorText=css.slice(i,open).trim();let depth=1,j=open+1,quote="";
    for(;j<css.length&&depth;j++){
      const c=css[j];
      if(quote){if(c==="\\\\")j++;else if(c===quote)quote="";continue;}
      if(c==="'"||c==='"'){quote=c;continue;}
      if(c==="{")depth++;else if(c==="}")depth--;
    }
    const body=css.slice(open+1,depth===0?j-1:j);
    i=j;
    if(!selectorText||selectorText.startsWith("@"))continue;
    const declarations=parseDeclarations(body);
    for(const selector of splitSelectors(selectorText)){
      rules.push({selector,parts:tokenizeSelector(selector),specificity:selectorSpecificity(selector),declarations,order:order++});
    }
  }
  return rules;
}
