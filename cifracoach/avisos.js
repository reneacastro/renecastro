// Notificações do Cifra Coach: liga e desliga neste aparelho e manda ao Mac do René, cifrado, o que ele precisa para avisar na hora certa.
// Só vai: o endereço de aviso do aparelho, as escolhas, o último dia de treino, a sequência e o XP; com conta, também a prova de quem é, para avisar de pedidos e respostas. Nada de som, vídeo ou mensagem. As ativações ficam em bin/lib/cifracoach-ativacoes.mjs.
const Avisos = (() => {
  const BANCO = 'https://renecastro-a6d57-default-rtdb.firebaseio.com/cifracoach/avisos/', VAPID = 'BCwyjQ4lhx8n1oUKGBvU5sndUojxPqzS8P-EOlPzXjy-ctCU_80HfwTmTBnmz2Fef551hdC4-ss3miukSg3mwF8', CAIXA = 'BCQJH6WS2EA4pFhlInnGwW_ln9F7MA6C6RkP2p26tEi_wy4-P4zbaYBeXsrSzCV8MW9beXHZ695qF0G-kfvhrJM';
  const TIPOS = [['lembrete', 'Lembrete de treino', 'Nos dias em que você ainda não tocou'], ['volta', 'Quando eu sumir', 'Depois de 3, 7, 14 e 30 dias sem treinar'], ['musicas', 'Músicas novas', 'Quando chega um lote novo'], ['dica', 'Dica de treino', 'Uma por semana, na quarta'], ['resumo', 'Resumo da semana', 'No domingo, com o seu XP'], ['contatos', 'Contatos e roda', 'Pedido, resposta, tarefa e aprovação']];
  const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), texto = (b) => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const sorteia = () => texto(crypto.getRandomValues(new Uint8Array(16)));
  // só o Mac abre: chave descartável + AES-GCM
  async function cifra(o) {
    const s = crypto.subtle, c = { name: 'ECDH', namedCurve: 'P-256' }, e = await s.generateKey(c, true, ['deriveBits']), pub = await s.exportKey('raw', e.publicKey), dele = await s.importKey('raw', bytes(CAIXA), c, false, []);
    const z = await s.deriveBits({ name: 'ECDH', public: dele }, e.privateKey, 256), m = new Uint8Array(32 + 65); m.set(new Uint8Array(z)); m.set(new Uint8Array(pub), 32); const k = await s.importKey('raw', await s.digest('SHA-256', m), 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12)), ct = await s.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(o)));
    return [texto(pub), texto(iv), texto(ct)].join('.');
  }
  const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const pode = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const estado = (a) => !pode() ? (iphone() && !instalado() ? 'instalar' : 'sem') : Notification.permission === 'denied' ? 'negado' : a?.on && Notification.permission === 'granted' ? 'ligado' : 'desligado';
  const novo = () => ({ on: false, i: sorteia(), hora: 19, tipos: Object.fromEntries(TIPOS.map(([k]) => [k, 1])) });
  async function assina() {
    if (await Notification.requestPermission() !== 'granted') throw Error('negado');
    const r = await Promise.race([navigator.serviceWorker.ready, new Promise((_, e) => setTimeout(() => e(Error('demorou')), 10000))]);
    return (await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(VAPID) })).toJSON();
  }
  async function atual() { try { return (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.toJSON() || null; } catch { return null; } }
  async function manda(o) { const r = await fetch(BANCO + sorteia() + '.json', { method: 'PUT', body: JSON.stringify({ c: await cifra(o), em: { '.sv': 'timestamp' } }) }); if (!r.ok) throw Error('rede'); }
  const fuso = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'; } catch { return 'America/Sao_Paulo'; } };
  return { TIPOS, cifra, estado, novo, assina, atual, manda, fuso };
})();
if (typeof module !== 'undefined') module.exports = Avisos;
