const {assemble,machine,tick,demos}=require('./cpu.js'), assert=require('node:assert/strict');
function run(code){
 const s=machine(assemble(code));
 while(!s.stop&&s.t<500)tick(s);
 assert.equal(s.stop,'Halted');return s;
}
Object.values(demos).forEach((code,i)=>assert.deepEqual(run(code).out,[[8],[5,4,3,2,1,0],[0],[12,243]][i]));
for(const code of ['LDA 256','JMP missing','ADD 1','XYZ','JZ 5','x: NOP\nx: HLT',''])assert.throws(()=>assemble(code));
for(const op of ['ADD','SUB','AND','OR','XOR','NOT']){
 const rom=assemble(op+'\nHLT'),s=machine(rom);
 for(let a=0;a<256;a++)for(let b=0;b<256;b++){
  Object.assign(s,{a,b,pc:0,z:1,c:1});tick(s);tick(s);tick(s);
  const raw={ADD:a+b,SUB:a-b,AND:a&b,OR:a|b,XOR:a^b,NOT:255-a}[op];
  assert.equal(s.a,(raw+256)%256);assert.equal(s.z,+(s.a===0));
  assert.equal(s.c,+(op==='ADD'?a+b>=256:op==='SUB'&&a<b));
 }
}
assert.equal(run('NOP\nLDA 99\nSTA 255\nHLT').ram[255],99);
console.log('PASS • 4 demos, 7 invalid programs, 393216 ALU cases and RAM boundary');
