/* Zenith Chess Club — standalone practice mode, no point farming. */
(function(){
'use strict';
const E=window.ZenithChessEngine,$=id=>document.getElementById(id);
if(!E)return;
const glyph={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟︎','.':''};
const names={k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const levels=['Rookie','Club','Expert','Zenith'];
let history=[E.fen()],moves=[],chosen=-1,pending=null,last=null,player=1,level=3,local=false,thinking=false,worker=null,seq=0,claim='',hint='',open=false;
function current(){return history[history.length-1]}
function cancel(){seq++;worker?.terminate();worker=null;thinking=false}
function render(){const s=current(),status=E.status(history),finished=status.done||!!claim;
 $('zcStatus').textContent=claim||status.text+(thinking?' · Bot thinking…':'');
 $('zcOpponent').textContent=local?'Local two-player':levels[level-1]+' bot';
 $('zcUndo').disabled=history.length<2;$('zcDraw').hidden=!status.claim||finished||thinking;$('zcDraw').textContent='Claim draw · '+(status.claim||'');
 $('zcHint').disabled=thinking||finished||(!local&&s.t!==player);
 $('zcHintText').textContent=hint;
 const ms=finished||thinking||(!local&&s.t!==player)?[]:E.legal(s);
 const targets=new Set(ms.filter(m=>m[0]===chosen).map(m=>m[1]));
 const board=$('zcBoard');board.replaceChildren();
 for(let j=0;j<64;j++){const k=player===-1?63-j:j,i=(k>>3)*16+(k&7),p=s.b[i];const b=document.createElement('button');b.type='button';b.className='zc-square '+(((i>>4)+(i&7))%2?'dark':'light');
 if(last?.[0]===i||last?.[1]===i)b.classList.add('last');if(chosen===i)b.classList.add('selected');if(targets.has(i))b.classList.add(p==='.'?'target':'capture');if(p.toLowerCase()==='k'&&E.side(p)===s.t&&E.checked(s))b.classList.add('check');
 b.setAttribute('aria-label',E.sq(i)+(p==='.'?' empty':' '+(E.side(p)===1?'white ':'black ')+names[p.toLowerCase()]));b.dataset.square=i;
 const piece=document.createElement('span');piece.className='zc-piece '+(E.side(p)===1?'white':'black');piece.textContent=glyph[p];b.append(piece);
 if(j%8===0){const rank=document.createElement('small');rank.className='zc-rank';rank.textContent=E.sq(i)[1];b.append(rank)}if(j>=56){const file=document.createElement('small');file.className='zc-file';file.textContent=E.sq(i)[0];b.append(file)}
 b.addEventListener('click',()=>click(i));board.append(b)}
 const log=$('zcMoves');log.replaceChildren();for(let i=0;i<moves.length;i+=2){const row=document.createElement('div');const n=document.createElement('small');n.textContent=(i/2+1)+'.';const w=document.createElement('span');w.textContent=moves[i].san;const b=document.createElement('span');b.textContent=moves[i+1]?.san||'';row.append(n,w,b);log.append(row)}log.scrollTop=log.scrollHeight;
 $('zcPromotion').hidden=!pending;
}
function click(i){const s=current();if(thinking||pending||claim||E.status(history).done||(!local&&s.t!==player))return;hint='';if(E.side(s.b[i])===s.t){chosen=chosen===i?-1:i;render();return}const m=E.legal(s).filter(m=>m[0]===chosen&&m[1]===i);if(m.length>1){pending=m;render()}else if(m.length===1)play(m[0]);else{chosen=-1;render()}}
function play(m){const s=current(),legal=E.legal(s).find(x=>E.key(x)===E.key(m));if(!legal)return;moves.push({san:E.san(s,legal),move:legal});history.push(E.apply(s,legal));last=legal;chosen=-1;pending=null;hint='';render();maybeBot()}
function maybeBot(){if(!open||local||claim||E.status(history).done||current().t===player)return;
 const state=current(),id=++seq;thinking=true;render();
 const finish=m=>{if(id!==seq||!open)return;worker?.terminate();worker=null;thinking=false;const fallback=E.legal(current())[0];if(m||fallback)play(m||fallback);else render()};
 try{worker=new Worker('zenith-chess-engine.js');worker.onmessage=e=>{if(e.data.id===id)finish(e.data.move)};worker.onerror=()=>finish(E.choose(state,Math.min(2,level)));worker.postMessage({id,state,level})}
 catch(e){setTimeout(()=>{if(id===seq&&open)finish(E.choose(state,Math.min(level,2)))},40)}
}
function restart(){cancel();level=Number($('zcLevel').value)||3;local=$('zcMode').value==='local';player=$('zcColor').value==='black'?-1:$('zcColor').value==='random'?(Math.random()<.5?1:-1):1;history=[E.fen()];moves=[];chosen=-1;pending=null;last=null;claim='';hint='';render();maybeBot()}
function undo(){if(history.length<2)return;cancel();let n=1;if(!local&&history.length>2&&current().t===player)n=2;history.splice(-n);moves.splice(-n);chosen=-1;pending=null;last=moves.at(-1)?.move||null;claim='';hint='';render();maybeBot()}
function close(){if(!open)return;cancel();open=false;$('zenithChess').hidden=true;document.body.style.overflow='';$('zcLaunch').focus()}
function launch(){window.OrbitArcade?.close();open=true;$('zenithChess').hidden=false;document.body.style.overflow='hidden';restart();$('zcClose').focus()}
function bind(){if(!$('zcLaunch'))return;$('zcLaunch').addEventListener('click',launch);$('zcClose').addEventListener('click',close);$('zcNew').addEventListener('click',restart);$('zcUndo').addEventListener('click',undo);$('zcResign').addEventListener('click',()=>{if(E.status(history).done||claim)return;if(!confirm('Resign this game?'))return;cancel();claim=(local?(current().t===1?'White':'Black'):(player===1?'White':'Black'))+' resigned';chosen=-1;pending=null;render()});$('zcDraw').addEventListener('click',()=>{const s=E.status(history);if(s.claim&&!thinking){claim='Draw — '+s.claim;render()}});
 $('zcHint').addEventListener('click',()=>{if(thinking||claim||E.status(history).done)return;const state=current(),id=++seq;thinking=true;render();const finish=m=>{if(id!==seq||!open)return;worker?.terminate();worker=null;thinking=false;if(m){hint='Suggested: '+E.san(state,m);chosen=m[0]}render()};try{worker=new Worker('zenith-chess-engine.js');worker.onmessage=e=>{if(e.data.id===id)finish(e.data.move)};worker.onerror=()=>finish(E.choose(state,2));worker.postMessage({id,state,level:3})}catch(e){setTimeout(()=>finish(E.choose(state,2)),0)}});
 document.querySelectorAll('[data-zc-promo]').forEach(b=>b.addEventListener('click',()=>{const m=pending?.find(m=>m[2]===b.dataset.zcPromo);if(m)play(m)}));$('zcCancelPromotion').addEventListener('click',()=>{pending=null;render()});document.addEventListener('keydown',e=>{if(open&&e.key==='Escape'){e.preventDefault();close()}});$('zcMode').addEventListener('change',()=>{$('zcLevel').disabled=$('zcMode').value==='local'});
}
bind();window.ZenithChess={close};
})();
