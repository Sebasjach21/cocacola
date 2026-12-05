// Animaciones con scroll
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    document.documentElement.classList.add('animada');

    gsap.from('.magia h1 span', { yPercent: 30, duration: 1.1, stagger: 0.12, ease: 'expo.out' });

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
