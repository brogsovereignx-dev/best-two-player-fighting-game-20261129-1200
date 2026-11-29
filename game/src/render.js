// EMBER CLASH — rendering: the sunset rooftop stage, the two code-drawn
// fighters in every pose, health bars, meter, timer, banners and particles.
// Everything is drawn with canvas paths; no images are loaded.
import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, MAX_HEALTH, MOVES, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { bodyHeight, meterFraction } from './fighters.js';
import { SCREEN_FIGHT, SCREEN_PAUSED, SCREEN_TITLE } from './world.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1 };

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const s = Math.min(w / VIEW_WIDTH, h / VIEW_HEIGHT);
    scale.x = s * dpr;
    scale.y = s * dpr;
  }
  resize();
  window.addEventListener('resize', resize);

  function drawStage(world) {
    // Sunset sky.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    sky.addColorStop(0, '#2b1a4e');
    sky.addColorStop(0.45, '#7a2d5e');
    sky.addColorStop(0.72, '#e8632c');
    sky.addColorStop(1, '#ffb347');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    // Sun.
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(640, 420, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 138, 0.35)';
    ctx.beginPath();
    ctx.arc(640, 420, 120, 0, Math.PI * 2);
    ctx.fill();
    // Mountain silhouettes.
    ctx.fillStyle = '#4a2350';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(180, 380); ctx.lineTo(340, 560);
    ctx.lineTo(520, 340); ctx.lineTo(700, 560);
    ctx.lineTo(880, 400); ctx.lineTo(1060, 560);
    ctx.lineTo(1200, 430); ctx.lineTo(1280, 560);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#33183e';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(240, 470); ctx.lineTo(470, 600);
    ctx.lineTo(760, 450); ctx.lineTo(1020, 600);
    ctx.lineTo(1280, 480); ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    // Torii gate on the left, paper lanterns on the right.
    drawTorii(150, 470);
    drawLantern(1130, 430);
    drawLantern(1195, 460);
    // Rooftop floor: wooden planks with a red carpet strip.
    ctx.fillStyle = '#5d3a24';
    ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, VIEW_HEIGHT - FLOOR_Y);
    ctx.fillStyle = '#6e452c';
    for (let x = 0; x < VIEW_WIDTH; x += 86) ctx.fillRect(x, FLOOR_Y, 4, VIEW_HEIGHT - FLOOR_Y);
    ctx.fillStyle = '#8c2f2f';
    ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 10);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(0, FLOOR_Y + 10, VIEW_WIDTH, 3);
    // Drifting embers.
    for (const e of world.embers) {
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(world.time * 2 + e.phase));
      ctx.fillStyle = '#ffcf7a';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTorii(x, y) {
    ctx.fillStyle = '#7a1f1f';
    ctx.fillRect(x - 70, y, 140, 12);
    ctx.fillRect(x - 58, y + 34, 116, 10);
    ctx.fillRect(x - 48, y + 12, 12, 96);
    ctx.fillRect(x + 36, y + 12, 12, 96);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(x - 78, y - 12, 156, 10);
  }

  function drawLantern(x, y) {
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 46);
    ctx.lineTo(x, y - 14);
    ctx.stroke();
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.ellipse(x, y, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(x, y, 10, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(x - 8, y - 30, 16, 6);
    ctx.fillRect(x - 8, y + 24, 16, 6);
  }

  /** Draw one fighter: pose depends on state, facing flips the drawing. */
  function drawFighter(f, time) {
    const d = f.def;
    const h = bodyHeight(f);
    const feetY = f.y;
    const topY = feetY - h;
    const flash = f.flash > 0;
    ctx.save();
    ctx.translate(f.x, feetY);
    ctx.scale(f.facing, 1);
    if (f.state === 'ko') {
      // Lying flat on the rooftop.
      ctx.rotate(-Math.PI / 2 + 0.08);
      ctx.translate(0, -h * 0.32);
    } else if (f.state === 'jump') {
      ctx.translate(0, -6);
    } else if (f.state === 'walk') {
      ctx.translate(0, Math.sin(f.walkPhase) * 2);
    } else if (f.state === 'idle') {
      ctx.translate(0, Math.sin(time * 3 + f.slot * 2) * 2);
    } else if (f.state === 'crouch' || f.state === 'block') {
      ctx.translate(0, 4);
    }
    if (f.state === 'hit') ctx.translate(-f.facing * 0 + (Math.random() - 0.5) * 4, 0);

    const body = d.body;
    const dark = d.dark;
    const light = d.light;
    const accent = d.accent;

    if (d.id === 'kora') drawKora(body, dark, light, accent, f, h, topY, feetY);
    else drawVex(body, dark, light, accent, f, h, topY, feetY);
    if (flash) {
      // Impact flash: a translucent white pass over the same silhouette, so
      // the fighter still reads while the hit lands.
      ctx.save();
      ctx.globalAlpha = 0.55;
      if (d.id === 'kora') drawKora('#ffffff', '#ffffff', '#ffffff', '#ffffff', f, h, topY, feetY);
      else drawVex('#ffffff', '#ffffff', '#ffffff', '#ffffff', f, h, topY, feetY);
      ctx.restore();
    }
    ctx.restore();

    // Block shield arc, drawn unflipped in world space.
    if (f.state === 'block' || f.state === 'blockstun') {
      ctx.save();
      ctx.strokeStyle = 'rgba(191, 233, 255, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(f.x + f.facing * 34, f.y - h * 0.55, 52, -Math.PI / 2.6, Math.PI / 2.6);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(191, 233, 255, 0.35)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(f.x + f.facing * 34, f.y - h * 0.55, 52, -Math.PI / 2.6, Math.PI / 2.6);
      ctx.stroke();
      ctx.restore();
    }
  }

  // KORA the ember fox: pointed ears, bushy tail, orange. Attack poses stretch
  // the front arm forward; the special lunge trails flame.
  function drawKora(body, dark, light, accent, f, h, topY, feetY) {
    const crouch = f.state === 'crouch' || f.state === 'block';
    const hipY = -h * 0.42;
    // Tail.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-14, hipY + 6);
    ctx.quadraticCurveTo(-58, hipY - 26, -46, hipY - 58);
    ctx.quadraticCurveTo(-30, hipY - 66, -22, hipY - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-46, hipY - 58);
    ctx.quadraticCurveTo(-34, hipY - 66, -26, hipY - 48);
    ctx.quadraticCurveTo(-36, hipY - 44, -46, hipY - 58);
    ctx.closePath();
    ctx.fill();
    // Legs.
    const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    ctx.fillStyle = dark;
    ctx.fillRect(-12 + legSwing * 0.4, hipY + 34, 12, -hipY - 34 + (crouch ? 10 : 0));
    ctx.fillRect(2 - legSwing * 0.4, hipY + 34, 12, -hipY - 34 + (crouch ? 10 : 0));
    // Torso.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-20, hipY + 36);
    ctx.quadraticCurveTo(-26, hipY - 30, -12, hipY - 44);
    ctx.lineTo(12, hipY - 44);
    ctx.quadraticCurveTo(26, hipY - 30, 20, hipY + 36);
    ctx.closePath();
    ctx.fill();
    // Belly blaze.
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-10, hipY + 34);
    ctx.quadraticCurveTo(-14, hipY - 20, -4, hipY - 36);
    ctx.lineTo(8, hipY - 36);
    ctx.quadraticCurveTo(12, hipY - 10, 10, hipY + 34);
    ctx.closePath();
    ctx.fill();
    // Arms: pose by state.
    drawFoxArm(f, body, dark, accent, hipY);
    // Head with fox ears.
    const headY = hipY - 62;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-16, headY + 8);
    ctx.lineTo(-22, headY - 26);
    ctx.lineTo(-6, headY - 10);
    ctx.lineTo(6, headY - 10);
    ctx.lineTo(22, headY - 26);
    ctx.lineTo(16, headY + 8);
    ctx.quadraticCurveTo(0, headY + 20, -16, headY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-6, headY + 6);
    ctx.lineTo(2, headY + 2);
    ctx.lineTo(10, headY + 6);
    ctx.quadraticCurveTo(2, headY + 14, -6, headY + 6);
    ctx.closePath();
    ctx.fill();
    // Eye and snout.
    ctx.fillStyle = '#1d0f08';
    ctx.beginPath();
    ctx.arc(8, headY - 2, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(14, headY + 6);
    ctx.lineTo(24, headY + 9);
    ctx.lineTo(14, headY + 12);
    ctx.closePath();
    ctx.fill();
    // Special lunge flame trail.
    if (f.state === 'attack' && f.move === 'special') {
      ctx.fillStyle = 'rgba(255, 122, 44, 0.75)';
      ctx.beginPath();
      ctx.moveTo(-20, hipY - 10);
      ctx.quadraticCurveTo(-70, hipY - 30, -95, hipY - 8);
      ctx.quadraticCurveTo(-60, hipY + 4, -20, hipY + 6);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawFoxArm(f, body, dark, accent, hipY) {
    ctx.fillStyle = body;
    const attacking = f.state === 'attack';
    const frame = f.moveFrame || 0;
    const move = f.move ? MOVES[f.move] : null;
    const extended = attacking && move && frame > move.startup && frame <= move.startup + move.active;
    const winding = attacking && move && frame <= move.startup;
    if (extended) {
      // Punch / heavy kick stretched forward.
      const reach = f.move === 'jab' ? 62 : f.move === 'heavy' ? 78 : 84;
      ctx.fillRect(10, hipY - 34, reach, 13);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(10 + reach, hipY - 27, 9, 0, Math.PI * 2);
      ctx.fill();
      if (f.move === 'special') {
        ctx.fillStyle = 'rgba(255, 122, 44, 0.85)';
        ctx.beginPath();
        ctx.arc(10 + reach + 8, hipY - 27, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (winding) {
      ctx.fillRect(-26, hipY - 30, 16, 11);
    } else {
      // Guard: fists up.
      ctx.fillRect(8, hipY - 36, 22, 11);
      ctx.fillRect(6, hipY - 18, 20, 11);
    }
    // Rear arm.
    ctx.fillStyle = dark;
    ctx.fillRect(-24, hipY - 28, 16, 11);
  }

  // VEX the storm heron: tall, teal, long beak and crest, long legs, wing arms.
  function drawVex(body, dark, light, accent, f, h, topY, feetY) {
    const crouch = f.state === 'crouch' || f.state === 'block';
    const hipY = -h * 0.38;
    const legLen = -hipY + (crouch ? 8 : 0);
    // Long legs.
    ctx.fillStyle = dark;
    const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 12 : 0;
    ctx.fillRect(-10 + legSwing * 0.4, hipY + 30, 8, legLen - 30);
    ctx.fillRect(4 - legSwing * 0.4, hipY + 30, 8, legLen - 30);
    // Body: sleek heron torso.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-16, hipY + 32);
    ctx.quadraticCurveTo(-22, hipY - 34, -8, hipY - 52);
    ctx.lineTo(10, hipY - 52);
    ctx.quadraticCurveTo(22, hipY - 30, 16, hipY + 32);
    ctx.closePath();
    ctx.fill();
    // Wing feathers on the back.
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-14, hipY - 20);
    ctx.quadraticCurveTo(-34, hipY - 44, -28, hipY - 66);
    ctx.quadraticCurveTo(-12, hipY - 56, -8, hipY - 30);
    ctx.closePath();
    ctx.fill();
    // Neck and head.
    const neckTop = hipY - 52;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(2, neckTop);
    ctx.quadraticCurveTo(14, neckTop - 26, 10, neckTop - 44);
    ctx.lineTo(20, neckTop - 44);
    ctx.quadraticCurveTo(24, neckTop - 20, 16, neckTop);
    ctx.closePath();
    ctx.fill();
    // Crest feathers.
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(6, neckTop - 40);
    ctx.quadraticCurveTo(-14, neckTop - 62, -26, neckTop - 58);
    ctx.quadraticCurveTo(-10, neckTop - 46, 4, neckTop - 36);
    ctx.closePath();
    ctx.fill();
    // Head + long beak.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(14, neckTop - 48, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(24, neckTop - 52);
    ctx.lineTo(52, neckTop - 46);
    ctx.lineTo(24, neckTop - 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d0f08';
    ctx.beginPath();
    ctx.arc(18, neckTop - 52, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Wing arm: pose by state.
    drawHeronWing(f, body, dark, accent, hipY);
  }

  function drawHeronWing(f, body, dark, accent, hipY) {
    const attacking = f.state === 'attack';
    const frame = f.moveFrame || 0;
    const move = f.move ? MOVES[f.move] : null;
    const extended = attacking && move && frame > move.startup && frame <= move.startup + move.active;
    const winding = attacking && move && frame <= move.startup;
    ctx.fillStyle = body;
    if (extended) {
      const reach = f.move === 'jab' ? 66 : f.move === 'heavy' ? 84 : 88;
      // Wing stretched into a sweeping strike.
      ctx.beginPath();
      ctx.moveTo(8, hipY - 44);
      ctx.lineTo(10 + reach, hipY - 50);
      ctx.lineTo(10 + reach, hipY - 30);
      ctx.lineTo(8, hipY - 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(10 + reach - 6, hipY - 48 + i * 9);
        ctx.lineTo(10 + reach + 16, hipY - 50 + i * 9);
        ctx.lineTo(10 + reach - 6, hipY - 40 + i * 9);
        ctx.closePath();
        ctx.fill();
      }
      if (f.move === 'special') {
        ctx.fillStyle = 'rgba(127, 231, 220, 0.7)';
        ctx.beginPath();
        ctx.arc(10 + reach + 10, hipY - 40, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (winding) {
      ctx.beginPath();
      ctx.moveTo(8, hipY - 44);
      ctx.lineTo(-18, hipY - 58);
      ctx.lineTo(-14, hipY - 40);
      ctx.lineTo(8, hipY - 26);
      ctx.closePath();
      ctx.fill();
    } else {
      // Wing folded at the side, tip up.
      ctx.beginPath();
      ctx.moveTo(8, hipY - 44);
      ctx.quadraticCurveTo(26, hipY - 30, 20, hipY - 8);
      ctx.quadraticCurveTo(10, hipY - 16, 8, hipY - 26);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.kind === 'text') {
        ctx.font = `bold ${p.size}px "Arial Black", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.colour;
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.kind === 'spark') {
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function healthBar(x, y, w, frac, flip, colour) {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-3, -3, w + 6, 26);
    ctx.fillStyle = '#3a1020';
    ctx.fillRect(0, 0, w, 20);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, colour);
    grad.addColorStop(1, '#ffe08a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, Math.max(0, w * frac), 20);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, 0, Math.max(0, w * frac), 6);
    ctx.restore();
  }

  function drawHud(world) {
    const [a, b] = world.fighters;
    // Health bars.
    healthBar(48, 30, 480, a.hp / MAX_HEALTH, false, '#ff5a3c');
    healthBar(1280 - 48 - 480, 30, 480, b.hp / MAX_HEALTH, true, '#1fa8a0');
    ctx.font = 'bold 26px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(a.def.name, 52, 84);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.name, 1228, 84);
    ctx.font = '14px Arial, sans-serif';
    ctx.fillStyle = '#ffd98a';
    ctx.textAlign = 'left';
    ctx.fillText(a.def.title, 52, 104);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.title, 1228, 104);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(60 + i * 26, 122, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < b.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(1220 - i * 26, 122, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Timer.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(640, 56, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(640, 56, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, world.timer)), 640, 70);
    // Meter bars (special ready at half).
    drawMeter(48, 132, 300, a);
    drawMeter(1280 - 48 - 300, 132, 300, b);
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = a.meter >= 50 ? a.def.accent : 'rgba(255,255,255,0.6)';
    ctx.textAlign = 'left';
    ctx.fillText(`SPECIAL ${a.def.specialName}${a.meter >= 50 ? ' — READY' : ''}`, 52, 158);
    ctx.fillStyle = b.meter >= 50 ? b.def.accent : 'rgba(255,255,255,0.6)';
    ctx.textAlign = 'right';
    ctx.fillText(`SPECIAL ${b.def.specialName}${b.meter >= 50 ? ' — READY' : ''}`, 1228, 158);
    // Combo counters.
    if (a.combo >= 2) drawCombo(a, 200, 240);
    if (b.combo >= 2) drawCombo(b, 1080, 240);
    // Round label.
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(`ROUND ${world.round}`, 640, 128);
  }

  function drawMeter(x, y, w, f) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, 12);
    const frac = meterFraction(f);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, f.def.body);
    grad.addColorStop(1, f.def.accent);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * frac, 8);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y - 2);
    ctx.lineTo(x + w / 2, y + 10);
    ctx.stroke();
  }

  function drawCombo(f, x, y) {
    ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.def.accent;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(`${f.combo} HITS!`, x, y);
    ctx.fillText(`${f.combo} HITS!`, x, y);
  }

  function banner(text, sub, big) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold ${big}px "Arial Black", Arial, sans-serif`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(text, 640, 330);
    const grad = ctx.createLinearGradient(0, 260, 0, 340);
    grad.addColorStop(0, '#ffe08a');
    grad.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = grad;
    ctx.fillText(text, 640, 330);
    if (sub) {
      ctx.font = 'bold 24px Arial, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.strokeText(sub, 640, 375);
      ctx.fillText(sub, 640, 375);
    }
    ctx.restore();
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(20, 8, 32, 0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 96px "Arial Black", Arial, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText('EMBER CLASH', 640, 190);
    const grad = ctx.createLinearGradient(0, 110, 0, 195);
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(0.55, '#ff7a2c');
    grad.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 640, 190);
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('A TWO-PLAYER FIGHTING GAME — ROOFTOP DUEL', 640, 232);
    ctx.font = '20px Arial, sans-serif';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText('KORA the Ember Fox  vs  VEX the Storm Heron', 640, 268);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(300, 300, 680, 150);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    ctx.strokeRect(300, 300, 680, 150);
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText('PLAYER 1 — KORA', 330, 332);
    ctx.fillText('PLAYER 2 — VEX', 700, 332);
    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText('A / D move · W jump · S block', 330, 360);
    ctx.fillText('F jab · G heavy · H special', 330, 386);
    ctx.fillText('← → move · ↑ jump · ↓ block', 700, 360);
    ctx.fillText(', jab · . heavy · / special', 700, 386);
    ctx.fillText('First to win 2 rounds takes the match. Special needs half a meter.', 330, 420);
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    const blink = Math.sin(world.time * 4) > -0.2;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 500);
    ctx.font = '18px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Press C for a CPU opponent · M sound on/off · P pause', 640, 536);
  }

  function drawMatchEnd(world) {
    ctx.fillStyle = 'rgba(20, 8, 32, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const winner = world.winner;
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px "Arial Black", Arial, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    const text = winner ? `${winner.def.name} WINS!` : 'DRAW!';
    ctx.strokeText(text, 640, 300);
    ctx.fillStyle = winner ? winner.def.accent : '#fff';
    ctx.fillText(text, 640, 300);
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    if (winner) ctx.fillText(`${winner.def.name} the ${winner.def.title} takes the rooftop — ${winner.roundsWon} rounds to ${world.fighters[1 - winner.slot].roundsWon}.`, 640, 350);
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    if (Math.sin(world.time * 4) > -0.2) ctx.fillText('PRESS ENTER FOR A REMATCH', 640, 420);
    ctx.font = '18px Arial, sans-serif';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText('Best of three rounds · first to 2 · 60-second timer', 640, 460);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 5, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    banner('PAUSED', 'Press P to keep fighting', 72);
  }

  return {
    draw(world, screen) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const s = Math.min(w / VIEW_WIDTH, h / VIEW_HEIGHT);
      const ox = (w - VIEW_WIDTH * s) / 2;
      const oy = (h - VIEW_HEIGHT * s) / 2;
      ctx.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
      const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
      ctx.save();
      ctx.translate(shakeX, shakeY);
      drawStage(world);
      for (const f of world.fighters) drawFighter(f, world.time);
      drawParticles(world);
      ctx.restore();
      if (screen !== SCREEN_TITLE) drawHud(world);
      if (world.bannerTime > 0 && world.banner) {
        const big = world.banner === 'K.O.!' ? 110 : 84;
        banner(world.banner, world.phase === 'intro' ? 'First to win 2 rounds' : null, big);
      }
      if (screen === SCREEN_TITLE) drawTitle(world);
      if (world.phase === 'matchEnd') drawMatchEnd(world);
      if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}
