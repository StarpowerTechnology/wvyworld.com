// Runs SuperWVY on one prompt and writes every neuron that fires: step, layer, neuron, as 32-bit numbers.  node tools/fires.cjs SEED OUTFILE "prompt"
const fs=require('fs'),zlib=require('zlib'),vm=require('vm'),R=__dirname+'/../';
vm.runInThisContext(fs.readFileSync(R+'src/chat/superwvy.js','utf8')+';globalThis.Tokenizer=Tokenizer;globalThis.Model=Model');
const b=zlib.gunzipSync(fs.readFileSync(R+'models/superwvy-56b-zero-1m/model.bin')),raw=b.buffer.slice(b.byteOffset,b.byteOffset+b.length),h=new DataView(raw),[nc,nt,nx]=[0,4,8].map(i=>h.getUint32(i,true)),J=(a,n)=>JSON.parse(Buffer.from(raw,a,n).toString()),end=12+nc+nt+nx;
const cfg=J(12,nc),tok=new Tokenizer(J(12+nc,nt)),m=new Model(raw.slice(end+(8-end%8)%8),cfg);let seed=+process.argv[2];const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,F=[];
const step=(t,want)=>{m.fire=[];const n=m.n,y=m.forward(t,want);for(let i=0;i<m.fire.length;i+=2)F.push(n,m.fire[i],m.fire[i+1]);return y};
step(0,false);step(1,false);for(const t of tok.encode(process.argv[4]))step(t,false);let y=step(2),text='';for(;;){const t=m.sample(y,rnd,1);if(t===cfg.eos_token_id)break;text+=tok.text[t];y=step(t)}
fs.writeFileSync(process.argv[3],Buffer.from(Int32Array.from(F).buffer));console.log(m.n,'steps',F.length/3,'fires');console.log(text.slice(0,200));
