(() => {
  const { services, doctors, promos, maxHref } = window.CLINIC;
  document.getElementById('maxContact').href = maxHref;

  // Native disclosures keep each fee list next to its direction, also on phones.
  const priceIndex = document.getElementById('priceIndex');
  priceIndex.innerHTML = services.map(service => {
    const doctor = doctors.find(item => item.id === service.doctor);
    const rows = service.items.map(([label, amount]) =>
      `<div><dt>${label}</dt><dd>${amount}</dd></div>`
    ).join('');
    return `
      <details class="row" id="price-${service.id}">
        <summary><span>${service.title}</span><span class="rate">${service.from}</span></summary>
        <div class="row-body">
          <p>${service.lead}</p>
          <dl>${rows}</dl>
          <div class="actions">
            <button type="button" class="btn" data-book data-service="${service.id}" data-doctor="${service.doctor || ''}">Записаться на приём</button>
            ${doctor ? `<a href="#team-${doctor.id}" class="text-link">Врач: ${doctor.name}</a>` : ''}
          </div>
        </div>
      </details>`;
  }).join('');

  const team = document.getElementById('team');
  const portrait = document.getElementById('portrait');
  const portraitPath = doctor => 'assets/' + doctor.img;
  team.innerHTML = doctors.map((doctor, i) => `
    <details class="specialist" name="clinician" id="team-${doctor.id}"${i === 0 ? ' open' : ''}>
      <summary>
        <img src="${portraitPath(doctor)}" alt="" width="80" height="100" loading="lazy">
        <span>${doctor.name}<small>${doctor.id === 'zubova' ? '<strong>Главный врач</strong> · Стоматолог-пародонтолог' : doctor.role}</small></span>
      </summary>
      <div class="bio">
        <p>${doctor.about}</p>
        <button type="button" class="text-link" data-book data-doctor="${doctor.id}">${i === 0 ? 'Записаться к главному врачу' : 'Записаться к врачу'}</button>
      </div>
    </details>`).join('');

  let latestPhoto = 0;
  team.querySelectorAll('details').forEach((panel, i) => {
    panel.addEventListener('toggle', async () => {
      if (!panel.open) return;
      if (panel.getBoundingClientRect().top < document.querySelector('.top').getBoundingClientRect().bottom) {
        panel.scrollIntoView({ block: 'start' });
      }
      const doctor = doctors[i];
      const request = ++latestPhoto;
      const next = new Image();
      next.src = portraitPath(doctor);
      try {
        await next.decode();
      } catch {
        if (request === latestPhoto) {
          portrait.hidden = true;
          portrait.parentNode.querySelector('[role=status]').textContent = 'Фотографию загрузить не удалось.';
        }
        return;
      }
      if (request !== latestPhoto) return;
      portrait.src = next.src;
      portrait.alt = doctor.name;
      portrait.hidden = false;
      portrait.parentNode.querySelector('[role=status]').textContent = '';
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        portrait.animate([{opacity: .65}, {opacity: 1}], {duration: 180, easing: 'ease-out'});
      }
    });
  });
  function revealLinkedPanel() {
    const panel = document.getElementById(location.hash.slice(1));
    if (panel?.matches('.specialist, .row')) {
      panel.open = true;
      panel.querySelector('summary').focus({ preventScroll: true });
      panel.scrollIntoView({block: 'start'});
    }
  }
  window.addEventListener('hashchange', revealLinkedPanel);
  const menu = document.querySelector('.section-menu');
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  document.querySelector('.cover').addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && link.hash === location.hash) revealLinkedPanel();
  });

  document.getElementById('offerList').innerHTML = promos.map(promo => `
    <li>
      <h3>${promo.title}</h3>
      <div class="cost"><strong>${promo.price}</strong>${promo.old ? `<s>${promo.old}</s>` : ''}</div>
      <p>${promo.note}</p>
      <button class="text-link" data-book data-service="${promo.service || ''}" aria-label="Записаться по акции «${promo.title}»">Записаться</button>
    </li>`).join('');
  revealLinkedPanel();
})();
