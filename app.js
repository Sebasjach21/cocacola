// Selector de versiones
const seccion = document.querySelector('.sabores');
const botones = seccion.querySelectorAll('.opciones button');
botones.forEach((boton) => boton.addEventListener('click', () => {
  botones.forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
  seccion.querySelectorAll('.producto').forEach((p) => p.classList.toggle('activo', p.dataset.version === boton.textContent));
  seccion.style.setProperty('--tono', boton.dataset.color);
  document.getElementById('descripcion').textContent = boton.dataset.texto;
}));

// Video de portada: se reproduce solo, salvo que se pida menos movimiento
const video = document.querySelector('.hero video');
const pausa = document.querySelector('.pausa');
const rotular = () => { pausa.textContent = video.paused ? 'Reproducir' : 'Pausar'; };
video.addEventListener('play', rotular);
video.addEventListener('pause', rotular);
pausa.addEventListener('click', () => (video.paused ? video.play() : video.pause()));
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(rotular);

// Animaciones con scroll
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    document.documentElement.classList.add('animada');

    gsap.from('.hero-texto > *', { y: 30, duration: 1, stagger: 0.12, ease: 'expo.out' });

    // La frase se ilumina mientras se lee
    gsap.fromTo('.frase p', { opacity: 0.15, scale: 0.9 }, {
      opacity: 1, scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.frase', start: 'top 85%', end: 'center 55%', scrub: true },
    });

    // Las imágenes se acercan al pasar
    gsap.utils.toArray('.capitulos figure img, .galeria img').forEach((img) => {
      gsap.fromTo(img, { scale: 1.18 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'center center', scrub: true },
      });
    });

    // Cronología horizontal
    const linea = document.querySelector('.linea');
    const recorrido = () => Math.max(0, linea.scrollWidth - document.documentElement.clientWidth);
    gsap.to(linea, {
      x: () => -recorrido(),
      ease: 'none',
      scrollTrigger: { trigger: '.historia', start: 'top top', end: () => '+=' + recorrido(), pin: true, scrub: true, invalidateOnRefresh: true },
    });

    return () => document.documentElement.classList.remove('animada');
  });
  addEventListener('load', () => ScrollTrigger.refresh());
}
