// Portada: foto de Lorena, galería y botón al dashboard.
// La galería, el lightbox y los efectos vienen de galeria.js.

// El hero entra escalonado al cargar la página
const heroMedia = $('.hero-media');
heroMedia.classList.add('reveal'); heroMedia.dataset.reveal = 'left';
[...$('.hero-text').children].forEach((el, i) => { el.classList.add('reveal'); el.style.setProperty('--d', i * 1.6 + 1); });
$('.hero h1').dataset.reveal = 'blur';
requestAnimationFrame(() => requestAnimationFrame(() =>
  document.querySelectorAll('.hero .reveal').forEach((el) => el.classList.add('in'))));

revelar([...document.querySelectorAll('.reveal')].filter((el) => !el.closest('.hero')));
sparkles($('#fx-hero'));
onScroll();
