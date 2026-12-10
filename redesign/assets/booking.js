// Общая форма записи для всех вариантов. Стили в каждой странице (классы .bk-*).
// Любой элемент с [data-book] открывает форму; data-service / data-doctor предзаполняют поля.
// ponytail: data-endpoint пустой, заявка никуда не уходит и форма честно об этом говорит.
// При переносе на FlexBe вписать адрес формы-лида в data-endpoint.
(() => {
  const C = window.CLINIC;
  const maxDraft = document.currentScript?.hasAttribute('data-max-draft');
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  const dlg = document.createElement('dialog');
  dlg.className = 'bk';
  dlg.setAttribute('aria-labelledby', 'bk-title');
  dlg.innerHTML = `
  <form class="bk-form" method="dialog" novalidate data-endpoint="">
    <div class="bk-head">
      <h2 id="bk-title">Запись на приём</h2>
      <button class="bk-x" type="button" value="cancel" aria-label="Закрыть">×</button>
    </div>
    <div class="bk-body">
      ${maxDraft ? '<p class="bk-guide">Подготовьте сообщение для MAX. Время приёма подтвердит администратор.</p>' : ''}
      <label class="bk-f"><span>Имя</span><input name="name" autocomplete="given-name" placeholder="Как к вам обращаться"></label>
      <label class="bk-f"><span>Телефон ${maxDraft ? '(необязательно)' : '<b aria-hidden="true">*</b>'}</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__"${maxDraft ? '' : ' required'} aria-describedby="bk-err"></label>
      <label class="bk-f"><span>Направление</span><select name="service">${opt('', maxDraft ? 'Нужна консультация' : 'Пока не знаю, нужна консультация')}${C.services.map(s => opt(s.id, s.title)).join('')}</select></label>
      <label class="bk-f"><span>Врач</span><select name="doctor">${opt('', 'Любой подходящий')}${C.doctors.map(d => opt(d.id, maxDraft ? d.name : d.name + ', ' + d.role.split(',').pop().trim())).join('')}</select></label>
      <fieldset class="bk-f bk-time"><legend>Когда удобно</legend>
        <label><input type="radio" name="time" value="morning"${maxDraft ? '' : ' checked'}><span>Утро<small>${maxDraft ? 'до 12:00' : 'до 12:00, консультация 0 ₽'}</small></span></label>
        <label><input type="radio" name="time" value="day"><span>День<small>с 12:00 до 16:00</small></span></label>
        <label><input type="radio" name="time" value="evening"><span>Вечер<small>с 16:00 до 20:00</small></span></label>
      </fieldset>
      <p class="bk-err" id="bk-err" role="alert"></p>
      <button class="bk-submit" type="submit">${maxDraft ? 'Подготовить сообщение' : 'Отправить заявку'}</button>
      <p class="bk-fine">Работаем ${C.hours}. ${maxDraft ? '' : 'Нажимая кнопку, вы соглашаетесь с '}<a href="https://stomatologiya-habarovsk.ru/politika-konfidencialnosti-stomekspert-habarovsk/" target="_blank" rel="noopener">${maxDraft ? 'Политика обработки данных' : 'политикой обработки данных'}</a>${maxDraft ? '' : '.'}</p>
    </div>
    <div class="bk-done" hidden>
      ${maxDraft ? `<h3 tabindex="-1">Сообщение для записи</h3>
      <p>Скопируйте текст и вставьте его в чате клиники.</p>
      <textarea class="bk-message" rows="5" readonly aria-label="Сообщение для MAX"></textarea>
      <button class="bk-close" type="button" data-copy>Скопировать текст</button>
      <p class="bk-fine bk-copy-status" role="status"></p>
      <a class="bk-submit" href="${C.maxHref}">Открыть MAX</a>
      <div class="bk-draft-actions"><button class="bk-close" type="button" data-edit>Изменить данные</button><a href="${C.phoneHref}">Позвонить в клинику</a></div>` : `<h3>Заявка не отправлена</h3>
      <p>Онлайн-запись на этой странице ещё не подключена, ваши данные никуда не ушли. Чтобы записаться, позвоните: <a href="${C.phoneHref}">${C.phone}</a></p>
      <a class="bk-submit" href="${C.phoneHref}">Позвонить</a>
      <button class="bk-close" type="button" data-close>Закрыть</button>`}
    </div>
  </form>`;
  document.body.append(dlg);

  const f = dlg.querySelector('form');
  const phone = f.phone;
  const err = dlg.querySelector('.bk-err');
  const formBody = dlg.querySelector('.bk-body');
  const result = dlg.querySelector('.bk-done');
  const message = result.querySelector('.bk-message');
  const copyStatus = result.querySelector('.bk-copy-status');

  // Маска телефона: +7 (XXX) XXX-XX-XX
  phone.addEventListener('input', () => {
    let d = phone.value.replace(/\D/g, '');
    if (d[0] === '8' || d[0] === '7') d = d.slice(1);
    d = d.slice(0, 10);
    const p = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)];
    phone.value = d ? `+7 (${p[0]}${d.length > 3 ? ') ' + p[1] : ''}${d.length > 6 ? '-' + p[2] : ''}${d.length > 8 ? '-' + p[3] : ''}` : '';
    err.textContent = '';
    phone.removeAttribute('aria-invalid');
  });

  let launcher;
  const close = () => dlg.close();
  dlg.querySelector('[aria-label="Закрыть"]').onclick = close;
  dlg.querySelector('[data-close]')?.addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => {
    if (dlg.open) return;
    document.documentElement.classList.remove('bk-lock');
    launcher?.focus({preventScroll:true});
  });

  f.addEventListener('submit', e => {
    e.preventDefault();
    if ((!maxDraft || phone.value) && phone.value.replace(/\D/g, '').length !== 11) {
      err.textContent = maxDraft ? 'Укажите телефон полностью или оставьте поле пустым.' : 'Укажите телефон полностью, иначе администратор не сможет перезвонить.';
      phone.setAttribute('aria-invalid', 'true');
      phone.focus();
      return;
    }
    if (!maxDraft && f.dataset.endpoint) { f.method = 'post'; f.action = f.dataset.endpoint; return f.submit(); }
    if (maxDraft) {
      const name = f.elements.namedItem('name').value.trim();
      const service = C.services.find(item => item.id === f.service.value);
      const doctor = C.doctors.find(item => item.id === f.doctor.value);
      const time = { morning: 'до 12:00', day: 'с 12:00 до 16:00', evening: 'с 16:00 до 20:00' }[f.time.value];
      message.value = [
        'Здравствуйте! Хочу записаться на приём.',
        name && `Имя: ${name}.`,
        phone.value && `Телефон: ${phone.value}.`,
        service && `Услуга: ${service.title}.`,
        doctor && `Врач: ${doctor.name}.`,
        time && `Удобное время: ${time}.`,
      ].filter(Boolean).join('\n');
      copyStatus.textContent = '';
    }
    formBody.hidden = true;
    result.hidden = false;
    if (maxDraft) result.querySelector('h3').focus();
  });

  if (maxDraft) {
    result.querySelector('[data-copy]').onclick = async () => {
      const text = message.value;
      const isCurrent = () => dlg.open && !result.hidden && message.value === text;
      try {
        await navigator.clipboard.writeText(text);
        if (isCurrent()) copyStatus.textContent = 'Текст скопирован.';
      } catch {
        if (!isCurrent()) return;
        message.focus();
        message.select();
        copyStatus.textContent = 'Текст выделен. Скопируйте его вручную.';
      }
    };
    result.querySelector('[data-edit]').onclick = () => {
      result.hidden = true;
      formBody.hidden = false;
      f.elements.namedItem('name').focus();
    };
  }

  window.openBooking = (service = '', doctor = '', trigger = document.activeElement) => {
    launcher = trigger?.closest('#mm') ? document.getElementById('burger') : trigger;
    f.reset();
    formBody.hidden = false;
    result.hidden = true;
    err.textContent = '';
    if (maxDraft) phone.removeAttribute('aria-invalid');
    f.service.value = service;
    f.doctor.value = doctor;
    document.documentElement.classList.add('bk-lock');
    dlg.showModal();
    if (maxDraft) f.elements.namedItem('name').focus();
    else (service || doctor ? phone : f.elements.namedItem('name')).focus();
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-book]');
    if (!b) return;
    e.preventDefault();
    openBooking(b.dataset.service || '', b.dataset.doctor || '', b);
  });
})();
