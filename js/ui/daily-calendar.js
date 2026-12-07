import { dailyDate } from '../game/daily.js';
import { calendarRecord, monthCells, shiftDate, shiftMonth, ARCHIVE_DAYS } from '../game/daily-calendar.js';
export function renderDailyCalendar(panel, { month, persistence, changeMonth, select, today = dailyDate() }) {
  const section = document.createElement('section');
  section.className = 'daily-calendar';
  const nav = document.createElement('div'); nav.className = 'daily-calendar-nav';
  const label = document.createElement('strong');
  label.textContent = new Intl.DateTimeFormat('es', {month:'long', year:'numeric', timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z')).toUpperCase();
  const make = (label, action, disabled, aria) => {
    const b = document.createElement('button'); b.textContent = label; b.disabled = disabled; b.onclick = action; b.setAttribute('aria-label',aria); return b;
  };
  nav.append(make('‹',()=>changeMonth(shiftMonth(month,-1)),month<=shiftDate(today,-ARCHIVE_DAYS).slice(0,7),'Mes anterior'),label,make('›',()=>changeMonth(shiftMonth(month,1)),month>=today.slice(0,7),'Mes siguiente'));
  const grid = document.createElement('div'); grid.className = 'daily-calendar-grid';
  for (const day of ['L','M','X','J','V','S','D']) {const el=document.createElement('span');el.textContent=day;grid.append(el);}
  const history = persistence.readMode('dailyHistory', {}), last = persistence.readMode('daily', null);
  for (const cell of monthCells(month,today)) {
    if (!cell) {grid.append(document.createElement('span'));continue;}
    const result=calendarRecord(persistence,cell.date,history,last);
    const b=make(String(cell.day),()=>select(cell.date),!cell.available,`${cell.date}${result ? ' · '+(result.stars||0)+' de 3 estrellas' : ''}${cell.date===today?' · hoy':''}`);
    b.className='daily-date';
    if (cell.date===today) b.classList.add('today');
    if(result){b.classList.add(result.status==='clear'?'completed':'attempted');const stars=document.createElement('small');stars.textContent=result.status==='clear'?'★'.repeat(result.stars||0)+'☆'.repeat(3-(result.stars||0)):'·';b.append(stars);}
    grid.append(b);
  }
  const legend=document.createElement('p');legend.className='daily-calendar-legend';legend.textContent='★ Completado · • Intentado · Hoy: desde el menú principal del reto.';
  section.append(nav,grid,legend);panel.insertBefore(section,panel.lastChild);
}
