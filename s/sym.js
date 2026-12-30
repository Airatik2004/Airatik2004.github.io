function group(sym,i){
 const x=i%9,y=Math.floor(i/9);
 return [...new Set([i,...[[],[x*9+y],[80-x*9-y],[80-i],[9*y+8-x],[72-9*y+x],[9*x+8-y,80-i,72-9*x+y]][sym]])]
}
