// Сторонний виджет загружается после решения пациента открыть его.
document.querySelectorAll('.external-widget').forEach(details => {
  details.addEventListener('toggle', () => {
    const template = details.querySelector('template');
    if (details.open && template) template.replaceWith(template.content.cloneNode(true));
  });
});

const sectionMenu = document.querySelector('.section-menu');
if (sectionMenu) {
  sectionMenu.addEventListener('click', event => {
    if (event.target.closest('a')) sectionMenu.open = false;
  });
  document.addEventListener('pointerdown', event => {
    if (!sectionMenu.contains(event.target)) sectionMenu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sectionMenu.open) {
      sectionMenu.open = false;
      sectionMenu.querySelector('summary').focus();
    }
  });
}
