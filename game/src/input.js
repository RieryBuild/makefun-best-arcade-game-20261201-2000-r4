// PAPER SKY — keyboard + mouse input. The plane steers toward the mouse
// when the pointer is over the canvas; arrow keys (or WASD) thrust.
// Space starts the game / restarts after game over. P pauses. R restarts.
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    mouseX: 220, mouseY: 360, mouseActive: false,
    started: false,      // set on click / Space (main.js reads + clears it)
    pausePressed: false,
    restartPressed: false,
  };
  const keys = {};
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.up = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'Space') { input.started = true; e.preventDefault(); }
    if (e.code === 'KeyP') input.pausePressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouseActive = true;
  });
  canvas.addEventListener('mouseleave', () => { input.mouseActive = false; });
  canvas.addEventListener('mousedown', () => { input.started = true; });
  return input;
}
