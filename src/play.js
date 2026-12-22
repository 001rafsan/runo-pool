// What RUNO Pool shows around the table: who has solids or stripes, balls left, the power buttons
import { lines, group } from './engine.js';
import { aim } from './aim.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const GN = { s: 'সলিড (১-৭)', t: 'স্ট্রাইপ (৯-১৫)' }, GC = { s: '#ffd23a', t: '#ff6a6a' }, SEAT = ['#ffd23a', '#ff6a6a', '#ffd23a', '#ff6a6a'];
const POWER = [['মাঝারি', .55, ''], ['জোরে', .8, 'red'], ['ফুল জোর', 1, 'red'], ['হালকা', .32, 'alt']];
const shot = p => ({ t: 'shot', p, get a() { return aim.a; }, toJSON() { return { t: 'shot', a: aim.a, p }; } });

export default {
  tapRolls: false,
  badge(G, p) { const l = G.left(p % 2); return l === null ? '' : l === 0 ? '৮' : bn(l); },
  made: (G, p) => G.onEight(p),
  color: (G, p) => { const g = G.mine(p); return g ? GC[g] : SEAT[p]; },
  status(G, p, me, on) { if (on) return 'শট নিচ্ছে'; const g = G.mine(p); return g ? (G.onEight(p) ? 'এবার ৮ নম্বর' : g === 's' ? 'সলিড' : 'স্ট্রাইপ') : 'টেবিল খোলা'; },
  score(G, name, me) {
    const t = me % 2, g = G.groups[t];
    let s = `<b>${g ? 'তোমার বল: ' + GN[g] : 'টেবিল খোলা'}</b>`;
    if (g) s += `<br>বাকি: ${bn(G.left(t))}টা · প্রতিপক্ষের ${bn(G.left(1 - t))}টা`; else s += '<br>প্রথমে যে বল পকেটে ফেলবে সেটাই তোমার দল';
    if (G.onEight(me)) s += '<br><b>এবার ৮ নম্বর কালো বল</b>';
    if (G.n === 4) s += `<br>জুটি: ${name(me)} ও ${name((me + 2) % 4)}`;
    return s + (G.turn === me && !G.over ? '<br>টেবিলে ছুঁয়ে বা মাউস ঘুরিয়ে নিশানা ঠিক করো, তারপর জোর বাছো' : '');
  },
  buttons(G, me, mine) { if (G.over || G.turn !== me) return []; return POWER.map(([label, p, cls]) => ({ label, a: shot(p), cls })); },
  auto(G, me) { // start your turn aimed at an easy ball
    const c = G.balls.find(b => b.id === 0), best = lines(G, G.ballsOn(me))[0];
    if (best) aim.a = best.angle; else { const t = G.ballsOn(me).map(id => G.balls.find(b => b.id === id)).filter(Boolean)[0]; if (t) aim.a = Math.atan2(t.y - c.y, t.x - c.x); }
    return null;
  },
  key(G, me, k) { if (k === 'arrowleft' || k === 'a') aim.a -= .012; else if (k === 'arrowright' || k === 'd') aim.a += .012; else if (k === 'arrowup') aim.a -= .002; else if (k === 'arrowdown') aim.a += .002; else return null; return null; },
  botWait: () => 900,
  why: () => 'এখন তোমার শট নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res || !res.frames) return;
    const pots = (res.potted || []).map(x => x.id).filter(id => id !== 0);
    if (pots.length) sfx.special(); else sfx.tick();
    if (res.eight === 'win') { ctx.burst('৮ পকেটে!', '#ffe14a'); return; }
    if (res.eight === 'lose') { ctx.burst('ভুল ৮!', '#ff5a6e'); ctx.act(p, 'cry', 1.5); return; }
    if (res.respot) ctx.toast('ব্রেকে ৮ পড়েছে, আবার বসানো হলো');
    if (res.cueIn) { ctx.burst('ফাউল!', '#ff5a6e'); ctx.say(p, 'সাদা বল পকেটে!', 'cry'); }
    else if (res.foul) { ctx.burst('ফাউল!', '#ff5a6e'); ctx.say(p, res.first === null ? 'কোনো বলেই লাগেনি' : 'ভুল বলে লেগেছে', 'cry'); }
    if (res.claimed) ctx.toast(`${ctx.name(p)} পেয়েছে ${GN[res.claimed]}`, 2600);
    if (res.again && pots.length) { ctx.say(p, pots.length > 1 ? `${bn(pots.length)}টা পকেটে!` : 'পকেট!', 'joy'); ctx.act(p, 'joy', .7); }
    await ctx.sleep(200);
  },
  end(G, me, name) {
    const rows = [...Array(G.n).keys()].sort((a, b) => (G.winners.includes(b) ? 1 : 0) - (G.winners.includes(a) ? 1 : 0)).map(p => { const l = G.left(p % 2); return [p, G.winners.includes(p) ? 'জয়ী' : l === null ? 'দল পায়নি' : `${bn(l)}টা বাকি`, G.mine(p) ? (G.mine(p) === 's' ? 'সলিড' : 'স্ট্রাইপ') : '']; });
    return { rows, goal: G.last?.eight === 'lose' ? 'ভুল সময়ে ৮ নম্বর বল পকেটে পড়েছে' : 'নিজের সব বল শেষে ৮ নম্বর পকেটে' };
  },
};
export { group };
