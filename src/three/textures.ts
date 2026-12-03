import * as THREE from 'three';
import { ContainerFinishOption } from '../types/scene';

function hexFromNumber(num: number): string {
  return '#' + num.toString(16).padStart(6, '0');
}

function drawRoundedLogoMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.fillStyle = color;
  const r = size * 0.28;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x + size, y + size - r);
  ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createContainerSideTexture(
  finish: ContainerFinishOption,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const baseHex = hexFromNumber(finish.bodyColor);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle vertical metallic sheet variation
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(15,23,42,0.07)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle welded panel vertical seam lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 10; i++) {
    const px = (canvas.width / 10) * i;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, canvas.height);
    ctx.stroke();
  }

  // Left-side Wiseships brand lockup (echoing Image 2 cleanly)
  drawRoundedLogoMark(ctx, 210, 148, 86, finish.logoPrimary);

  ctx.fillStyle = finish.logoText;
  ctx.font = '700 54px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  const wordmark = 'W I S E S H I P S';
  ctx.fillText(wordmark, 326, 192);

  // Signature bottom-left blue/accent indicator stripe
  const accentHex = hexFromNumber(finish.accentColor);
  const stripeGrad = ctx.createLinearGradient(210, 0, 420, 0);
  stripeGrad.addColorStop(0, accentHex);
  stripeGrad.addColorStop(0.7, accentHex);
  stripeGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = stripeGrad;
  ctx.fillRect(210, 412, 210, 10);

  // Right-side ISO technical markings
  ctx.fillStyle = finish.logoText;
  ctx.globalAlpha = 0.86;
  ctx.font = '600 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('WSHU  482910  4', 1915, 118);
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText('45G1', 1915, 158);

  // Specification box
  ctx.globalAlpha = 0.72;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('MAX. GROSS   32,500 KG   71,650 LB', 1915, 214);
  ctx.fillText('TARE          3,780 KG    8,330 LB', 1915, 240);
  ctx.fillText('PAYLOAD      28,720 KG   63,320 LB', 1915, 266);
  ctx.fillText('CU. CAP.      76.4 m3   2,700 CU.FT', 1915, 292);
  ctx.globalAlpha = 1;

  // Bottom safety conspicuity micro-markers
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(1720, 412, 195, 6);
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContainerDoorTexture(
  finish: ContainerFinishOption,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = hexFromNumber(finish.bodyColor);
  ctx.fillRect(0, 0, 512, 512);

  // Door spec decal on upper right
  ctx.fillStyle = finish.logoText;
  ctx.globalAlpha = 0.85;
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('WSHU 482910 4', 460, 86);
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('45G1', 460, 118);
  ctx.globalAlpha = 0.65;
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('MAX GROSS 32,500 KG', 460, 158);
  ctx.fillText('TARE       3,780 KG', 460, 180);
  ctx.globalAlpha = 1;

  // Caution stripe near bottom
  ctx.fillStyle = hexFromNumber(finish.accentColor);
  ctx.globalAlpha = 0.65;
  ctx.fillRect(48, 444, 416, 8);
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createSteelBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed metal noise lines
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 4 + Math.random() * 24;
    const v = 118 + Math.floor(Math.random() * 22);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, w, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 2);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContainerFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8c6b4a';
  ctx.fillRect(0, 0, 1024, 512);

  const plankCount = 12;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const tone = 128 + ((p * 17) % 24) - 12;
    ctx.fillStyle = `rgb(${tone + 14}, ${tone - 14}, ${tone - 42})`;
    ctx.fillRect(0, p * plankH + 1, 1024, plankH - 2);

    // Subtle wood grain streaks
    ctx.fillStyle = 'rgba(60, 38, 20, 0.14)';
    for (let g = 0; g < 14; g++) {
      const gy = p * plankH + 4 + Math.random() * (plankH - 8);
      ctx.fillRect(0, gy, 1024, 1.5);
    }

    // Countersunk fastener rows
    ctx.fillStyle = 'rgba(35, 30, 28, 0.35)';
    for (let bx = 48; bx < 1024; bx += 128) {
      ctx.beginPath();
      ctx.arc(bx, p * plankH + plankH * 0.28, 2.2, 0, Math.PI * 2);
      ctx.arc(bx, p * plankH + plankH * 0.72, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createCargoBoxTexture(
  variant: 'kraft' | 'light' | 'priority',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bg =
    variant === 'kraft' ? '#d4b48c' : variant === 'light' ? '#e7dcc8' : '#cbd5e1';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cardboard edge border
  ctx.strokeStyle = 'rgba(71, 52, 33, 0.16)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 496);

  // Center packing tape seam
  ctx.fillStyle = variant === 'priority' ? 'rgba(37, 99, 235, 0.25)' : 'rgba(180, 148, 106, 0.55)';
  ctx.fillRect(0, 236, 512, 40);

  // Shipping manifest label (white sticker with crisp barcode)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(46, 52, 196, 134);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 52, 196, 134);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('WISESHIPS OPS', 62, 78);
  ctx.fillStyle = '#475569';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('LOT: WSH-40HC', 62, 100);
  ctx.fillText('WT: 680 KG · VER', 62, 118);

  // Barcode stripes
  ctx.fillStyle = '#0f172a';
  let bx = 62;
  for (let i = 0; i < 28; i++) {
    const bw = i % 3 === 0 ? 4 : i % 2 === 0 ? 2 : 3;
    ctx.fillRect(bx, 134, bw, 34);
    bx += bw + (i % 4 === 0 ? 4 : 2);
  }

  // Handling icons (bottom-right)
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.lineWidth = 3;
  // This way up arrows
  ctx.beginPath();
  ctx.moveTo(410, 430);
  ctx.lineTo(410, 392);
  ctx.moveTo(400, 402);
  ctx.lineTo(410, 390);
  ctx.lineTo(420, 402);
  ctx.moveTo(436, 430);
  ctx.lineTo(436, 392);
  ctx.moveTo(426, 402);
  ctx.lineTo(436, 390);
  ctx.lineTo(446, 402);
  ctx.stroke();
  ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.fillRect(398, 438, 52, 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createWoodPalletTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c89e68';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(120, 78, 36, 0.18)';
  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * 256;
    ctx.fillRect(0, y, 256, 1 + (i % 2));
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export interface ScannerScreenHandle {
  texture: THREE.CanvasTexture;
  update: (data: {
    status: string;
    palletCode: string;
    loaded: number;
    total: number;
    verified: boolean;
  }) => void;
}

export function createScannerDisplayTexture(maxAnisotropy: number): ScannerScreenHandle {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  let lastSignature = '';

  const update = (data: {
    status: string;
    palletCode: string;
    loaded: number;
    total: number;
    verified: boolean;
  }) => {
    const sig = `${data.status}|${data.palletCode}|${data.loaded}|${data.total}|${data.verified}`;
    if (sig === lastSignature) return;
    lastSignature = sig;

    ctx.fillStyle = '#09111e';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle crisp border
    ctx.strokeStyle = data.verified ? '#10b981' : '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 240);

    // Top bar
    ctx.fillStyle = '#111c2e';
    ctx.fillRect(12, 12, 488, 46);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CONTROL DE ESTIBA · ARCO RFID', 28, 41);

    // Status pill inside 3D screen
    ctx.fillStyle = data.verified ? '#059669' : '#0284c7';
    ctx.fillRect(366, 20, 120, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(data.verified ? 'VERIFICADO' : 'EN CURSO', 426, 40);

    // Main readout
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.status, 28, 112);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(`UNIDAD: ${data.palletCode}`, 28, 152);

    // Progress bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(28, 182, 456, 20);
    const pct = Math.max(0, Math.min(1, data.loaded / Math.max(1, data.total)));
    ctx.fillStyle = data.verified ? '#10b981' : '#3b82f6';
    ctx.fillRect(28, 182, 456 * pct, 20);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 17px "JetBrains Mono", monospace';
    ctx.fillText(`PALLETS: ${data.loaded} / ${data.total}`, 28, 226);
    ctx.textAlign = 'right';
    ctx.fillText(`OCUPACIÓN ${Math.round(pct * 100)}%`, 484, 226);

    texture.needsUpdate = true;
  };

  update({
    status: 'SISTEMA LISTO',
    palletCode: 'WSHU-482910',
    loaded: 6,
    total: 10,
    verified: false,
  });

  return { texture, update };
}

export function createBayFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Clean corporate industrial epoxy resin deck
  ctx.fillStyle = '#e8edf3';
  ctx.fillRect(0, 0, 2048, 1024);

  // Darker warehouse interior aisle zone on right half (X > 3.8m)
  ctx.fillStyle = '#dfe6ef';
  ctx.fillRect(1180, 0, 868, 1024);

  // Subtle concrete slab expansion joints
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 2;
  for (let x = 128; x < 2048; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }
  for (let y = 128; y < 1024; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(2048, y);
    ctx.stroke();
  }

  // Dock wall threshold line separating exterior container bay vs interior warehouse floor
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(1148, 0, 14, 1024);

  // Exterior container bay markings (left half)
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 5;
  ctx.setLineDash([24, 14]);
  ctx.strokeRect(126, 290, 1005, 444);
  ctx.setLineDash([]);

  // Wheel guide paint tracks inside container bay
  ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
  ctx.fillRect(150, 326, 955, 16);
  ctx.fillRect(150, 682, 955, 16);

  // Warehouse forklift maneuvering zone & safety perimeter
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.strokeRect(1230, 196, 650, 632);

  // Subtle green pedestrian safety walkway along front edge (bottom of canvas)
  ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
  ctx.fillRect(1180, 864, 840, 92);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.strokeRect(1180, 864, 840, 92);

  // Zebra crosswalk stripes near supervisor station
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let zx = 1215; zx <= 1565; zx += 50) {
    ctx.fillRect(zx, 878, 24, 64);
  }

  // Directional chevrons inside forklift maneuvering apron
  ctx.fillStyle = 'rgba(234, 179, 8, 0.2)';
  for (let cx = 1310; cx <= 1650; cx += 115) {
    ctx.beginPath();
    ctx.moveTo(cx + 32, 482);
    ctx.lineTo(cx, 512);
    ctx.lineTo(cx + 32, 542);
    ctx.lineTo(cx + 54, 542);
    ctx.lineTo(cx + 22, 512);
    ctx.lineTo(cx + 54, 482);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp industrial bay stencils
  ctx.fillStyle = '#475569';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText('ANDÉN 04 · CONTENEDOR 40HC', 138, 266);
  ctx.fillText('ALMACÉN CENTRAL · ZONA DE ESTIBA', 1236, 176);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createWarehouseSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 256);

  // Top & bottom crisp corporate accent bar
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 242, 1024, 14);

  // Wiseships geometric mark
  drawRoundedLogoMark(ctx, 56, 74, 96, '#38bdf8');

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('WISESHIPS LOGISTICS', 180, 102);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('CENTRO DE DISTRIBUCIÓN · ANDÉN DE CARGA 04', 180, 158);

  // Right bay badge
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(838, 66, 134, 120);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(838, 66, 134, 120);
  ctx.fillStyle = '#38bdf8';
  ctx.textAlign = 'center';
  ctx.font = '700 54px "JetBrains Mono", monospace';
  ctx.fillText('04', 905, 118);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('CARGA', 905, 162);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#0f172a';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(3, 1);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 128, 32, 256, 128, 240);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createHighwayRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Clean slate-graphite highway asphalt
  ctx.fillStyle = '#364152';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle asphalt aggregate texture noise
  for (let i = 0; i < 4200; i++) {
    const x = (i * 197) % 1024;
    const y = (i * 313 + Math.floor(i / 6) * 19) % 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(15,23,42,0.07)';
    ctx.fillRect(x, y, 3, 2);
  }

  // Subtle tire-wear wheel tracks in both lanes
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(0, 220, 1024, 70);
  ctx.fillRect(0, 340, 1024, 70);
  ctx.fillRect(0, 610, 1024, 70);
  ctx.fillRect(0, 730, 1024, 70);

  // Outer white shoulder edge stripes
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 62, 1024, 16);
  ctx.fillRect(0, 946, 1024, 16);

  // Center double yellow highway divider
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 496, 1024, 12);
  ctx.fillRect(0, 516, 1024, 12);

  // Dashed lane dividers in each direction (seamless across 1024px repeat)
  ctx.fillStyle = '#f8fafc';
  for (let dx = 40; dx < 1024; dx += 256) {
    ctx.fillRect(dx, 286, 128, 12);
    ctx.fillRect(dx, 726, 128, 12);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(16, 1);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createHighwayGantrySignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Highway green corporate logistics overhead sign
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('CORREDOR LOGÍSTICO · RUTA 04', 56, 88);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.fillText('PUERTO / CENTRO DE DISTRIBUCIÓN  ->  EN TRÁNSITO', 56, 166);

  // Directional down arrow badge on right
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(880, 54, 92, 148);
  ctx.fillStyle = '#065f46';
  ctx.font = '700 64px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('↓', 926, 132);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createTruckCabTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 512);

  // Dynamic corporate blue diagonal livery stripe
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.lineTo(1024, 270);
  ctx.lineTo(1024, 338);
  ctx.lineTo(0, 428);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 430, 1024, 82);

  drawRoundedLogoMark(ctx, 180, 146, 72, '#0f172a');
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('WISESHIPS', 276, 182);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('FLEET · UNIT WS-408', 276, 224);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createAsphaltBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = (i * 173 + Math.floor(i / 17) * 23) % 512;
    const y = (i * 269 + Math.floor(i / 11) * 31) % 512;
    const v = 100 + ((i * 53) % 60);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(32, 3);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createTireTreadBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 256, 256);

  // Circumferential tread channels and chevron shoulder lugs
  ctx.fillStyle = '#b8b8b8';
  for (let y = 0; y < 256; y += 24) {
    ctx.fillRect(16, y, 52, 14);
    ctx.fillRect(88, y + 6, 80, 14);
    ctx.fillRect(188, y, 52, 14);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 5);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createHeadlightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 128);
  // Conical feathered beam spreading from right (x=256, bumper) toward left (x=0, road ahead)
  const grad = ctx.createRadialGradient(246, 64, 8, 120, 64, 210);
  grad.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
  grad.addColorStop(0.35, 'rgba(254, 249, 195, 0.28)');
  grad.addColorStop(0.75, 'rgba(254, 249, 195, 0.07)');
  grad.addColorStop(1, 'rgba(254, 249, 195, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(256, 46);
  ctx.lineTo(0, 4);
  ctx.lineTo(0, 124);
  ctx.lineTo(256, 82);
  ctx.closePath();
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createTrailerSkirtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle metallic gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(15,23,42,0.12)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Corporate deep navy accent band
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 42);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 42, 1024, 14);

  // Dedicated fleet stencil
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('WISESHIPS DEDICATED FLEET', 64, 126);

  ctx.fillStyle = '#475569';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('INTERMODAL AIR-RIDE · GPS TRACKED', 64, 174);

  // Red & white DOT reflective conspicuity tape along bottom edge
  for (let x = 0; x < 1024; x += 64) {
    ctx.fillStyle = (x / 64) % 2 === 0 ? '#dc2626' : '#f8fafc';
    ctx.fillRect(x, 224, 64, 20);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}



