// Capa ilustrada de cada música: desenho próprio, nas cores da marca, sempre o mesmo para o mesmo nome.
const Capas = (() => {
  const COR = [['#0E6B4B', '#FF7BAC', '#C8F169'], ['#FF7BAC', '#7A1743', '#FFF8EC'], ['#FFC94D', '#B4361F', '#FFF8EC'], ['#17406E', '#FFC94D', '#8AB8FF'], ['#C8F169', '#0E6B4B', '#FF7BAC'], ['#B4361F', '#FFC94D', '#FFF8EC'], ['#FFF1DC', '#0E6B4B', '#FF7F5C']];
  const roda = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * Math.PI * 2)).join(''), r1 = (x) => Math.round(x * 10) / 10;
  const DES = [
    (b, c) => `<circle cx="62" cy="62" r="46" fill="${b}"/>${roda(16, (_, a) => `<circle cx="${r1(62 + 45 * Math.cos(a))}" cy="${r1(62 + 45 * Math.sin(a))}" r="3.4" fill="${c}"/>`)}<circle cx="62" cy="62" r="36" fill="#FFF1DC"/>${[0, 1, 2, 3].map((i) => `<path d="M${-6 + i * 5} ${10 - i * 5}L${78 + i * 5} ${94 - i * 5}" stroke="#3A1D12" stroke-width="1.3"/>`).join('')}<path d="M68 86L86 68" stroke="#3A1D12" stroke-width="5" stroke-linecap="round"/>`, // banjo
    (b, c) => `<circle cx="50" cy="50" r="40" fill="${b}"/><circle cx="50" cy="50" r="28" fill="#FFF1DC"/>${roda(5, (_, a) => { const x = r1(50 + 34 * Math.cos(a - 1.57)), y = r1(50 + 34 * Math.sin(a - 1.57)); return `<g transform="rotate(${r1(a * 57.3)} ${x} ${y})"><rect x="${x - 10}" y="${y - 4.5}" width="20" height="3.6" rx="1.8" fill="${c}"/><rect x="${x - 10}" y="${y + 1}" width="20" height="3.6" rx="1.8" fill="${c}"/></g>`; })}`, // pandeiro
    (b, c) => Array.from({ length: 5 }, (_, i) => `<path d="M-10 ${8 + i * 24}q15 -16 30 0t30 0t30 0t30 0v11q-15 16 -30 0t-30 0t-30 0t-30 0z" fill="${i % 2 ? c : b}"/>`).join(''), // calçadão
    (b, c) => `<circle cx="50" cy="60" r="27" fill="${c}"/>${roda(18, (i, a) => `<path d="M50 60L${r1(50 + 90 * Math.cos(a - 0.09))} ${r1(60 + 90 * Math.sin(a - 0.09))}L${r1(50 + 90 * Math.cos(a + 0.09))} ${r1(60 + 90 * Math.sin(a + 0.09))}Z" fill="${b}"/>`)}<circle cx="50" cy="60" r="24" fill="${c}"/><path d="M-5 74q28 -18 55 0t55 0v30H-5z" fill="${b}"/>`, // sol na roda
    (b, c) => [[b, 0], [c, 17], ['#FFF8EC', 34], [b, 51]].map(([k, y]) => `<path d="M-10 ${y + 12}C24 ${y - 26} 44 ${y + 62} 110 ${y + 6}" fill="none" stroke="${k}" stroke-width="9.5"/>`).join(''), // fitas
    (b, c) => `<g transform="rotate(-24 50 50)"><rect x="14" y="30" width="66" height="50" rx="25" fill="${b}"/><ellipse cx="47" cy="36" rx="33" ry="17" fill="#FFF1DC"/><ellipse cx="47" cy="36" rx="33" ry="17" fill="none" stroke="${c}" stroke-width="4"/></g><path d="M52 34L96 4" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="51" cy="35" r="5" fill="${c}"/>`, // tamborim
    (b, c) => `<path d="M50 -5V105" stroke="#3A1D12" stroke-width="54"/>${[14, 38, 62, 86].map((y) => `<path d="M23 ${y}H77" stroke="#E9D9B8" stroke-width="2.6"/>`).join('')}${[31, 44, 56, 69].map((x) => `<path d="M${x} -5V105" stroke="#FFF1DC" stroke-width="1.2"/>`).join('')}<circle cx="31" cy="50" r="8.5" fill="${b}"/><circle cx="56" cy="26" r="8.5" fill="${c}"/><circle cx="69" cy="74" r="8.5" fill="#FF7F5C"/>` // braço
  ];
  const conta = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
  const de = (t) => { const h = conta(t); return { cor: COR[(h >>> 4) % COR.length], des: DES[(h >>> 11) % DES.length] }; };
  const svg = (t) => { const { cor: [a, b, c], des } = de(t); return `<svg class="disc" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="${a}"/>${des(b, c)}</svg>`; };
  return { svg, cor: (t) => de(t).cor };
})();
if (typeof module !== 'undefined') module.exports = Capas;
