function drawTerrain(svg) {
  const sample = (count, fn) => Array.from({length:count+1},(_,i)=>fn(i/count));
  const project = (u,v) => {
    const bump = (x,y,width) => Math.exp(-((u-x)**2 + (v-y)**2)/width);
    const h = 125*bump(.54,.36,.046) + 49*bump(.20,.67,.032)
      + 55*bump(.89,.58,.035) - 20*bump(.63,.77,.027);
    return [(151+289*u-132*v).toFixed(2), (69+50*u+66*v-h).toFixed(2)];
  };
  const row = v => sample(84,u=>project(u,v)).join(' ');
  const grid = [];
  for(let j=1;j<=30;j++){
    const a=(j-1)/30,b=j/30;
    grid.push('<polygon points="'+row(a)+' '+row(b).split(' ').reverse().join(' ')+'" fill="var(--paper)"/>');
    grid.push('<polyline points="'+row(b)+'"/>');
    grid.push('<path d="'+sample(42,u=>'M'+project(u,a)+'L'+project(u,b)).join('')+'"/>');
    if(j===15) grid.push('<polyline points="'+row(b)+'" stroke="var(--red)" stroke-width="2"/>');
  }
  const [x,y]=project(.54,.5);
  svg.innerHTML='<g fill="none" stroke="#486983" stroke-width=".76" stroke-linejoin="round">'+grid.join('')+'</g>'+
    '<g stroke="var(--red)"><path opacity=".65" stroke-dasharray="3 4" d="M'+x+' '+y+'v93"/><circle cx="'+x+'" cy="'+y+'" r="4.3" stroke="var(--paper)" stroke-width="2" fill="var(--red)"/></g>';
}

function thumbnail(id) {
  const axis='<path d="M12 86H155M23 93V10" stroke="#92a5b2" stroke-width="1"/>';
  let plot='';
  if(id==='temperature'){
    plot=axis;
    for(const [s,color] of [[32,'#90a7b7'],[19,'#254f70'],[10,'#b25232']]){
      const points=Array.from({length:125},(_,i)=>{
        const x=i+24;
        return x+','+(85-750/s*Math.exp(-.5*((x-86)/s)**2)).toFixed(1);
      });
      plot+='<polyline stroke="'+color+'" points="'+points.join(' ')+'"/>';
    }
    plot+='<path d="M86 12V85" stroke="#a6aeba" stroke-width="1" stroke-dasharray="3 4"/>';
  } else if(id==='unknown'){
    const points=[[33,17],[24,48],[34,80],[75,34],[80,68],[117,13],[143,42],[123,81],[59,8],[106,52]];
    for(const [a,b] of [[0,1],[0,3],[0,8],[1,2],[1,3],[2,4],[3,8],[3,4],[3,5],[3,9],[4,7],[4,9],[5,6],[5,9],[6,9],[6,7],[7,9]]){
      plot+='<path d="M'+points[a]+'L'+points[b]+'" stroke="#7994a8" stroke-width="1.15"/>';
    }
    plot+='<path d="M24 48 80 68M75 34 123 81" stroke="var(--red)" stroke-dasharray="3 4" stroke-width="1.3"/>';
    points.forEach(([x,y],i)=>plot+='<circle cx="'+x+'" cy="'+y+'" r="'+(i===3||i===4?6:4.6)+'" stroke="var(--paper)" fill="'+([1,4,5,7].includes(i)?'var(--red)':'var(--blue)')+'"/>');
  } else if(id==='precision'){
    plot=axis+'<path d="M24 67H149" stroke="#a4b6c1" stroke-dasharray="4 4"/><path d="M24 14H44V18H65V22H85V26H98V36H113V44H125V61H137V75H148V85H24Z" fill="#e5edf2" stroke="none"/><path d="M24 14H44V18H65V22H85V26H98V36H113V44H125V61H137V75H148V85" stroke="var(--blue)"/><path d="M24 20H31V28H48V35H59V40H77V54H97V64H114V71H130V77H148V85" stroke="var(--red)"/>';
  } else {
    plot='<circle cx="82" cy="50" r="43" stroke="#9cabb8" stroke-width="1" stroke-dasharray="3 3"/><path d="M17 50H151M82 2V98" stroke="#afbdc6" stroke-width="1"/><path d="M82 50 107 15M98 18 107 15 107 25" stroke="var(--blue)"/><path d="M82 50 123 63M117 55 123 63 113 66M93 34Q104 40 100 56" stroke="var(--red)"/>';
  }
  return '<svg aria-hidden="true" viewBox="0 0 168 100" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+plot+'</svg>';
}
