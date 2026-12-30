self.window=self;
importScripts('solver.js');
const rand=n=>Math.floor(Math.random()*n);
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const order=()=>shuffle([0,1,2]).flatMap(i=>shuffle([0,1,2]).map(j=>i*3+j));
function transform(s){
 let r=order(),c=order(),d=[0,...shuffle([1,2,3,4,5,6,7,8,9])],flip=rand(2);
 return r.flatMap(i=>c.map(j=>d[s[flip?9*j+i:9*i+j]]))
}
function fill(a){
 let cell=-1,list;
 for(let i=0;i<81;i++)if(!a[i]){
 let b=[1,2,3,4,5,6,7,8,9].filter(d=>!SX.PEERS[i].some(j=>a[j]===d));
 if(!b.length)return false;
 if(!list||list.length>b.length){cell=i;list=b}
 }
 if(cell<0)return true;
 for(let d of shuffle(list)){a[cell]=d;if(fill(a))return true}
 a[cell]=0;return false
}
onmessage=async({data:{level,base,sym,se,density,seconds}})=>{
 const bank=await fetch('bank.json').then(r=>r.json());
 if(level!=null){
 for(let i=0;i<40;i++){
 let a=transform(bank[level][rand(bank[level].length)]);
 if(SX.grade(a)===level+1){postMessage(a);return}
 }
 postMessage(Array.from(bank[level][0],Number));return
 }
 const end=Date.now()+seconds*1000;
 let best=null,score=Infinity;
 do{
 let a=base.slice();
 if(!sym&&!base.some(Boolean)&&rand(2)){let b=bank[rand(7)];a=transform(b[rand(b.length)])}
 else{
 if(!fill(a))break;
 for(let i of shuffle([...a.keys()])){
 let cells=self.group(sym,i);
 if(cells.some(j=>base[j]))continue;
 let b=a.slice();cells.forEach(j=>b[j]=0);
 if(SX.countSolutions(b,2,null)===1)a=b
 }
 }
 let s=SX.seRating(a,300),n=SX.steps(),v=(se?Math.abs(se-s)*10:0)+(density===null?0:Math.abs(density-(n%1000+Math.floor(n/1000)%1000+Math.floor(n/1e6))));
 if(v<score){best=a;score=v}
 }while(score&&Date.now()<end);
 postMessage(best)
};
importScripts('sym.js');
