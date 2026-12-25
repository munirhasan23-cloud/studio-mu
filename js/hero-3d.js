import { createMotion } from './hero-motion.js';

// The hero editor, phone preview and laptop motion run only while the hero is on screen and the tab is in front.
const stage = document.getElementById('hero-stage');

if (stage) {
  const laptop = document.getElementById('laptop');
  const phone = stage.querySelector('.float-phone');
  const video = stage.querySelector('.phone-video');
  const hero = stage.closest('.hero');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const roomy = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)');
  const lowEnd = navigator.deviceMemory < 4 || navigator.hardwareConcurrency <= 2;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const motion = createMotion();
  let onScreen = false;
  let running = false;
  let frame = 0;
  let last = 0;
  let dragId = null;
  let lastX = 0;
  let lastY = 0;

  const isLite = () => !roomy.matches || lowEnd || saveData;

  // play() rejects when the browser blocks playback; the poster then stays, which is fine.
  function sync() {
    const full = !isLite() && !reducedMotion.matches;
    running = onScreen && !document.hidden;
    stage.classList.toggle('is-lite', isLite());
    stage.classList.toggle('is-paused', !running);
    // Small screens and reduced motion keep drag only: the laptop never moves by itself there.
    motion.configure({ autoRotate: full, tilt: full, inertia: !reducedMotion.matches });
    if (running && full) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    wake();
  }

  function render() {
    const { yaw, pitch, tiltX, tiltY } = motion.pose();
    laptop.style.transform = `rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`;
    // The phone keeps the depth it has in the stylesheet and drifts a few pixels with the tilt.
    phone.style.transform = `translate3d(${(tiltX * 6).toFixed(2)}px, ${(tiltY * 6).toFixed(2)}px, 60px)`;
  }

  function tick(now) {
    frame = 0;
    motion.step(now - last, now);
    last = now;
    render();
    if (!running || motion.isSettled()) return;
    frame = requestAnimationFrame(tick);
  }

  function wake() {
    if (frame || !running) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function endDrag(event) {
    if (event.pointerId !== dragId) return;
    dragId = null;
    motion.pointerUp(event.timeStamp);
    stage.classList.remove('is-dragging');
    wake();
  }

  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || dragId !== null) return;
    dragId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    stage.setPointerCapture(dragId);
    motion.pointerDown(event.timeStamp);
    stage.classList.add('is-dragging');
    wake();
  });

  stage.addEventListener('pointermove', (event) => {
    if (event.pointerId !== dragId) return;
    motion.pointerMove(event.clientX - lastX, event.clientY - lastY, event.timeStamp);
    lastX = event.clientX;
    lastY = event.clientY;
    wake();
  });

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', endDrag);

  // The laptop leans toward a mouse anywhere over the hero, measured from the stage centre.
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || dragId !== null) return;
    const box = stage.getBoundingClientRect();
    motion.setTilt(
      (event.clientX - box.left - box.width / 2) / (box.width / 2),
      (event.clientY - box.top - box.height / 2) / (box.height / 2),
    );
    wake();
  });

  hero.addEventListener('pointerleave', () => {
    motion.setTilt(0, 0);
    wake();
  });

  new IntersectionObserver((entries) => {
    onScreen = entries[0].isIntersecting;
    sync();
  }).observe(stage);

  document.addEventListener('visibilitychange', sync);
  roomy.addEventListener('change', sync);
  reducedMotion.addEventListener('change', () => {
    sync();
    // load() brings the poster back, so the phone is truly still and not frozen mid-scroll.
    if (reducedMotion.matches) video.load();
  });

  stage.classList.add('is-interactive');
}
