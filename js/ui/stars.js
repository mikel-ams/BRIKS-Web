const ns = 'http://www.w3.org/2000/svg';
export function ratingStars(rating, total = 3) {
  const row = document.createElement('span');
  row.className = 'rating-stars';
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${rating} de ${total} estrellas`);
  for (let i = 0; i < total; i++) {
    const svg = document.createElementNS(ns, 'svg'),
      path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add(i < rating ? 'star-earned' : 'star-empty');
    path.setAttribute(
      'd',
      'M12 2.7 14.8 8.6 21.3 9.5 16.6 14.1 17.7 20.6 12 17.5 6.3 20.6 7.4 14.1 2.7 9.5 9.2 8.6Z',
    );
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-width', '2.4');
    svg.append(path);
    row.append(svg);
  }
  return row;
}
