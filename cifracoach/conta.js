// Conta do Cifra Coach: entrar com Google ou Facebook (Firebase Auth), guardar o progresso e juntar o de dois aparelhos.
// A biblioteca de login só é baixada por quem abre a tela da conta ou já entrou. A primeira aula é livre; depois dela o app pede a conta (precisaConta em app.js).
const Conta = (() => {
  const CFG = { apiKey: 'AIzaSyDI4y8uRzi7zSp1dk1x_nvJ6Gw3huia7yc', authDomain: 'renecastro-a6d57.firebaseapp.com', projectId: 'renecastro-a6d57', appId: '1:837536344970:web:70279889a9456e43e7b673' }; // dados públicos do projeto; quem protege são as regras do banco
  const LIB = 'https://www.gstatic.com/firebasejs/13.5.1/', BANCO = 'https://renecastro-a6d57-default-rtdb.firebaseio.com/cifracoach/'; let A, auth, carga, face = null;
  const prepara = async () => { await (carga ??= (async () => { const [app, a] = await Promise.all([import(LIB + 'firebase-app.js'), import(LIB + 'firebase-auth.js')]); A = a; auth = a.getAuth(app.initializeApp(CFG)); auth.languageCode = 'pt-BR'; await auth.authStateReady(); })().catch((e) => { carga = null; throw e; })); return auth.currentUser; }; // sempre quem está dentro agora, nunca quem estava na abertura
  // o botão do Facebook aparece sozinho quando o cadastro dele estiver ativo no Firebase
  const temFacebook = async () => face ??= await fetch('https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=' + CFG.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ providerId: 'facebook.com', continueUri: `https://${CFG.authDomain}/__/auth/handler` }) }).then((r) => r.ok).catch(() => null);
  const provedor = (q) => q === 'facebook' ? new A.FacebookAuthProvider() : new A.GoogleAuthProvider();
  const entra = async (q) => (await A.signInWithPopup(auth, provedor(q))).user; // chamar direto do toque: o navegador só abre a janela assim
  // e-mail e senha, para quem não usa Google. A senha vai direto ao Firebase; o app nunca guarda
  const email = async (e, s, novo) => (await (novo ? A.createUserWithEmailAndPassword : A.signInWithEmailAndPassword)(auth, e, s)).user, esqueci = (e) => A.sendPasswordResetEmail(auth, e);
  const jeito = () => { const l = (auth?.currentUser?.providerData || []).map((x) => x.providerId); return l.includes('google.com') ? 'google' : l.includes('facebook.com') ? 'facebook' : 'senha'; };
  const url = async (onde) => { const u = auth?.currentUser; if (!u) throw Error('sem conta'); return BANCO + (onde || 'contas/' + u.uid) + '.json?auth=' + await u.getIdToken(); };
  async function le() { const r = await fetch(await url()); if (!r.ok) throw Error('rede'); const v = await r.json(); return v ? JSON.parse(v.j) : null; }
  async function grava(o) { const r = await fetch(await url(), { method: 'PUT', body: JSON.stringify({ j: JSON.stringify(o), em: { '.sv': 'timestamp' } }) }); if (!r.ok) throw Error('rede'); }
  const pede = async (onde, method = 'GET', o = null, mais = '') => { const r = await fetch(await url(onde) + mais, o == null ? { method } : { method, body: JSON.stringify(o) }); if (!r.ok) throw Error('rede'); return r.json(); };
  const ligaLe = async (s, n) => { const u = await url('liga'); const r = await fetch(u + `&orderBy=%22k%22&startAt=${s * 100000 + 1}&limitToLast=${n}`); if (!r.ok) throw Error('rede'); return r.json(); };
  const ligaGrava = (l) => pede('liga/' + auth.currentUser.uid, 'PUT', { ...l, em: { '.sv': 'timestamp' } }), ligaSai = () => pede('liga/' + auth.currentUser.uid, 'DELETE');
  async function exclui(espera, limpa, senha) { // confirma quem é, apaga o progresso guardado e depois a conta
    const u = auth.currentUser; const j = jeito(); await (j === 'senha' ? A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, senha || '')) : A.reauthenticateWithPopup(u, provedor(j))); await espera?.catch(() => {}); /* gravação em andamento não pode chegar depois */ await limpa?.(); await ligaSai(); const r = await fetch(await url(), { method: 'DELETE' }); if (!r.ok) throw Error('rede'); await A.deleteUser(u);
  }
  const ERROS = { 'auth/popup-blocked': 'O navegador bloqueou a janela de login. Libere e toque de novo.', 'auth/network-request-failed': 'Sem internet agora. Tente de novo.', 'auth/account-exists-with-different-credential': 'Este e-mail já entrou aqui de outro jeito. Use o mesmo botão da primeira vez.', 'auth/user-mismatch': 'Essa é outra conta. Escolha a mesma que está aberta aqui.', 'auth/user-disabled': 'Esta conta está bloqueada.', 'auth/email-already-in-use': 'Este e-mail já tem conta. Toque em Já tenho conta.', 'auth/invalid-email': 'Confira o e-mail.', 'auth/missing-email': 'Escreva seu e-mail.', 'auth/weak-password': 'Use uma senha mais forte, com pelo menos 6 letras ou números.', 'auth/password-does-not-meet-requirements': 'Use uma senha mais forte, com pelo menos 6 letras ou números.', 'auth/missing-password': 'Escreva sua senha.', 'auth/invalid-credential': 'E-mail ou senha não conferem. Se entrou antes com o Google, use o botão dele.', 'auth/wrong-password': 'E-mail ou senha não conferem.', 'auth/user-not-found': 'E-mail ou senha não conferem.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.' };
  const defeito = (e) => !erroDaPessoa(e?.code), erroDaPessoa = (c) => /popup-closed|cancelled-popup|user-cancelled/.test(c) || ERROS[c] && !/popup-blocked|network-request/.test(c); // falha do serviço ou do navegador: o app deixa seguir sem conta naquele dia
  const erro = (e) => /popup-closed|cancelled-popup|user-cancelled/.test(e?.code) ? '' : ERROS[e?.code] || 'Não deu certo agora. Tente de novo em instantes.';

  // ---------- juntar progresso (sem tela e testável) ----------
  const FORA = ['avisos', 'avisosNao', 'hoje', 'afinado', 'mic', 'conta', 'turma', 'desde', 'semConta']; // só deste aparelho
  const leva = (d) => Object.fromEntries(Object.entries(d).filter(([k]) => !FORA.includes(k)));
  const maior = (a = {}, b = {}) => { const r = { ...a }; for (const [k, v] of Object.entries(b)) r[k] = typeof r[k] === 'number' && typeof v === 'number' ? Math.max(r[k], v) : r[k] ?? v; return r; };
  function jogo(a, b) {
    if (!a || !b) return a || b; const n = (b.ult || '') > (a.ult || '') || b.ult === a.ult && b.seq > a.seq ? b : a, d = { ...a.d }; for (const [k, v] of Object.entries(b.d || {})) d[k] = d[k] ? { ...maior(d[k], v), ...(d[k].m || v.m ? { m: { ...d[k].m, ...v.m } } : {}) } : v;
    return { ...a, xp: Math.max(a.xp, b.xp), seq: n.seq, ult: n.ult, folga: n.folga, melhor: Math.max(a.melhor, b.melhor), vid: Math.max(a.vid || 0, b.vid || 0), folgas: { ...a.folgas, ...b.folgas }, conq: { ...a.conq, ...b.conq }, bat: { ...a.bat, ...b.bat }, d };
  }
  // a = este aparelho (as preferências dele valem), b = guardado na conta. Nunca perde: fica o melhor de cada fase, nota e dia
  function junta(a, b) {
    if (!b) return a; const usado = a.visto && (Object.keys(a.dias || {}).length || Object.keys(a.trilha || {}).length), r = usado ? { ...leva(b), ...a } : { ...a, ...leva(b) };
    for (const k of ['feito', 'partes', 'dias', 'sabe', 'dom', 'domT']) r[k] = maior(a[k], b[k]); r.hist = { ...b.hist, ...a.hist }; r.visto = a.visto || b.visto; if (a.pedidos || b.pedidos) r.pedidos = (typeof Mural === 'undefined' ? require('./mural.js') : Mural).juntaPedidos(a.pedidos, b.pedidos); if (a.liga && b.liga) r.liga = (b.liga.q || 0) > (a.liga.q || 0) ? b.liga : a.liga; /* vale a última escolha: entrar, sair ou trocar o apelido */ if (a.foto || b.foto) r.foto = (b.foto?.q || 0) > (a.foto?.q || 0) ? b.foto : a.foto;
    r.trilha = {}; for (const id of new Set([...Object.keys(a.trilha || {}), ...Object.keys(b.trilha || {})])) { const x = a.trilha?.[id] || {}, y = b.trilha?.[id] || {}, o = r.trilha[id] = {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) o[k] = typeof (x[k] ?? y[k]) === 'object' ? { p: Math.max(x[k]?.p || 0, y[k]?.p || 0), ok: x[k]?.ok || y[k]?.ok ? 1 : 0 } : Math.max(x[k] || 0, y[k] || 0); }
    r.notas = {}; for (const id of new Set([...Object.keys(a.notas || {}), ...Object.keys(b.notas || {})])) { const v = new Set(), l = [...(b.notas?.[id] || []), ...(a.notas?.[id] || [])].filter((x) => { const k = JSON.stringify([x.d, x.n, x.t]); return !v.has(k) && v.add(k); }).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0), m = l.filter((x) => x.t).sort((x, y) => y.n - x.n)[0], f = l.slice(-30); if (m && !f.includes(m)) f[0] = m; r.notas[id] = f; }
    const ms = new Map([...(b.musicas || []), ...(a.musicas || [])].map((m) => [m.id, m])); for (const m of b.musicas || []) if (m.texto && !ms.get(m.id).texto) ms.set(m.id, m); r.musicas = [...ms.values()]; const g = jogo(a.jogo, b.jogo); if (g) r.jogo = g; return r;
  }
  const prova = async () => auth.currentUser.getIdToken(); // mostra ao Mac de quem é a conta; vale uma hora
  return { email, esqueci, jeito, defeito, prova, pede, prepara, temFacebook, entra, sai: () => A.signOut(auth), le, grava, ligaLe, ligaGrava, ligaSai, exclui, erro, leva, junta, get eu() { return auth?.currentUser || null; } };
})();
if (typeof module !== 'undefined') module.exports = Conta;
