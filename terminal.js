(function () {
  "use strict";
  const style = document.createElement("style");
  style.textContent = ".cmd-root{height:100%;margin:-22px;background:#0c0c0c;color:#ccc;font:16px/1.25 'MS Gothic','BIZ UDGothic','Osaka-Mono',Consolas,monospace;display:flex;flex-direction:column;min-height:0}.cmd-output{flex:1;min-height:0;overflow:auto;padding:8px 12px;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}.cmd-line{display:flex;align-items:baseline;min-height:1.25em;white-space:pre;gap:0}.cmd-prompt{flex:none;color:inherit}.cmd-input{flex:1;min-width:1ch;border:0;outline:0;background:transparent;color:inherit;font:inherit;caret-color:#ccc;padding:0;line-height:inherit}.cmd-input::selection,.cmd-root ::selection{background:#264f78}.cmd-output .cmd-row{white-space:pre-wrap;overflow-wrap:anywhere}.cmd-output .cmd-row[data-level='error']{color:#ccc}@media(max-width:560px){.cmd-root{font-size:14px}.cmd-output{padding:7px 8px}}";
  document.head.appendChild(style);
  const $ = id => document.getElementById(id);
  const files = new Map([
    ["C:\\Users\\User\\Documents\\メモ.txt","Handows の仮想ファイルです。\r\nTerminal と Explorer は同じ仮想ファイルシステムを参照します。"],
    ["C:\\Users\\User\\Desktop\\README.txt","Handows Desktop\r\nブラウザー上で動作する仮想OSです。"]
  ]);
  const aliases = {
    "C:\\":"ローカル ディスク (C:)",
    "C:\\Users\\User":"C:/Users/User",
    "C:\\Users\\User\\Documents":"ドキュメント",
    "C:\\Users\\User\\Desktop":"デスクトップ",
    "C:\\Users\\User\\Downloads":"ダウンロード",
    "C:\\Windows":"C:/Windows",
    "C:\\Windows\\System32":"C:/Windows/System32",
    "C:\\Program Files":"C:/Program Files",
    "C:\\Program Files (x86)":"C:/Program Files (x86)"
  };
  const env = {USERNAME:"User",USERPROFILE:"C:\\Users\\User",OS:"Handows",HOMEDRIVE:"C:",HOMEPATH:"\\Users\\User"};
  let cwd="C:\\Users\\User\\Documents",history=[],historyIndex=0,draft="",errorLevel=0;
  let output,input,prompt;
  function norm(p){const parts=String(p).replace(/\//g,"\\").split("\\").filter(Boolean);if(parts[0]&&/^[a-z]:$/i.test(parts[0]))parts.shift();const clean=[];parts.forEach(x=>{if(x===".")return;if(x==="..")clean.pop();else clean.push(x)});return "C:\\"+clean.join("\\")}
  function resolve(p){p=String(p||"");return /^[a-z]:\\/i.test(p)?norm(p):p.startsWith("\\")?norm(p):norm(cwd+"\\"+p)}
  function dataKey(path){
    if(Object.prototype.hasOwnProperty.call(aliases,path))return aliases[path];
    const parent=path.slice(0,path.lastIndexOf("\\")),name=path.slice(path.lastIndexOf("\\")+1);
    const key=dataKey(parent||"C:\\"),list=(window.explorerData||{})[key]||[];
    const found=list.find(x=>x.name.toLowerCase()===name.toLowerCase());
    return found&&found.path?found.path:path;
  }
  function existsDir(path){return !!(window.explorerData&&Object.prototype.hasOwnProperty.call(window.explorerData,dataKey(path)))}
  function children(path){return (window.explorerData&&window.explorerData[dataKey(path)])||[]}
  function fileExists(path){const parent=path.slice(0,path.lastIndexOf("\\")),name=path.slice(path.lastIndexOf("\\")+1);return children(parent).some(x=>x.name.toLowerCase()===name.toLowerCase()&&x.type!=="folder"&&x.type!=="drive")||files.has(path)}
  function line(text,level){const row=document.createElement("div");row.className="cmd-row";row.textContent=String(text);if(level)row.dataset.level=level;output.appendChild(row);while(output.children.length>2000)output.removeChild(output.firstChild);output.scrollTop=output.scrollHeight}
  function refresh(){prompt.textContent=cwd+">"}
  function parse(raw){const tokens=[];let token="",quoted=false,active=false;for(let i=0;i<raw.length;i++){const c=raw[i];if(c==='"'){quoted=!quoted;active=true;continue}if(!quoted&&(c===" "||c==="\t")){if(active){tokens.push(token);token="";active=false}continue}token+=c;active=true}if(active)tokens.push(token);return {argv:tokens.map(t=>t.replace(/%%/g,"\u0000").replace(/%([A-Za-z_][A-Za-z0-9_]*)%/g,(m,n)=>Object.prototype.hasOwnProperty.call(env,n.toUpperCase())?env[n.toUpperCase()]:"%"+n+"%").replace(/\u0000/g,"%")),unsupported:/[|>&]/.test(raw)}}
  function help(name){const docs={md:"新しいディレクトリを作成します。",mkdir:"新しいディレクトリを作成します。",rd:"ディレクトリを削除します。",rmdir:"ディレクトリを削除します。",del:"ファイルを削除します。",erase:"ファイルを削除します。",ren:"ファイルまたはディレクトリの名前を変更します。",rename:"ファイルまたはディレクトリの名前を変更します。",copy:"テキスト ファイルをコピーします。",move:"項目を移動します。",tree:"ディレクトリ構造を表示します。",date:"日付を表示します。",time:"時刻を表示します。",set:"環境変数を表示または設定します。",whoami:"現在のユーザーを表示します。",hostname:"コンピューター名を表示します。",help:"コマンドの一覧または個別ヘルプを表示します。",cls:"画面を消去します。",echo:"メッセージを表示します。",ver:"Handows のバージョンを表示します。",cd:"現在のディレクトリを表示または変更します。",chdir:"現在のディレクトリを表示または変更します。",dir:"ディレクトリ内のファイルとサブディレクトリを表示します。",type:"テキスト ファイルの内容を表示します。"};if(name){line(name.toUpperCase()+" - "+(docs[name.toLowerCase()]||"ヘルプはありません。"));return}line("使用可能なコマンド:");line("HELP       コマンドのヘルプを表示します。");line("CLS        画面を消去します。");line("ECHO       メッセージを表示します。");line("VER        Handows のバージョンを表示します。");line("CD/CHDIR   現在のディレクトリを変更します。");line("DIR        ディレクトリ内の項目を表示します。");line("TYPE       テキスト ファイルの内容を表示します。");line("MD/MKDIR   ディレクトリを作成します。");line("RD/RMDIR   ディレクトリを削除します。");line("DEL        ファイルを削除します。");line("REN        名前を変更します。");line("COPY       テキスト ファイルをコピーします。");line("MOVE       項目を移動します。");line("TREE       ディレクトリ構造を表示します。");line("DATE/TIME  日付と時刻を表示します。");line("SET        環境変数を設定します。");line("EDIT       BAT ファイルを作成・編集します。")}

  function parentPath(path){return path.slice(0,path.lastIndexOf("\\"))||"C:\\"}
  function leafName(path){return path.slice(path.lastIndexOf("\\")+1)}
  function findItem(path){const parent=parentPath(path),name=leafName(path);return children(parent).find(x=>x.name.toLowerCase()===name.toLowerCase())}
  function uniqueName(parent,name){const list=children(parent);if(!list.some(x=>x.name.toLowerCase()===name.toLowerCase()))return name;const dot=name.lastIndexOf("."),base=dot>0?name.slice(0,dot):name,ext=dot>0?name.slice(dot):"";let n=2;while(list.some(x=>x.name.toLowerCase()===(base+" ("+n+")"+ext).toLowerCase()))n++;return base+" ("+n+")"+ext}
  function addFile(path,content){const parent=parentPath(path),name=leafName(path);if(!existsDir(parent))return false;const list=window.explorerData[dataKey(parent)]||(window.explorerData[dataKey(parent)]=[]);if(list.some(x=>x.name.toLowerCase()===name.toLowerCase()))return false;list.push({name,type:"file",icon:"📄",size:Math.max(1,Math.ceil(new Blob([content]).size/1024))+" KB"});files.set(path,content);return true}
  function removeTree(path){const item=findItem(path);if(!item)return false;if(item.type==="folder"){const key=dataKey(path);(window.explorerData[key]||[]).slice().forEach(x=>removeTree(resolve(path+"\\"+x.name)));delete window.explorerData[key]}else files.delete(path);const list=window.explorerData[dataKey(parentPath(path))]||[];const i=list.indexOf(item);if(i>=0)list.splice(i,1);return true}
  function moveItem(from,to){const item=findItem(from);if(!item||item.type==="folder")return false;const dest=existsDir(to)?to:parentPath(to),name=existsDir(to)?item.name:leafName(to),destList=window.explorerData[dataKey(dest)];if(!destList||destList.some(x=>x.name.toLowerCase()===name.toLowerCase()))return false;const oldParent=window.explorerData[dataKey(parentPath(from))]||[],i=oldParent.indexOf(item);if(i<0)return false;oldParent.splice(i,1);item.name=name;if(item.type==="folder")item.path=dest.replace(/\\/g,"/")+"/"+name;destList.push(item);if(files.has(from)){const content=files.get(from);files.delete(from);files.set(resolve(dest+"\\"+name),content)}return true}
  function tree(path,prefix){const list=children(path).slice().sort((a,b)=>a.name.localeCompare(b.name,"ja"));list.forEach((x,i)=>{const last=i===list.length-1;line(prefix+(last?"└── ":"├── ")+x.name);if(x.type==="folder")tree(resolve(path+"\\"+x.name),prefix+(last?"    ":"│   "))})}


  function saveVirtualFile(path,content){
    const parent=parentPath(path),name=leafName(path);
    if(!existsDir(parent))return false;
    const list=window.explorerData[dataKey(parent)]||(window.explorerData[dataKey(parent)]=[]);
    let item=list.find(x=>x.name.toLowerCase()===name.toLowerCase());
    if(item&&item.type==="folder")return false;
    if(!item){item={name,type:"file",icon:"📄",size:"1 KB"};list.push(item)}
    item.size=Math.max(1,Math.ceil(new Blob([content]).size/1024))+" KB";
    files.set(path,String(content));return true;
  }
  async function editBatch(path){
    const wrap=document.createElement("div");
    wrap.style.cssText="position:absolute;inset:0;z-index:5;background:#202020;display:flex;flex-direction:column;padding:10px;gap:8px;color:#fff";
    const bar=document.createElement("div");bar.textContent="BAT エディター: "+leafName(path);
    const area=document.createElement("textarea");area.spellcheck=false;area.value=files.get(path)||"";
    area.style.cssText="flex:1;min-height:0;resize:none;background:#0c0c0c;color:#ddd;border:1px solid #555;padding:10px;font:14px/1.5 Consolas,monospace";
    const actions=document.createElement("div");actions.style.cssText="display:flex;gap:8px";
    const button=(label,fn)=>{const b=document.createElement("button");b.textContent=label;b.style.cssText="background:#0878c9;color:white;border:0;padding:8px 14px";b.onclick=fn;actions.append(b)};
    button("保存",()=>{if(saveVirtualFile(path,area.value)){line("保存しました: "+path);wrap.remove()}else line("保存できません。","error")});
    button("保存して実行",async()=>{if(!saveVirtualFile(path,area.value)){line("保存できません。","error");return}wrap.remove();await runBatch(path)});
    button("キャンセル",()=>wrap.remove());
    wrap.append(bar,area,actions);output.parentElement.append(wrap);area.focus();
  }
  function expandBatch(text,local){
    return String(text).replace(/%([A-Za-z_][A-Za-z0-9_]*)%/g,(_,n)=>local[n.toUpperCase()]??env[n.toUpperCase()]??("%"+n+"%"));
  }
  let batchDepth=0;
  async function runBatch(path){
    if(batchDepth>=8){line("BAT: 呼び出し階層の上限に達しました。","error");errorLevel=1;return}
    const source=files.get(path);
    if(source===undefined){line("バッチ ファイルが見つかりません: "+path,"error");errorLevel=1;return}
    const rows=source.replace(/^\uFEFF/,"").split(/\r?\n/),labels=new Map(),local=Object.create(null);
    rows.forEach((v,i)=>{const m=v.trim().match(/^:([^\s]+)\s*$/);if(m)labels.set(m[1].toUpperCase(),i)});
    let pc=0,steps=0,echoOff=false;batchDepth++;
    try{
      while(pc<rows.length){
        if(++steps>5000){line("BAT: 実行命令数の上限（5000）に達しました。","error");errorLevel=1;break}
        let raw=rows[pc++].trim();if(!raw||raw.startsWith("::")||/^REM(?:\s|$)/i.test(raw))continue;
        if(raw.startsWith("@"))raw=raw.slice(1).trim();
        if(/^:[^\s]+/.test(raw))continue;
        raw=expandBatch(raw,local);
        if(!echoOff&&!/^ECHO\s+(ON|OFF)$/i.test(raw))line(raw);
        if(/^ECHO\s+OFF$/i.test(raw)){echoOff=true;continue}
        if(/^ECHO\s+ON$/i.test(raw)){echoOff=false;continue}
        if(/^ECHO(?:\s+(.*))?$/i.test(raw)){const msg=raw.replace(/^ECHO(?:\s+)?/i,"");line(msg==="."?"":msg);errorLevel=0;continue}
        if(/^SET\s+\/P\s+/i.test(raw)){
          const spec=raw.replace(/^SET\s+\/P\s+/i,""),eq=spec.indexOf("="),key=(eq<0?spec:spec.slice(0,eq)).trim().replace(/^"|"$/g,"").toUpperCase(),msg=eq<0?"入力してください: ":spec.slice(eq+1).replace(/^"|"$/g,"");
          const value=window.prompt(msg);if(value!==null)local[key]=value;continue;
        }
        if(/^SET\s+/i.test(raw)){const spec=raw.replace(/^SET\s+/i,"").replace(/^"|"$/g,""),eq=spec.indexOf("=");if(eq>=0){const key=spec.slice(0,eq).trim().toUpperCase(),value=spec.slice(eq+1);if(value==="")delete local[key];else local[key]=value}else Object.keys({...env,...local}).sort().forEach(k=>line(k+"="+(local[k]??env[k])));errorLevel=0;continue}
        if(/^IF\s+/i.test(raw)){
          const cond=raw.replace(/^IF\s+/i,"");let ok=false,body="",m=cond.match(/^(NOT\s+)?EXIST\s+(.+?)\s+(.+)$/i);
          if(m){const target=resolve(m[2].replace(/^"|"$/g,""));ok=fileExists(target)||existsDir(target);if(m[1])ok=!ok;body=m[3]}
          else if((m=cond.match(/^(NOT\s+)?ERRORLEVEL\s+(\d+)\s+(.+)$/i))){ok=errorLevel>=Number(m[2]);if(m[1])ok=!ok;body=m[3]}
          else if((m=cond.match(/^(NOT\s+)?("?[^=]+?"?)\s*==\s*("?[^=]*?"?)\s+(.+)$/i))){ok=m[2].replace(/^"|"$/g,"").toLowerCase()===m[3].replace(/^"|"$/g,"").toLowerCase();if(m[1])ok=!ok;body=m[4]}
          if(ok)rows.splice(pc,0,body);continue;
        }
        if(/^GOTO\s+/i.test(raw)){const label=raw.replace(/^GOTO\s+/i,"").replace(/^:/,"").trim().toUpperCase();if(label==="EOF")break;if(!labels.has(label)){line("ラベルが見つかりません: "+label,"error");errorLevel=1;break}pc=labels.get(label)+1;continue}
        if(/^PAUSE(?:\s+(.*))?$/i.test(raw)){window.prompt(raw.replace(/^PAUSE\s*/i,"")||"続行するには Enter キーを押してください。");continue}
        if(/^TITLE\s+/i.test(raw)){const title=raw.replace(/^TITLE\s+/i,""),active=output.closest(".app-window")?.querySelector(".window-title strong");if(active)active.textContent=title;continue}
        if(/^EXIT(?:\s+\/B)?/i.test(raw))break;
        if(/^CALL\s+/i.test(raw)){const target=resolve(raw.replace(/^CALL\s+/i,"").replace(/^"|"$/g,""));if(/\.bat$/i.test(target))await runBatch(target);else{line("CALL は BAT ファイルのみ対応しています。","error");errorLevel=1}continue}
        await run(raw);
      }
    }finally{batchDepth--}
  }

  async function run(raw){
    const p=parse(raw),a=p.argv,cmd=(a.shift()||"").toLowerCase();
    if(!cmd){errorLevel=0;return}
    if(/\.bat$/i.test(cmd)){await runBatch(resolve(cmd));return}
    if(p.unsupported){line("この環境ではパイプ・リダイレクトは使用できません。","error");errorLevel=1;return}
    switch(cmd){
      case "help":help(a[0]);errorLevel=0;break;
      case "edit":{if(!a.length){line("使用法: EDIT [ファイル名]","error");errorLevel=1;break}const path=resolve(a.join(" "));if(!/\.bat$/i.test(path)){line("EDIT は .bat ファイル専用です。","error");errorLevel=1;break}editBatch(path);errorLevel=0;break;}
      case "cls":output.replaceChildren();errorLevel=0;break;
      case "echo":line(a.join(" "));errorLevel=0;break;
      case "ver":line("Handows [Version 10.0.22631.1]");errorLevel=0;break;
      case "cd":case "chdir":{
        if(!a.length){line(cwd);errorLevel=0;break}
        if(a[0].toLowerCase()==="/d")a.shift();
        const next=resolve(a.join(" "));
        if(existsDir(next)){cwd=next;refresh();errorLevel=0}else{line("指定されたパスが見つかりません。","error");errorLevel=1}
        break;
      }
      case "dir":{
        const arg=a.find(x=>!/^\/[a-z]{1,2}$/i.test(x))||".",target=resolve(arg);
        if(!existsDir(target)){line("指定されたパスが見つかりません。","error");errorLevel=1;break}
        const list=children(target).slice().sort((x,y)=>(x.type==="folder"?0:1)-(y.type==="folder"?0:1)||x.name.localeCompare(y.name,"ja"));
        if(a.some(x=>x.toLowerCase()==="/b"))list.forEach(x=>line(x.name));
        else{line(" ドライブ C のボリューム ラベルは Handows です");line(" ボリューム シリアル番号は 1A2B-3C4D です");line("");line(" "+target+" のディレクトリ");line("");list.forEach(x=>line("2026/12/21  09:00    "+(x.type==="folder"?"<DIR>":"       "+(x.size||""))+"    "+x.name));line("               "+list.filter(x=>x.type!=="folder").length+" 個のファイル");line("               "+list.filter(x=>x.type==="folder").length+" 個のディレクトリ")}
        errorLevel=0;break;
      }
      case "type":{
        if(!a.length){line("ファイル名を指定してください。","error");errorLevel=1;break}
        const path=resolve(a.join(" "));
        if(!fileExists(path)){line("指定されたファイルが見つかりません。","error");errorLevel=1;break}
        if(!files.has(path)){line("このファイルはテキスト形式ではありません。","error");errorLevel=1;break}
        files.get(path).split(/\r?\n/).forEach(x=>line(x));errorLevel=0;break;
      }

      case "md":case "mkdir":{
        if(!a.length){line("ディレクトリ名を指定してください。","error");errorLevel=1;break}
        const path=resolve(a.join(" ")),parent=parentPath(path),name=leafName(path);
        if(!existsDir(parent)){line("親ディレクトリが見つかりません。","error");errorLevel=1;break}
        if(findItem(path)){line("サブディレクトリまたはファイルは既に存在します。","error");errorLevel=1;break}
        const list=window.explorerData[dataKey(parent)]||(window.explorerData[dataKey(parent)]=[]);
        list.push({name,type:"folder",icon:"📁",path:dataKey(parent)+"/"+name});window.explorerData[dataKey(path)]=[];errorLevel=0;break;
      }
      case "rd":case "rmdir":{
        const path=resolve(a.filter(x=>!x.startsWith("/")).join(" "));
        if(!a.length||!findItem(path)||findItem(path).type!=="folder"){line("指定されたディレクトリが見つかりません。","error");errorLevel=1;break}
        if(children(path).length&&!a.some(x=>x.toLowerCase()==="/s")){line("ディレクトリが空ではありません。/s を指定すると内容も削除します。","error");errorLevel=1;break}
        removeTree(path);errorLevel=0;break;
      }
      case "del":case "erase":{
        if(!a.length){line("削除するファイル名を指定してください。","error");errorLevel=1;break}
        const path=resolve(a.join(" ")),item=findItem(path);
        if(!item||item.type==="folder"){line("指定されたファイルが見つかりません。","error");errorLevel=1;break}
        removeTree(path);errorLevel=0;break;
      }
      case "ren":case "rename":{
        if(a.length<2){line("使用法: REN [パス] [新しい名前]","error");errorLevel=1;break}
        const from=resolve(a.slice(0,-1).join(" ")),to=resolve(parentPath(from)+"\\"+a[a.length-1]);
        if(!moveItem(from,to)){line("名前を変更できません。","error");errorLevel=1}else errorLevel=0;break;
      }
      case "copy":{
        if(a.length<2){line("使用法: COPY [元ファイル] [コピー先]","error");errorLevel=1;break}
        const from=resolve(a[0]),to=resolve(a[1]),item=findItem(from),content=files.get(from);
        if(!item||item.type==="folder"||content===undefined){line("コピー元のテキスト ファイルが見つかりません。","error");errorLevel=1;break}
        const target=existsDir(to)?resolve(to+"\\"+item.name):to;
        if(!addFile(target,content)){line("コピー先に作成できません。","error");errorLevel=1}else{line("        1 個のファイルをコピーしました。");errorLevel=0}break;
      }
      case "move":{
        if(a.length<2){line("使用法: MOVE [元] [移動先]","error");errorLevel=1;break}
        if(!moveItem(resolve(a[0]),resolve(a[1]))){line("移動できません。移動先または元の項目を確認してください。","error");errorLevel=1}else{line("        1 個の項目を移動しました。");errorLevel=0}break;
      }
      case "tree":{
        const path=resolve(a[0]||".");if(!existsDir(path)){line("指定されたパスが見つかりません。","error");errorLevel=1;break}
        line(path);tree(path,"");errorLevel=0;break;
      }
      case "date":line(new Date().toLocaleDateString("ja-JP"));errorLevel=0;break;
      case "time":line(new Date().toLocaleTimeString("ja-JP"));errorLevel=0;break;
      case "whoami":line("handows\\user");errorLevel=0;break;
      case "hostname":line("HANDOWS-PC");errorLevel=0;break;
      case "set":{
        if(!a.length){Object.keys(env).sort().forEach(k=>line(k+"="+env[k]));errorLevel=0;break}
        const pair=a.join(" ").match(/^([^=]+)=(.*)$/);if(!pair){line("使用法: SET [変数名=[値]]","error");errorLevel=1;break}
        const key=pair[1].trim().toUpperCase();if(pair[2]==="")delete env[key];else env[key]=pair[2];errorLevel=0;break;
      }
      case "prompt":prompt.textContent=a.length?a.join(" ")+" ":"$P$G";if(!a.length)refresh();errorLevel=0;break;
      case "path":line("PATH="+(env.PATH||""));errorLevel=0;break;
      case "exit":line("Terminal を閉じるにはウィンドウの × を使用してください。");errorLevel=0;break;
      default:line("'"+cmd+"' は、内部コマンドまたは外部コマンド、操作可能なプログラムまたはバッチ ファイルとして認識されていません。","error");errorLevel=1;
    }
  }
  function complete(){const value=input.value,pos=input.selectionStart,left=value.slice(0,pos),token=left.split(/[\s"]+/).pop();if(!token)return;const candidates=[];if(!left.includes(" ")){["help","cls","echo","ver","cd","dir","type","mkdir","md","rmdir","rd","del","ren","copy","move","tree","date","time","set","whoami","hostname","edit","exit"].forEach(n=>{if(n.startsWith(token.toLowerCase()))candidates.push(n)})}else{const base=resolve(token),parent=base.slice(0,base.lastIndexOf("\\")),partial=base.slice(base.lastIndexOf("\\")+1);children(parent).forEach(x=>{if(x.name.toLowerCase().startsWith(partial.toLowerCase()))candidates.push(x.name+(x.type==="folder"?"\\":""))})}if(candidates.length===1)input.setRangeText(candidates[0],pos-token.length,pos,"end");else if(candidates.length>1)line(candidates.join("    "))}
  function submit(){const raw=input.value;line(prompt.textContent+raw);input.value="";if(raw.trim()){history.push(raw);historyIndex=history.length;draft=""}run(raw).then(()=>{line("");refresh();input.focus()})}
  window.initTerminal=function(bodyOverride){
    const body=bodyOverride||$("windowBody");if(!body)return;body.replaceChildren();
    const root=document.createElement("div");root.className="cmd-root";output=document.createElement("div");output.className="cmd-output";output.setAttribute("role","log");output.setAttribute("aria-live","polite");
    const row=document.createElement("div");row.className="cmd-line";prompt=document.createElement("span");prompt.className="cmd-prompt";input=document.createElement("input");input.className="cmd-input";input.type="text";input.autocomplete="off";input.spellcheck=false;input.setAttribute("aria-label","コマンド入力");row.append(prompt,input);root.append(output,row);body.append(root);
    line("Microsoft Windows [Version 10.0.22631.1]");line("(c) Handows. All rights reserved.");line("");refresh();
    root.addEventListener("pointerdown",()=>input.focus());
    input.addEventListener("keydown",e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==="Enter"){e.preventDefault();submit()}else if(e.key==="ArrowUp"&&(input.selectionStart===0||!input.value)){e.preventDefault();if(historyIndex===history.length)draft=input.value;if(historyIndex>0){historyIndex--;input.value=history[historyIndex]||"";input.setSelectionRange(input.value.length,input.value.length)}}else if(e.key==="ArrowDown"&&(input.selectionStart===input.value.length||!input.value)){e.preventDefault();if(historyIndex<history.length){historyIndex++;input.value=historyIndex===history.length?draft:history[historyIndex]||"";input.setSelectionRange(input.value.length,input.value.length)}}else if(e.key==="Tab"){e.preventDefault();complete()}else if(e.key.toLowerCase()==="c"&&e.ctrlKey){e.preventDefault();line(prompt.textContent+input.value+"^C");input.value="";line("");refresh()}else if(e.key.toLowerCase()==="l"&&e.ctrlKey){e.preventDefault();output.replaceChildren()}else if(e.key==="Escape"){input.value=""}});
    input.focus();
  };
})();