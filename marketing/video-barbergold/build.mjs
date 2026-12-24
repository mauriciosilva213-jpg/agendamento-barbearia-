// Gera o vídeo vertical (1080x1920) de apresentação da BarberGold.
// Uso: node build.mjs   (requer ffmpeg-static instalado em node_modules)
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const tmp = join(dir, 'tmp');
mkdirSync(tmp, { recursive: true });

const DOURADO = '0xE0A526';
const BRANCO = '0xFFFFFF';
const FUNDO = '0x0E0E0E';
const SAIDA = 'barbergold-video-vertical.mp4';
const DURACAO_MINIMA = 9; // segundos por cena (6 cenas ~ 60s)

// Cada cena: fala (narração PT-BR), linhas de texto e, opcionalmente, uma captura de tela.
const cenas = [
  {
    id: 's1',
    logo: true,
    fala: 'Sua barbearia ainda marca horário no WhatsApp ou no caderno?',
    linhas: [
      { t: 'Sua barbearia ainda', c: BRANCO, s: 84 },
      { t: 'marca horário no', c: BRANCO, s: 84 },
      { t: 'WhatsApp ou caderno?', c: DOURADO, s: 84 },
    ],
    y0: 760,
  },
  {
    id: 's2',
    fala: 'Cadeira vazia, cliente sem horário e mensagem que nunca termina. Isso acaba com a sua agenda.',
    linhas: [
      { t: 'Cadeira vazia.', c: DOURADO, s: 84 },
      { t: 'Cliente sem horário,', c: BRANCO, s: 84 },
      { t: 'mensagem sem fim.', c: BRANCO, s: 84 },
    ],
    y0: 720,
  },
  {
    id: 's3',
    fala: 'Com o BarberGold, sua barbearia ganha uma página própria, com o seu nome, o seu logo e os seus horários. O cliente agenda sozinho, a qualquer hora.',
    imagem: 'tmp/vitrine.png',
    imgY: 640,
    imgW: 900,
    linhas: [
      { t: 'Sua página própria', c: DOURADO, s: 72 },
      { t: 'para agendar', c: BRANCO, s: 72 },
    ],
    y0: 180,
  },
  {
    id: 's4',
    fala: 'Teste grátis por 14 dias, com todos os recursos do plano Gold Premium. Sem cartão de crédito e sem compromisso.',
    imagem: 'tmp/comercial.png',
    imgY: 640,
    imgW: 900,
    linhas: [
      { t: '14 dias grátis', c: DOURADO, s: 72 },
      { t: 'sem cartão de crédito', c: BRANCO, s: 72 },
    ],
    y0: 180,
  },
  {
    id: 's5',
    fala: 'Quem trabalha sozinho começa no plano Start, por 29 reais e 90 centavos ao mês.',
    linhas: [
      { t: 'Plano Start', c: DOURADO, s: 92 },
      { t: 'R$ 29,90 por mês', c: BRANCO, s: 84 },
      { t: 'para 1 barbeiro', c: BRANCO, s: 64 },
    ],
    y0: 720,
  },
  {
    id: 's6',
    logo: true,
    fala: 'Acesse barbergold ponto supplymasteracademy ponto com ponto br e comece seu teste grátis hoje.',
    linhas: [
      { t: 'Comece seu', c: BRANCO, s: 84 },
      { t: 'teste grátis hoje', c: DOURADO, s: 84 },
      { t: 'barbergold.supplymasteracademy.com.br', c: BRANCO, s: 40 },
    ],
    y0: 760,
  },
];

function duracaoArquivo(arquivo) {
  const r = spawnSync(ffmpegPath, ['-i', arquivo], { cwd: dir, encoding: 'utf8' });
  const m = /Duration:\s*(\d+):(\d+):(\d+\.\d+)/.exec(r.stderr);
  if (!m) throw new Error(`Não foi possível ler a duração de ${arquivo}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function rodarFfmpeg(args) {
  const r = spawnSync(ffmpegPath, ['-y', '-hide_banner', '-loglevel', 'error', ...args], {
    cwd: dir,
    encoding: 'utf8',
  });
  if (r.status !== 0) {
    throw new Error(`ffmpeg falhou:\n${r.stderr}`);
  }
}

// 1) Recortes das capturas (até a conversa da Maria, que cobre a parte de baixo).
for (const [origem, destino] of [
  ['capturas/vitrine.png', 'tmp/vitrine.png'],
  ['capturas/comercial.png', 'tmp/comercial.png'],
]) {
  rodarFfmpeg(['-i', origem, '-vf', 'crop=1080:1300:0:0', destino]);
}
copyFileSync(join(dir, '..', '..', 'public', 'brand', 'barbergold-logo-horizontal.png'), join(dir, 'logo.png'));
copyFileSync('C:\\Windows\\Fonts\\arialbd.ttf', join(dir, 'arialbd.ttf'));

// 2) Narração PT-BR (voz Microsoft Maria) via SAPI do Windows.
const itensTts = cenas.map((c) => ({ saida: resolve(tmp, `${c.id}.wav`), texto: c.fala }));
const jsonTts = join(tmp, 'narracao.json');
writeFileSync(jsonTts, JSON.stringify(itensTts), 'utf8');
const ps = spawnSync(
  'powershell',
  ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(dir, 'tts.ps1'), '-Json', jsonTts],
  { cwd: dir, encoding: 'utf8' },
);
if (ps.status !== 0) throw new Error(`Falha na narração:\n${ps.stderr}`);
for (const c of cenas) {
  if (!existsSync(join(tmp, `${c.id}.wav`))) throw new Error(`Narração ausente: ${c.id}`);
}

// 3) Renderiza cada cena: fundo, textos, captura, fade e narração.
const clipes = [];
for (const cena of cenas) {
  const narracao = duracaoArquivo(join(tmp, `${cena.id}.wav`));
  const dur = Math.max(narracao + 1.2, DURACAO_MINIMA);

  const entradas = ['-f', 'lavfi', '-i', `color=c=${FUNDO}:s=1080x1920:r=30:d=${dur.toFixed(2)}`];
  const filtros = [];
  let n = 1;
  let atual = '[0:v]';
  let rot = 0;
  const novo = (prefixo) => `[${prefixo}${rot++}]`;

  filtros.push(`${atual}drawbox=x=0:y=0:w=iw:h=14:color=${DOURADO}:t=fill${novo('bar')}`);
  atual = `[bar${rot - 1}]`;

  if (cena.imagem) {
    entradas.push('-loop', '1', '-i', cena.imagem);
    filtros.push(`[${n}:v]scale=${cena.imgW}:-1${novo('im')}`);
    const im = `[im${rot - 1}]`;
    filtros.push(`${atual}${im}overlay=(W-w)/2:${cena.imgY}${novo('base')}`);
    atual = `[base${rot - 1}]`;
    n++;
  }

  if (cena.logo) {
    entradas.push('-loop', '1', '-i', join(dir, 'logo.png'));
    filtros.push(`[${n}:v]scale=640:-1${novo('lg')}`);
    const lg = `[lg${rot - 1}]`;
    filtros.push(`${atual}${lg}overlay=(W-w)/2:300${novo('base')}`);
    atual = `[base${rot - 1}]`;
    n++;
  }

  let y = cena.y0;
  cena.linhas.forEach((linha, j) => {
    const arquivoTexto = `tmp/${cena.id}_${j}.txt`;
    writeFileSync(join(dir, arquivoTexto), linha.t, 'utf8');
    filtros.push(
      `${atual}drawtext=fontfile=arialbd.ttf:textfile=${arquivoTexto}:fontcolor=${linha.c}:fontsize=${linha.s}:x=(w-text_w)/2:y=${y}${novo('txt')}`,
    );
    atual = `[txt${rot - 1}]`;
    y += linha.s + 26;
  });

  filtros.push(
    `${atual}fade=t=in:st=0:d=0.4,fade=t=out:st=${(dur - 0.4).toFixed(2)}:d=0.4[vout]`,
  );

  entradas.push('-i', join(tmp, `${cena.id}.wav`));
  filtros.push(`[${n}:a]apad[aout]`);

  const clipe = `tmp/${cena.id}.mp4`;
  rodarFfmpeg([
    ...entradas,
    '-filter_complex',
    filtros.join(';'),
    '-map',
    '[vout]',
    '-map',
    '[aout]',
    '-t',
    dur.toFixed(2),
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-r',
    '30',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    clipe,
  ]);
  clipes.push({ clipe, dur });
  console.log(`cena ${cena.id}: ${dur.toFixed(2)}s`);
}

// 4) Concatena as cenas no vídeo final.
writeFileSync(
  join(tmp, 'lista.txt'),
  clipes.map((c) => `file '${c.clipe.replace('tmp/', '')}'`).join('\n'),
  'utf8',
);
rodarFfmpeg(['-f', 'concat', '-safe', '0', '-i', 'tmp/lista.txt', '-c', 'copy', SAIDA]);

const total = clipes.reduce((s, c) => s + c.dur, 0);
console.log(`Pronto: ${SAIDA} (${total.toFixed(1)}s)`);
