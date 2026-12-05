// Latas 3D: giran con el scroll, una entra volando y el selector cambia de modelo.
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0';
const VERSIONES = [
  { nombre: 'Original', lema: 'La receta clásica, con azúcar y cafeína.', fondo: '#e4002b', lata: '#e4002b', tinta: '#ffffff', franja: 'ORIGINAL', foto: 'media/botella.jpg' },
  { nombre: 'Zero Sugar', lema: 'Sin azúcar, con un sabor cercano al de la original.', fondo: '#0c0c0c', lata: '#111111', tinta: '#e4002b', franja: 'ZERO SUGAR', foto: 'media/zero.png' },
  { nombre: 'Light', lema: 'Sin azúcar y con su propio sabor, más ligero.', fondo: '#5c6269', lata: '#d9dce0', tinta: '#d0021b', franja: 'LIGHT', foto: 'media/light.jpg' },
];

const escenario = document.querySelector('.escenario');
const portada = document.querySelector('.magia');
const vuelo = document.querySelector('.vuelo');
const selector = document.querySelector('.elige');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let actual = 0;
let alCambiar = () => {};

let sentido = 1;
function mostrar(indice) {
  // La lata gira hacia el lado que se pidió
  sentido = indice < actual ? -1 : 1;
  actual = (indice + VERSIONES.length) % VERSIONES.length;
  const v = VERSIONES[actual];
  selector.style.backgroundColor = v.fondo;
  document.getElementById('nombre').textContent = v.nombre;
  document.getElementById('descripcion').textContent = v.lema;
  const foto = document.getElementById('respaldo');
  foto.src = v.foto;
  foto.alt = 'Coca-Cola ' + v.nombre;
  alCambiar();
}
document.getElementById('anterior').addEventListener('click', () => mostrar(actual - 1));
document.getElementById('siguiente').addEventListener('click', () => mostrar(actual + 1));
selector.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') mostrar(actual - 1);
  if (e.key === 'ArrowRight') mostrar(actual + 1);
});
// Deslizar con el dedo también cambia de lata
let inicio = null;
selector.addEventListener('pointerdown', (e) => { inicio = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; });
selector.addEventListener('pointerup', (e) => {
  if (!inicio) return;
  const dx = e.clientX - inicio[0];
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - inicio[1])) mostrar(actual + (dx < 0 ? 1 : -1));
  inicio = null;
});

async function iniciar() {
  const THREE = await import('three');
  const { RoomEnvironment } = await import(CDN + '/examples/jsm/environments/RoomEnvironment.js');

  const logo = new Image();
  logo.src = 'media/logo.svg';
  await logo.decode();
  // Sin esto la etiqueta puede dibujarse antes de que llegue la fuente
  await document.fonts.load('600 34px Figtree').catch(() => {});

  const lienzo = document.getElementById('latas');
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.toneMapping = THREE.NeutralToneMapping;
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  camara.position.z = 12;
  const pmrem = new THREE.PMREMGenerator(render);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const luz = new THREE.DirectionalLight(0xffffff, 1.2);
  luz.position.set(3, 4, 6);
  escena.add(luz);

  // Etiqueta dibujada en un lienzo: logo al frente y atrás, y gotas de frío
  function etiqueta(v) {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 1040; // doble resolución para que el logo se vea nítido
    const g = c.getContext('2d');
    g.scale(2, 2);
    g.fillStyle = v.lata;
    g.fillRect(0, 0, 1024, 520);
    const tinte = document.createElement('canvas');
    tinte.width = 680; tinte.height = 222;
    const t = tinte.getContext('2d');
    t.drawImage(logo, 0, 0, 680, 222);
    t.globalCompositeOperation = 'source-in';
    t.fillStyle = v.tinta;
    t.fillRect(0, 0, 680, 222);
    // Cinta ondulada y sombreado cerca de los bordes
    g.beginPath();
    g.moveTo(0, 415);
    g.bezierCurveTo(256, 330, 384, 480, 512, 415);
    g.bezierCurveTo(768, 330, 896, 480, 1024, 415);
    g.lineTo(1024, 432);
    g.bezierCurveTo(896, 510, 768, 375, 512, 440);
    g.bezierCurveTo(384, 510, 256, 375, 0, 440);
    g.fillStyle = v.tinta;
    g.fill();
    const sombra = g.createLinearGradient(0, 0, 0, 520);
    sombra.addColorStop(0, 'rgba(0,0,0,.28)');
    sombra.addColorStop(0.12, 'rgba(0,0,0,0)');
    sombra.addColorStop(0.88, 'rgba(0,0,0,0)');
    sombra.addColorStop(1, 'rgba(0,0,0,.32)');
    g.fillStyle = sombra;
    g.fillRect(0, 0, 1024, 520);
    for (const x of [256, 768]) {
      g.drawImage(tinte, x - 170, 170, 340, 111);
      g.fillStyle = v.tinta;
      g.font = '600 34px Figtree, sans-serif';
      g.textAlign = 'center';
      g.fillText(v.franja, x, 350);
    }
    const textura = new THREE.CanvasTexture(c);
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.anisotropy = render.capabilities.getMaxAnisotropy();
    return textura;
  }
  const etiquetas = VERSIONES.map(etiqueta);

  const aluminio = new THREE.MeshStandardMaterial({ color: 0xd7d9dc, metalness: 1, roughness: 0.28 });
  const perfil = (puntos) => new THREE.LatheGeometry(puntos.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  const cuerpo = new THREE.CylinderGeometry(0.75, 0.75, 2.4, 64, 1, true);
  const tapa = perfil([[0.75, 1.2], [0.71, 1.3], [0.63, 1.4], [0.65, 1.45], [0.6, 1.45], [0.57, 1.4], [0, 1.4]]);
  const base = perfil([[0, -1.32], [0.45, -1.36], [0.6, -1.44], [0.67, -1.37], [0.75, -1.2]]);
  const anilla = new THREE.TorusGeometry(0.14, 0.035, 10, 32);
  const borde = new THREE.TorusGeometry(0.625, 0.028, 12, 96); // reborde de la tapa
  const union = new THREE.TorusGeometry(0.748, 0.012, 8, 96); // costura entre etiqueta y metal
  const remache = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 24);

  // Gotas de condensación pegadas a la lata
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const gota = new THREE.SphereGeometry(1, 10, 8);
  const agua = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.38, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false });
  const gotas = new THREE.InstancedMesh(gota, agua, 240);
  const molde = new THREE.Object3D();
  for (let i = 0; i < 240; i++) {
    const angulo = azar() * Math.PI * 2;
    const r = 0.008 + azar() ** 3 * 0.034;
    molde.position.set(Math.sin(angulo) * 0.752, (azar() - 0.5) * 2.3, Math.cos(angulo) * 0.752);
    molde.rotation.y = angulo;
    molde.scale.set(r, r * (1 + azar() * 0.6), r * 0.55);
    molde.updateMatrix();
    gotas.setMatrixAt(i, molde.matrix);
  }

  function lata(version) {
    const grupo = new THREE.Group();
    const giro = new THREE.Group();
    const pintura = new THREE.MeshPhysicalMaterial({ map: etiquetas[version], metalness: 0.5, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12 });
    const lado = new THREE.Mesh(cuerpo, pintura);
    lado.rotation.y = -Math.PI / 2;
    const aro = new THREE.Mesh(anilla, aluminio);
    aro.rotation.x = Math.PI / 2;
    aro.position.set(0, 1.42, 0.18);
    for (const [forma, y] of [[borde, 1.45], [union, 1.2], [union, -1.2]]) {
      const arito = new THREE.Mesh(forma, aluminio);
      arito.rotation.x = Math.PI / 2;
      arito.position.y = y;
      giro.add(arito);
    }
    const centro = new THREE.Mesh(remache, aluminio);
    centro.position.y = 1.41;
    giro.add(centro);
    giro.add(lado, new THREE.Mesh(tapa, aluminio), new THREE.Mesh(base, aluminio), aro, gotas.clone());
    grupo.add(giro);
    escena.add(grupo);
    return { grupo, giro, pintura };
  }

  // La primera es la protagonista: entra volando y se queda en el selector
  const protagonista = lata(0);
  const extras = [1, 2, 0, 0, 1, 2, 0].map(lata);
  // x, y (fracción de media pantalla), escala, inclinación
  const sitios = [[0.72, -0.28, 1.05, -0.3], [-0.74, 0.3, 0.9, 0.45], [-0.55, -0.66, 0.85, -0.25], [0.64, 0.6, 0.68, 0.35],
    [-0.98, -0.3, 1.35, -0.5], [0.42, -1.0, 0.6, 0.9], [-0.33, 0.8, 0.45, -0.8], [0.99, 0.18, 0.5, 0.2]];

  // Burbujas que suben detrás y delante de las latas
  const dibujo = document.createElement('canvas');
  dibujo.width = dibujo.height = 64;
  const d = dibujo.getContext('2d');
  const relleno = d.createRadialGradient(32, 32, 14, 32, 32, 31);
  relleno.addColorStop(0, 'rgba(255,255,255,.05)');
  relleno.addColorStop(0.8, 'rgba(255,255,255,.55)');
  relleno.addColorStop(0.92, 'rgba(120,40,40,.35)');
  relleno.addColorStop(1, 'rgba(120,40,40,0)');
  d.fillStyle = relleno;
  d.fillRect(0, 0, 64, 64);
  d.fillStyle = '#fff';
  d.beginPath();
  d.arc(23, 22, 5, 0, Math.PI * 2);
  d.fill();
  const piel = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dibujo), transparent: true, depthWrite: false });
  const burbujas = Array.from({ length: 70 }, () => {
    const b = new THREE.Sprite(piel);
    b.userData = { x: azar() * 2 - 1, y: azar(), z: azar() * 4 - 2.5, v: 0.025 + azar() * 0.06, r: 0.06 + azar() ** 3 * 0.38 };
    b.scale.setScalar(b.userData.r);
    escena.add(b);
    return b;
  });

  let medioAncho = 1, medioAlto = 1, angosto = false;
  function ajustar() {
    const { clientWidth: w, clientHeight: h } = lienzo;
    render.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    medioAlto = Math.tan(THREE.MathUtils.degToRad(17.5)) * 12;
    medioAncho = medioAlto * camara.aspect;
    angosto = w < 760;
  }

  const limitar = (n) => Math.min(1, Math.max(0, n));
  const suave = (n) => n * n * (3 - 2 * n);
  const mezcla = THREE.MathUtils.lerp;
  let giroExtra = 0, giroMeta = 0, mostrada = 0;
  alCambiar = () => {
    giroMeta += sentido * Math.PI * 2;
    if (quieto) { giroExtra = giroMeta; pintar(0); }
  };

  let p = 0, entra = 0, elige = 0, antes = 0, tiempo = 0, pausado = false;
  const pausa = document.getElementById('pausa');
  pausa.addEventListener('click', () => {
    pausado = !pausado;
    pausa.textContent = pausado ? 'Reanudar animación' : 'Pausar animación';
  });
  function pintar(ms) {
    // Cada valor persigue al scroll con inercia, igual en cualquier pantalla
    const dt = Math.min(0.05, Math.max(0, (ms - antes) / 1000));
    antes = ms;
    const k = quieto ? 1 : 1 - Math.exp(-dt * 3.5);
    if (!quieto && !pausado) tiempo += dt;
    const seg = tiempo;
    const alto = lienzo.clientHeight;
    const rp = portada.getBoundingClientRect();
    const rv = vuelo.getBoundingClientRect().top;
    const re = selector.getBoundingClientRect().top;
    // Con movimiento reducido la lata no vuela: aparece ya colocada en cada sección
    const avance = (arriba) => quieto ? Number(arriba < alto / 2) : suave(limitar((alto - arriba) / alto));
    p += ((quieto ? 0 : limitar(-rp.top / (rp.height - alto))) - p) * k;
    entra += (avance(rv) - entra) * k;
    elige += (avance(re) - elige) * k;
    const tam = angosto ? 0.62 : 1;

    giroExtra += (giroMeta - giroExtra) * (1 - Math.exp(-dt * 4));
    if (Math.abs(giroMeta - giroExtra) < Math.PI && mostrada !== actual) {
      mostrada = actual;
      protagonista.pintura.map = etiquetas[actual];
    }

    [protagonista, ...extras].forEach((l, i) => {
      const [sx, sy, escala, incl] = sitios[i];
      const flota = Math.sin(seg * 0.65 + i * 2) * 0.13;
      let x = sx * medioAncho * (angosto ? 0.9 : 1);
      let y = (angosto ? (sy > 0 ? 0.55 : -0.68) : sy) * medioAlto + flota + p * (i % 2 ? 1.1 : -0.5);
      let e = escala * tam;
      let z = incl + p * (i % 2 ? -0.6 : 0.6);
      let giro = quieto ? 0 : p * Math.PI * 2.5 + seg * 0.16 + i;

      if (i === 0) {
        // Sale por la derecha y vuelve a entrar volando por abajo
        const destinoX = angosto ? 0 : medioAncho * 0.45;
        const destinoY = angosto ? -medioAlto * 0.42 : 0;
        const sale = limitar(entra * 2);
        const llega = limitar(entra * 2 - 1);
        if (entra < 0.5) {
          x = mezcla(x, medioAncho * 1.6, sale);
        } else {
          x = mezcla(medioAncho * 1.5, destinoX, llega);
          y = mezcla(-medioAlto * 1.6, destinoY, llega) + flota;
          e = mezcla(0.5, angosto ? 0.8 : 1.5, llega);
          z = mezcla(-2.4, 0.22, llega);
          giro = (1 - llega) * Math.PI * 3;
        }
        x = mezcla(x, 0, elige);
        y = mezcla(y, (angosto ? 0.02 : -0.02) * medioAlto + flota * 0.5, elige);
        e = mezcla(e, angosto ? 0.82 : 1.15, elige);
        z = mezcla(z, 0, elige);
        giro = mezcla(giro, Math.sin(seg * 0.45) * 0.3, elige) + giroExtra;
      } else {
        // Las demás se apartan cuando termina la portada
        x += Math.sign(sx) * entra * medioAncho * 1.4;
        y += entra * medioAlto;
      }
      l.grupo.visible = !(angosto && i > 3);
      l.grupo.position.set(x, y, i > 3 ? (i === 4 ? 0.8 : -1.5) : 0);
      l.grupo.scale.setScalar(e);
      l.grupo.rotation.set(0.12, 0, z);
      l.giro.rotation.y = giro;
    });
    for (const b of burbujas) {
      const u = b.userData;
      const subida = (u.y + seg * u.v + p * 0.35) % 1;
      b.position.set(u.x * medioAncho + Math.sin(seg * 0.8 + u.y * 20) * 0.08, (subida * 2.3 - 1.15) * medioAlto, u.z);
    }
    render.render(escena, camara);
  }

  ajustar();
  addEventListener('resize', () => { ajustar(); pintar(0); });
  document.documentElement.classList.add('con3d');
  ajustar();
  if (quieto) {
    addEventListener('scroll', () => pintar(0), { passive: true });
    pintar(0);
  } else {
    // Solo se dibuja mientras el escenario está a la vista
    new IntersectionObserver(([e]) => render.setAnimationLoop(e.isIntersecting ? pintar : null)).observe(escenario);
  }
}

// Si no hay WebGL o no carga la librería, quedan las fotos
iniciar().catch((error) => console.warn('Sin 3D:', error));
