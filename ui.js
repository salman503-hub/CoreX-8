const $=id=>document.getElementById(id), hex=(n,w=2)=>n.toString(16).padStart(w,'0').toUpperCase(),bits=n=>n.toString(2).padStart(8,'0');
const phases=['Fetch','Decode','Execute'];
let s,timer,log=[],dirty=false;
for(const name in demos)$('demo').add(new Option(name,name));
for(let i=0;i<256;i+=16)$('page').add(new Option(i+' – '+(i+15),i));
function paint(){
 const p=s.t?(s.t-1)%3:-1,op=ops[s.ir>>8];
 $('status').textContent=dirty?'Edited':s.stop||(timer?'Running':s.t?'Paused':'Ready');
 $('run').textContent=timer?'Ⅱ Pause':'▶ Run';
 $('count').textContent=s.t+' phases  /  '+Math.floor(s.t/3)+' instructions';
 $('stages').innerHTML=phases.map((v,i)=>'<div class="stage '+(p===i?'lit':'')+'">'+(i+1)+' · '+v+'</div>').join('');
 $('msg').textContent=s.msg;
 const units=[
 ['PC','Next address',s.pc,'0x'+hex(s.pc)],['ROM','Program',s.rom.length,'words'],['IR','Instruction','0x'+hex(s.ir,4),s.t?'at '+s.at:'empty'],
 ['A','Accumulator',s.a,bits(s.a)],['CU','Control',p<1?'—':op,'decoder'],['B','Operand',s.b,bits(s.b)],
 ['Flags','Status','Z'+s.z+' C'+s.c,'zero / carry'],['ALU','Operation',p>=1&&ops.indexOf(op)>=3&&ops.indexOf(op)<=8?op:'—','8-bit'],['RAM','Last byte',s.mem===null?'—':s.ram[s.mem],s.mem===null?'idle':'addr '+s.mem]];
 $('board').innerHTML=units.map(([key,title,v,sub])=>'<div class="unit '+(s.active.includes(key)?'lit':'')+'"><small>'+key+' · '+title+'</small><b>'+v+'</b><small>'+sub+'</small></div>').join('');
 $('out').textContent=s.out.length?s.out.join('   '):'—';$('out').scrollLeft=$('out').scrollWidth;
 $('access').textContent=s.mem===null?'No reads or writes yet':'RAM['+s.mem+'] = '+s.ram[s.mem];
 $('ram').innerHTML=Array.from({length:16},(_,k)=>{const i=+$('page').value+k;return '<div class="'+(s.mem===i?'lit':'')+'"><small>'+i+'</small>'+s.ram[i]+'</div>'}).join('');
 const r=$('rom');r.querySelector('.lit')?.classList.remove('lit');
 const row=r.children[s.at];row.className='lit';r.scrollTop=Math.max(0,row.offsetTop-r.firstChild.offsetTop-70);
}
function pause(){clearInterval(timer);timer=null}
function loadProgram(){
 pause();
 try{s=machine(assemble($('src').value))}
 catch(e){dirty=true;paint();$('error').textContent=e.message+' • Display retains previous build.';return false}
 dirty=false;$('error').textContent='';log=[];$('trace').textContent='';$('page').value='0';
 $('rom').replaceChildren(...s.rom.map(({code,word},i)=>{const d=document.createElement('div');d.textContent=hex(i)+'  '+hex(word,4)+'  '+code;return d}));
 paint();return true;
}
function advance(){
 if(dirty&&!loadProgram())return;
 if(s.stop){pause();paint();return}
 tick(s);
 if(s.active.includes('RAM'))$('page').value=String(s.mem&240);
 const phase=s.stop==='Fault'?'Fault':phases[(s.t-1)%3];
 const d=document.createElement('div');d.textContent='#'+s.t+'  '+phase+'  ·  '+s.msg;
 $('trace').prepend(d);if($('trace').children.length>200)$('trace').lastChild.remove();
 log.unshift([s.t,phase,s.pc,s.ir,s.a,s.b,s.z,s.c,'"'+s.msg+'"'].join(','));log.length=Math.min(log.length,200);
 if(s.stop||s.t%3000===0)pause();paint();
}
function start(){pause();timer=setInterval(advance,+$('speed').value);paint()}
$('run').onclick=()=>{if(timer){pause();paint()}else if((!dirty||loadProgram())&&!s.stop)start()};
$('step').onclick=()=>{pause();advance()};
$('next').onclick=()=>{pause();do{advance()}while(!dirty&&!s.stop&&s.phase)};
$('speed').onchange=()=>{if(timer)start()};
$('page').onchange=paint;
$('reset').onclick=$('load').onclick=loadProgram;
$('src').oninput=()=>{pause();dirty=true;paint();$('error').textContent='Next step rebuilds and clears state.'};
function save(name,data){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('save').onclick=()=>save('program.asm',$('src').value);
$('exportLog').onclick=()=>save('trace.csv','Tick,Phase,PC,IR,A,B,Z,C,Action\n'+log.slice().reverse().join('\n'));
$('demo').onchange=()=>{$('src').value=demos[$('demo').value];loadProgram()};
$('demo').onchange();
