// Общая форма записи для всех вариантов. Стили в каждой странице (классы .bk-*).
// Любой элемент с [data-book] открывает форму; data-service / data-doctor предзаполняют поля.
// ponytail: data-endpoint пустой, заявка никуда не уходит и форма честно об этом говорит.
// При переносе на FlexBe вписать адрес формы-лида в data-endpoint.
(() => {
  const C = window.CLINIC;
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
      <label class="bk-f"><span>Имя</span><input name="name" autocomplete="given-name" placeholder="Как к вам обращаться"></label>
      <label class="bk-f"><span>Телефон <b aria-hidden="true">*</b></span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" required aria-describedby="bk-err"></label>
      <label class="bk-f"><span>Направление</span><select name="service">${opt('', 'Пока не знаю, нужна консультация')}${C.services.map(s => opt(s.id, s.title)).join('')}</select></label>
      <label class="bk-f"><span>Врач</span><select name="doctor">${opt('', 'Любой подходящий')}${C.doctors.map(d => opt(d.id, d.name + ', ' + d.role.split(',').pop().trim())).join('')}</select></label>
      <fieldset class="bk-f bk-time"><legend>Когда удобно</legend>
        <label><input type="radio" name="time" value="morning" checked><span>Утро<small>до 12:00, консультация 0 ₽</small></span></label>
        <label><input type="radio" name="time" value="day"><span>День<small>с 12:00 до 16:00</small></span></label>
        <label><input type="radio" name="time" value="evening"><span>Вечер<small>с 16:00 до 20:00</small></span></label>
      </fieldset>
      <p class="bk-err" id="bk-err" role="alert"></p>
      <button class="bk-submit" type="submit">Отправить заявку</button>
      <p class="bk-fine">Работаем ${C.hours}. Нажимая кнопку, вы соглашаетесь с <a href="https://stomatologiya-habarovsk.ru/politika-konfidencialnosti-stomekspert-habarovsk/" target="_blank" rel="noopener">политикой обработки данных</a>.</p>
    </div>
    <div class="bk-done" hidden>
      <h3>Заявка не отправлена</h3>
      <p>Онлайн-запись на этой странице ещё не подключена, ваши данные никуда не ушли. Чтобы записаться, позвоните: <a href="${C.phoneHref}">${C.phone}</a></p>
      <a class="bk-submit" href="${C.phoneHref}">Позвонить</a>
      <button class="bk-close" type="button" data-close>Закрыть</button>
    </div>
  </form>`;
  document.body.append(dlg);

  const f = dlg.querySelector('form');
  const phone = f.phone;
  const err = dlg.querySelector('.bk-err');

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

  const close = () => dlg.close();
  dlg.querySelector('[aria-label="Закрыть"]').onclick = close;
  dlg.querySelector('[data-close]').onclick = close;
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => document.documentElement.classList.remove('bk-lock'));

  f.addEventListener('submit', e => {
    e.preventDefault();
    if (phone.value.replace(/\D/g, '').length !== 11) {
      err.textContent = 'Укажите телефон полностью, иначе администратор не сможет перезвонить.';
      phone.setAttribute('aria-invalid', 'true');
      phone.focus();
      return;
    }
    if (f.dataset.endpoint) { f.method = 'post'; f.action = f.dataset.endpoint; return f.submit(); }
    f.querySelector('.bk-body').hidden = true;
    f.querySelector('.bk-done').hidden = false;
  });

  window.openBooking = (service = '', doctor = '') => {
    f.reset();
    f.querySelector('.bk-body').hidden = false;
    f.querySelector('.bk-done').hidden = true;
    err.textContent = '';
    f.service.value = service;
    f.doctor.value = doctor;
    document.documentElement.classList.add('bk-lock');
    dlg.showModal();
    setTimeout(() => (service || doctor ? phone : f.name).focus(), 30);
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-book]');
    if (!b) return;
    e.preventDefault();
    openBooking(b.dataset.service || '', b.dataset.doctor || '');
  });
})();
