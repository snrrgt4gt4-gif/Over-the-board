importScripts('chess.js');onmessage=({data:d})=>{const{s,seen}=replay(d.moves);postMessage(uci(choose(s,d.level,{adapt:d.adapt,seen})))};
