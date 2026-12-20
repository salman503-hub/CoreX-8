// Instruction index is the high byte. Low byte holds an immediate or address.
const ops='NOP LDA LDB ADD SUB AND OR XOR NOT STA LDM JMP JZ JC OUT HLT'.split(' ');
const demos={
'01   Addition & memory':'LDA 5\nLDB 3\nADD\nSTA 16\nLDA 0\nLDM 16\nOUT\nHLT',
'02   Countdown loop':'LDA 5\nLDB 1\nagain: OUT\nSUB\nJZ done\nJMP again\ndone: OUT\nHLT',
'03   Unsigned overflow':'LDA 255\nLDB 1\nADD\nJC wrapped\nHLT\nwrapped: OUT\nHLT',
'04   Bit mask':'LDA 0b11001100\nLDB 0x0F\nAND\nOUT\nNOT\nOUT\nHLT'
};
function assemble(source){
 const labels=new Map(), rows=[];
 const fail=(line,msg)=>{throw Error('Line '+line+' • '+msg)};
 // First pass assigns addresses to labels, ignoring comments and blank lines.
 source.split('\n').forEach((raw,i)=>{
  let code=raw.split(';')[0].trim().toUpperCase(), line=i+1;
  code=code.replace(/^([A-Z_]\w*):\s*/,(_,name)=>{
   if(labels.has(name))fail(line,'Duplicate label '+name);
   labels.set(name,rows.length);return '';
  });
  if(code)rows.push({code,line});
 });
 if(!rows.length||rows.length>256)throw Error('Enter 1–256 instructions.');
 return rows.map(({code,line})=>{
  const [op,arg,...extra]=code.split(/\s+/), id=ops.indexOf(op);
  if(id<0)fail(line,'Unknown instruction '+op);
  const branch=id>=11&&id<=13, needs=branch||[1,2,9,10].includes(id);
  if(extra.length||needs!==Boolean(arg))fail(line,op+(needs?' needs one operand':' takes no operand'));
  const n=branch&&labels.has(arg)?labels.get(arg):!needs?0:/^(\d+|0X[\dA-F]+|0B[01]+)$/.test(arg)?Number(arg):NaN;
  if(!(n>=0&&n<=255))fail(line,'Use 0–255 or a valid branch label');
  if(branch&&n>=rows.length)fail(line,'Branch outside program');
  return {word:id*256+n,code,line};
 });
}
function machine(rom){
 return {rom,ram:new Uint8Array(256),a:0,b:0,z:0,c:0,pc:0,ir:0,at:0,t:0,out:[],phase:0,stop:'',msg:'Ready. Fetch the first instruction from ROM.',active:[],mem:null};
}
// One tick advances exactly one simulated phase.
function tick(s){
 if(s.stop)return;
 const mark=(msg,...active)=>{s.msg=msg;s.active=active};
 if(!s.phase){
  if(!s.rom[s.pc]){s.stop='Fault';mark('No instruction at '+s.pc+'. Add HLT.','PC');return}
  s.at=s.pc;s.ir=s.rom[s.pc].word;s.pc=(s.pc+1)&255;
  mark('ROM['+s.at+'] → IR. PC advances to '+s.pc+'.','PC','ROM','IR');
 }else{
  const op=ops[s.ir>>8], n=s.ir&255;
  if(s.phase===1)mark('Decode '+s.rom[s.at].code+' • opcode '+(s.ir>>8)+', low byte '+n+'.','IR','CU');
  else{
   const a=s.a,b=s.b;
   const alu=(value,expr)=>{
    s.a=value&255;s.z=+(s.a===0);s.c=+(value>255||value<0);
    mark(expr+' → A = '+s.a+'   •   Z = '+s.z+', C = '+s.c,'ALU','A','Flags',...(op==='NOT'?[]:['B']));
   };
   switch(op){
    case 'LDA':s.a=n;mark(n+' → A','IR','A');break;
    case 'LDB':s.b=n;mark(n+' → B','IR','B');break;
    case 'ADD':alu(a+b,a+' + '+b);break;
    case 'SUB':alu(a-b,a+' − '+b);break;
    case 'AND':alu(a&b,a+' AND '+b);break;
    case 'OR':alu(a|b,a+' OR '+b);break;
    case 'XOR':alu(a^b,a+' XOR '+b);break;
    case 'NOT':alu(a^255,'NOT '+a);break;
    case 'STA':s.mem=n;s.ram[n]=a;mark(a+' → RAM['+n+']','A','RAM');break;
    case 'LDM':s.mem=n;s.a=s.ram[n];mark('RAM['+n+'] → A = '+s.a,'RAM','A');break;
    case 'JMP':case 'JZ':case 'JC':
     if(op==='JMP'||(op==='JZ'?s.z:s.c)){s.pc=n;mark('Branch taken → PC = '+n,'CU','PC')}
     else mark('Branch skipped. PC stays at '+s.pc,'CU','Flags');
     break;
    case 'OUT':s.out.push(a);mark('A → output port • '+a,'A','OUT');break;
    case 'HLT':s.stop='Halted';mark('HLT • Clock stopped. Reset to replay.','CU');break;
    case 'NOP':mark('NOP • No data changes.','CU');
   }
  }
 }
 s.phase=(s.phase+1)%3;s.t++;
}
if(typeof module!=='undefined')module.exports={assemble,machine,tick,demos};
