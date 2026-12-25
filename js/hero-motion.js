// Rotation state for the hero laptop. No DOM here, so the behaviour can be tested in Node.

export const REST = { yaw: -25, pitch: -14 };
export const DEG_PER_PX = 0.35;
export const PITCH_LIMIT = 25;
export const IDLE_MS = 2000;
// Idle sway: the screen swings between -40 and 40 degrees, so the code on it stays in view.
export const SWAY_DEG = 40;
export const SWAY_PERIOD_S = 14;
// Also the cap on the way back into the sway range after a drag left the laptop facing away.
export const SWAY_MAX_DEG_PER_S = 30;
export const TILT_DEG = 8;

// Light inertia: speed falls to about a third every 0.35 s.
const INERTIA_TAU_S = 0.35;
const STOP_DEG_PER_S = 2;
const MAX_DEG_PER_S = 720;
// A pointer held still this long before release means "put it here", not "throw it".
const HOLD_MS = 80;
const AUTO_EASE_MS = 600;
const SWAY_FOLLOW_PER_S = 4;
const SWAY_RATE = (2 * Math.PI) / SWAY_PERIOD_S;
const TILT_TAU_S = 0.25;
// After a long gap (a background tab) one step moves at most this much time.
const MAX_STEP_S = 0.05;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clampPitch = (value) => clamp(value, -PITCH_LIMIT, PITCH_LIMIT);
const wrap = (deg) => deg - 360 * Math.floor((deg + 180) / 360);

export function createMotion(options = {}) {
  let { autoRotate = true, inertia = true, tilt = true } = options;
  let yaw = REST.yaw;
  let pitch = REST.pitch;
  let velYaw = 0;
  let velPitch = 0;
  let dragging = false;
  // Frame times count from page load, so the first idle turn also waits and eases in.
  let lastInput = 0;
  let lastMove = -Infinity;
  let tiltX = 0;
  let tiltY = 0;
  let tiltTargetX = 0;
  let tiltTargetY = 0;
  // Seconds along the sway curve; null until an idle spell starts.
  let swayClock = null;

  function configure(next) {
    ({ autoRotate = autoRotate, inertia = inertia, tilt = tilt } = next);
    if (!inertia) velYaw = velPitch = 0;
    if (!tilt) tiltX = tiltY = tiltTargetX = tiltTargetY = 0;
  }

  function pointerDown(time) {
    dragging = true;
    swayClock = null;
    velYaw = velPitch = 0;
    lastInput = lastMove = time;
  }

  function pointerMove(dx, dy, time) {
    if (!dragging) return;
    const turnYaw = dx * DEG_PER_PX;
    const turnPitch = -dy * DEG_PER_PX;
    yaw = wrap(yaw + turnYaw);
    pitch = clampPitch(pitch + turnPitch);
    const dt = (time - lastMove) / 1000;
    if (dt > 0) {
      // Smoothed, so one jittery event does not decide the throw.
      velYaw = clamp(0.8 * (turnYaw / dt) + 0.2 * velYaw, -MAX_DEG_PER_S, MAX_DEG_PER_S);
      velPitch = clamp(0.8 * (turnPitch / dt) + 0.2 * velPitch, -MAX_DEG_PER_S, MAX_DEG_PER_S);
    }
    lastInput = lastMove = time;
  }

  function pointerUp(time) {
    if (!dragging) return;
    dragging = false;
    if (!inertia || time - lastMove > HOLD_MS) velYaw = velPitch = 0;
    lastInput = time;
  }

  // nx and ny run from -1 to 1 across the stage; 0, 0 is the centre.
  function setTilt(nx, ny) {
    if (!tilt) return;
    tiltTargetX = clamp(nx, -1, 1);
    tiltTargetY = clamp(ny, -1, 1);
  }

  function step(dtMs, now) {
    const dt = clamp(dtMs / 1000, 0, MAX_STEP_S);

    if (tilt) {
      const follow = 1 - Math.exp(-dt / TILT_TAU_S);
      tiltX += (tiltTargetX - tiltX) * follow;
      tiltY += (tiltTargetY - tiltY) * follow;
      if (Math.abs(tiltTargetX - tiltX) < 0.001) tiltX = tiltTargetX;
      if (Math.abs(tiltTargetY - tiltY) < 0.001) tiltY = tiltTargetY;
    }

    if (dragging) return;

    if (velYaw || velPitch) {
      yaw = wrap(yaw + velYaw * dt);
      pitch = clampPitch(pitch + velPitch * dt);
      if (Math.abs(pitch) === PITCH_LIMIT) velPitch = 0;
      const decay = Math.exp(-dt / INERTIA_TAU_S);
      velYaw *= decay;
      velPitch *= decay;
      if (Math.abs(velYaw) < STOP_DEG_PER_S) velYaw = 0;
      if (Math.abs(velPitch) < STOP_DEG_PER_S) velPitch = 0;
      if (velYaw || velPitch) return;
      // The sway waits its full idle time from the moment the throw ends.
      lastInput = now;
      swayClock = null;
      return;
    }

    const idle = now - lastInput - IDLE_MS;
    if (autoRotate && idle > 0) {
      // Starts on the curve where the laptop already is, so the sway picks up without a jump.
      if (swayClock === null) swayClock = Math.asin(clamp(yaw, -SWAY_DEG, SWAY_DEG) / SWAY_DEG) / SWAY_RATE;
      swayClock += dt;
      const target = SWAY_DEG * Math.sin(SWAY_RATE * swayClock);
      // Eases in, so the movement starts gently instead of snapping to full speed.
      const t = Math.min(1, idle / AUTO_EASE_MS);
      const ramp = t * t * (3 - 2 * t);
      const turn = wrap(target - yaw) * (1 - Math.exp(-dt * SWAY_FOLLOW_PER_S));
      yaw = wrap(yaw + clamp(turn, -SWAY_MAX_DEG_PER_S * dt, SWAY_MAX_DEG_PER_S * dt) * ramp);
      pitch += (REST.pitch - pitch) * (1 - Math.exp(-dt * ramp));
    }
  }

  function pose() {
    return {
      yaw: wrap(yaw + tiltX * TILT_DEG),
      pitch: clampPitch(pitch - tiltY * TILT_DEG),
      tiltX,
      tiltY,
    };
  }

  function isSettled() {
    return !dragging && !velYaw && !velPitch && !autoRotate
      && tiltX === tiltTargetX && tiltY === tiltTargetY;
  }

  return { configure, pointerDown, pointerMove, pointerUp, setTilt, step, pose, isSettled };
}
