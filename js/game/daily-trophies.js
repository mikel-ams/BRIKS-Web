// UTC month completion is durable even after the rolling daily archive expires.
export const daysInMonth = month => { const [y,m]=month.split('-').map(Number); return new Date(Date.UTC(y,m,0)).getUTCDate(); };
export function monthProgress(month, masks={}) {
  const total=daysInMonth(month), mask=masks[month] || 0;
  let completed=0;
  for(let i=0;i<total;i++) if(mask & (1<<i)) completed++;
  const milestones=[Math.ceil(total/3),Math.ceil(total*2/3),total];
  return {month,total,completed,milestones,phase:milestones.filter(n=>completed>=n).length,earned:completed===total,variant:Number(month.slice(0,4))%2===0?'a':'b'};
}
export function updateMonthly(persistence, results=[]) {
  const old=persistence.readMode('dailyMonths',{}) || {}, next={...old};
  for(const r of results) {
    if(r?.status!=='clear'||!/^\d{4}-\d{2}-\d{2}$/.test(r.date||''))continue;
    const month=r.date.slice(0,7),day=Number(r.date.slice(8));
    if(day<1||day>daysInMonth(month))continue;
    next[month]=((next[month]||0)|(1<<(day-1)))>>>0;
  }
  if(JSON.stringify(old)===JSON.stringify(next))return old;
  // 100 years of progress fit in a small independent record.
  const bounded=Object.fromEntries(Object.entries(next).sort(([a],[b])=>b.localeCompare(a)).slice(0,1200));
  return persistence.saveMode('dailyMonths',bounded)?bounded:old;
}
export function syncMonthly(persistence){return updateMonthly(persistence,[...Object.values(persistence.readMode('dailyHistory',{})||{}),persistence.readMode('daily',null)]);}
export const trophyArt = month => `assets/trophies/month-${month.slice(5)}-${Number(month.slice(0,4))%2===0?'a':'b'}.svg`;
