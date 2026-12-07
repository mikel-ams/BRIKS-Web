import { dailyDate } from '../game/daily.js';
import { monthProgress, syncMonthly, trophyArt } from '../game/daily-trophies.js';
export function renderDailyTrophies(panel,{persistence,year,changeYear,today=dailyDate()}){
  const masks=syncMonthly(persistence), max=Number(today.slice(0,4));
  const min=Math.min(max-1,...Object.keys(masks).map(m=>Number(m.slice(0,4))));
  const section=document.createElement('section');section.className='daily-trophy-section';
  const nav=document.createElement('div');nav.className='daily-calendar-nav';
  const arrow=(text,offset,disabled)=>{const b=document.createElement('button');b.textContent=text;b.disabled=disabled;b.setAttribute('aria-label',offset<0?'Año anterior':'Año siguiente');b.onclick=()=>changeYear(year+offset);return b;};
  const title=document.createElement('strong');title.textContent=`${year} · COLECCIÓN ${year%2===0?'SOLAR':'LUNAR'}`;
  nav.append(arrow('‹',-1,year<=min),title,arrow('›',1,year>=max));section.append(nav);
  const grid=document.createElement('div');grid.className='daily-trophy-grid';
  for(let i=1;i<=12;i++){
    const month=`${year}-${String(i).padStart(2,'0')}`,p=monthProgress(month,masks);
    const card=document.createElement('article');card.className='daily-trophy-card'+(p.earned?' earned':'');
    const img=document.createElement('img');img.src=trophyArt(month);img.alt='';img.width=64;img.height=64;
    const name=document.createElement('strong');name.textContent=new Intl.DateTimeFormat('es',{month:'long',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z')).toUpperCase();
    const detail=document.createElement('small');detail.textContent=`${p.completed}/${p.total} · ${p.phase}/3 fases`;
    const bars=document.createElement('div');bars.className='daily-trophy-phases';bars.setAttribute('aria-label',`Fases: ${p.milestones.join(', ')} días`);
    for(let n=0;n<3;n++){const mark=document.createElement('i');if(n<p.phase)mark.className='done';bars.append(mark);}
    card.setAttribute('aria-label',`${name.textContent} ${year}, ${detail.textContent}, ${p.earned?'trofeo desbloqueado':'trofeo pendiente'}`);
    card.append(img,name,detail,bars);grid.append(card);
  }
  section.append(grid);panel.insertBefore(section,panel.lastChild);
}
