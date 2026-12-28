/* ===== Funções de apoio ===== */
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const ler = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem("respira:" + k)) ?? d;
  } catch (e) {
    return d;
  }
};
const por = (k, v) => {
  try {
    localStorage.setItem("respira:" + k, JSON.stringify(v));
  } catch (e) {}
};
const agora = new Date(),
  dia = agora.toLocaleDateString("sv"),
  mmss = (s) =>
    String((s / 60) | 0).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0");

/* ===== Saudação e data ===== */
function saudar() {
  const h = agora.getHours(),
    n = ler("nome", "");
  $("#oi").textContent =
    (h >= 5 && h < 12
      ? "bom dia"
      : h >= 12 && h < 18
        ? "boa tarde"
        : "boa noite") +
    (n ? ", " + n : "") +
    ", como você está?";
}
saudar();
$("#data").textContent = agora.toLocaleDateString("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/* ===== Cuidados e rotina ===== */
const base = {
  cuidados: [
    "Beber água",
    "Alongar 10 minutos",
    "Pausa longe das telas",
    "Skincare da noite",
    "Dormir cedo",
  ],
  rotina: [
    "Manhã: água e alongamento",
    "Tarde: pausa sem telas",
    "Noite: skincare e leitura",
  ],
};
function checks(id) {
  const itens = ler("itens-" + id, base[id]),
    feito = ler("feito-" + id + dia, []);
  const linhas = itens.map((t, i) => {
    const d = document.createElement("div"),
      l = document.createElement("label"),
      c = document.createElement("input"),
      x = document.createElement("button");
    d.className = "item";
    c.type = "checkbox";
    c.checked = feito.includes(t);
    c.onchange = () => marcar(id, t, c.checked);
    l.append(c, t);
    x.textContent = "✕";
    x.setAttribute("aria-label", "Remover " + t);
    x.onclick = () => {
      itens.splice(i, 1);
      por("itens-" + id, itens);
      checks(id);
    };
    d.append(l, x);
    return d;
  });
  const n = document.createElement("input");
  n.type = "text";
  n.className = "novo";
  n.placeholder = "Adicionar e apertar Enter";
  n.setAttribute("aria-label", "Novo item");
  n.onkeydown = (e) => {
    const v = n.value.trim();
    if (e.key === "Enter" && v && !itens.includes(v)) {
      por("itens-" + id, [...itens, v]);
      checks(id);
      atualizar();
    }
  };
  $("#" + id).replaceChildren(...linhas, n);
}
function marcar(id, t, ok) {
  const f = ler("feito-" + id + dia, []).filter((x) => x !== t);
  if (ok) f.push(t);
  por("feito-" + id + dia, f);
}
checks("cuidados");
checks("rotina");

/* ===== Água ===== */
let agua = ler("agua" + dia, 0);
function copos() {
  const meta = ler("meta", 8);
  $("#copos").replaceChildren(
    ...Array.from({ length: meta }, (_, i) => {
      const b = document.createElement("button");
      b.className = i < agua ? "on" : "";
      b.setAttribute("aria-label", "Copo " + (i + 1));
      b.onclick = () => {
        agua = agua === i + 1 ? i : i + 1;
        por("agua" + dia, agua);
        if (agua >= meta) {
          marcar("cuidados", "Beber água", true);
          checks("cuidados");
        }
        copos();
      };
      return b;
    }),
  );
  $("#agua").textContent = agua + " de " + meta + " copos";
}
copos();

/* ===== Humor ===== */
const H = [
  ["leve", "M20 36q10 10 20 0", "#bfd3c1", "Que bom. Aproveite essa leveza."],
  [
    "feliz",
    "M18 34q12 20 24 0Z",
    "#f6dda4",
    "Que alegria! Guarde isso no pote.",
  ],
  ["normal", "M22 40h16", "#d9cbe3", "Dia comum também conta."],
  ["cansada", "M22 42q8-4 16 0", "#e8a0a8", "Descansar também é se cuidar."],
  [
    "difícil",
    "M20 44q10-10 20 0",
    "#a9bfd6",
    "Sinto muito. Vá devagar e, se puder, converse com alguém de confiança.",
  ],
];
function humor() {
  const s = ler("humor" + dia, -1);
  $("#humor").replaceChildren(
    ...H.map((h, i) => {
      const b = document.createElement("button");
      b.innerHTML = `<b style="background:${h[2]}"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M20 23v3M40 23v3"/><path d="${h[1]}"/></svg></b>${h[0]}`;
      b.setAttribute("aria-pressed", i === s);
      b.onclick = () => {
        por("humor" + dia, i);
        humor();
      };
      return b;
    }),
  );
  $("#hmsg").textContent = s < 0 ? "" : H[s][3];
}
humor();

/* ===== Diário ===== */
const d = $("#diario");
d.value = ler("diario" + dia, "");
d.oninput = () => {
  por("diario" + dia, d.value);
  $("#salvo").textContent = "Salvo";
};

/* ===== Respiração ===== */
let rt,
  seg = 240,
  passo = 0;
function bola(e) {
  $("#bola").style.transform = `scale(${e})`;
}
function parar(msg) {
  clearInterval(rt);
  rt = 0;
  seg = 240;
  passo = 0;
  bola(1);
  $("#tempo").textContent = "04:00";
  $("#resp").textContent = "Começar";
  $("#fase").textContent = msg;
}
$("#resp").onclick = () => {
  if (rt) return parar("inspire 4s · segure 4s · solte 6s");
  $("#resp").textContent = "Parar";
  const tic = () => {
    const p = passo % 14;
    if (p === 0) {
      $("#fase").textContent = "inspire";
      bola(1.4);
    }
    if (p === 4) $("#fase").textContent = "segure";
    if (p === 8) {
      $("#fase").textContent = "solte";
      $("#bola").style.transitionDuration = "6s";
      bola(0.8);
    }
    if (p === 13)
      setTimeout(() => ($("#bola").style.transitionDuration = "4s"), 900);
    $("#tempo").textContent = mmss(seg);
    passo++;
    if (seg-- <= 0) parar("Muito bem!"), praticou(4);
  };
  tic();
  rt = setInterval(tic, 1000);
};

const M = [
  [
    "Para começar o dia",
    5,
    [
      "Sente-se com conforto e respire fundo.",
      "Alongue o pescoço e os ombros devagar.",
      "Pense em uma intenção para hoje.",
    ],
  ],
  [
    "Para aliviar a ansiedade",
    8,
    [
      "Apoie os pés no chão.",
      "Solte o ar mais devagar do que puxou.",
      "Perceba o que está ao seu redor. Você está aqui.",
    ],
  ],
  [
    "Para recuperar o foco",
    10,
    [
      "Escolha um ponto para olhar.",
      "Conte cada respiração até dez.",
      "Se a mente se distrair, volte com gentileza.",
    ],
  ],
  [
    "Escaneamento corporal",
    12,
    [
      "Leve a atenção para os pés.",
      "Suba pelas pernas, barriga e peito.",
      "Relaxe os ombros, o rosto e a testa.",
    ],
  ],
  [
    "Para dormir bem",
    15,
    [
      "Deite-se e solte o peso do corpo.",
      "Relaxe a mandíbula.",
      "Deixe o dia ir embora a cada expiração.",
    ],
  ],
];
let med = 0,
  t = 0,
  mt = 0;

/* ===== Meditação ===== */
// Para usar suas meditações: coloque aqui o caminho de cada áudio, na ordem da lista (ex.: 'audios/dia.mp3')
const AUDIOS = ["", "", "", "", ""];
let au;
const falar = (x) => ($("#guia").textContent = x);
function tela() {
  const total = M[med][1] * 60;
  $("#nome").textContent = M[med][0];
  $("#prog").value = t / total;
  $("#rel").textContent = mmss(t) + " de " + mmss(total);
}
function pausa() {
  clearInterval(mt);
  mt = 0;
  $("#play").textContent = "▶ Ouvir";
  au && au.pause();
}
function escolher(i) {
  pausa();
  med = i;
  t = 0;
  $$("#lista button").forEach((b, j) =>
    b.setAttribute("aria-pressed", i === j),
  );
  $("#guia").textContent = "Toque em Ouvir para começar.";
  tela();
}
M.forEach((m, i) => {
  const b = document.createElement("button");
  b.textContent = `▷ ${m[0]} · ${m[1]} min`;
  b.onclick = () => escolher(i);
  $("#lista").append(b);
});
escolher(0);
$("#play").onclick = () => {
  if (mt) return pausa();
  const total = M[med][1] * 60;
  if (t >= total) t = 0;
  $("#play").textContent = "❚❚ Pausar";
  if (AUDIOS[med]) {
    au = new Audio(AUDIOS[med]);
    au.currentTime = t;
    au.play().catch(() => falar("Não encontrei o áudio."));
  }
  falar(M[med][2][Math.min(2, ((t / total) * 3) | 0)]);
  mt = setInterval(() => {
    t++;
    tela();
    const parte = (total / 3) | 0;
    if (t >= total) {
      pausa();
      falar("Prática concluída. Parabéns por cuidar de você.");
      praticou(M[med][1]);
    } else if (t % parte === 0)
      falar(M[med][2][(t / parte) | 0] || M[med][2][2]);
  }, 1000);
};
$$("[data-pula]").forEach(
  (b) =>
    (b.onclick = () => {
      t = Math.max(0, Math.min(M[med][1] * 60, t + +b.dataset.pula));
      if (au && mt) au.currentTime = t;
      tela();
    }),
);
$$("[data-med]").forEach(
  (b) =>
    (b.onclick = () => {
      escolher(+b.dataset.med);
      $("#meditar").scrollIntoView();
    }),
);

/* ===== Sons de fundo ===== */
let ac, no;
function som(tipo) {
  if (no) {
    no.forEach((n) => n.stop());
    no = null;
  }
  if (tipo === "silêncio") return;
  ac = ac || new AudioContext();
  ac.resume();
  const buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate),
    a = buf.getChannelData(0);
  let u = 0;
  for (let i = 0; i < a.length; i++) {
    const w = Math.random() * 2 - 1;
    u = (u + 0.02 * w) / 1.02;
    a[i] = tipo === "chuva" ? w * 0.25 : u * 3;
  }
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = buf;
  s.loop = true;
  f.type = tipo === "floresta" ? "bandpass" : "lowpass";
  f.frequency.value = { chuva: 2500, mar: 600, floresta: 900 }[tipo];
  g.gain.value = 0.3;
  s.connect(f).connect(g).connect(ac.destination);
  s.start();
  no = [s];
  if (tipo === "mar") {
    const o = ac.createOscillator(),
      p = ac.createGain();
    o.frequency.value = 0.12;
    p.gain.value = 0.22;
    o.connect(p).connect(g.gain);
    o.start();
    no.push(o);
  }
}
["chuva", "mar", "floresta", "silêncio"].forEach((n) => {
  const b = document.createElement("button");
  b.className = "chip";
  b.textContent = n;
  b.setAttribute("aria-pressed", n === "silêncio");
  b.onclick = () => {
    som(n);
    $$(".chip").forEach((c) => c.setAttribute("aria-pressed", c === b));
  };
  $("#sons").append(b);
});

/* ===== Pausa 5-4-3-2-1 ===== */
const S = [
  "Respire fundo. Vamos perceber o agora.",
  "Diga 5 coisas que você vê.",
  "Toque em 4 coisas.",
  "Escute 3 sons.",
  "Sinta 2 cheiros.",
  "Perceba 1 sabor.",
  "Pronto. Como você está agora?",
];
let si = 0;
function sentido() {
  $("#sentido").textContent = S[si];
  $("#prox").textContent =
    si === 0 ? "Começar" : si === 6 ? "Recomeçar" : "Próximo";
}
sentido();
$("#prox").onclick = () => {
  si = (si + 1) % 7;
  sentido();
};

/* ===== Pote da gratidão ===== */
let pote = ler("pote", []);
const mostrar = () =>
  $("#pote").replaceChildren(
    ...pote
      .slice(-5)
      .reverse()
      .map((x) => {
        const li = document.createElement("li");
        li.textContent = x;
        return li;
      }),
  );
mostrar();
$("#guardar").onclick = () => {
  const v = $("#grat").value.trim();
  if (!v) return $("#grat").focus();
  pote.push(v);
  por("pote", pote);
  $("#grat").value = "";
  mostrar();
};
$("#grat").onkeydown = (e) => {
  if (e.key === "Enter") $("#guardar").click();
};
$("#criar").onclick = () => {
  const v = $("#quem").value.trim();
  if (!v) return $("#quem").focus();
  por("nome", v);
  saudar();
  $("#bem").textContent = "Seu cantinho está pronto, " + v + ".";
};

/* ===== Planner ===== */
let plans = ler("planner", {}),
  ver = new Date(agora.getFullYear(), agora.getMonth(), 1),
  esc = dia;
const chave = (d) => d.toLocaleDateString("sv");
function calendario() {
  const y = ver.getFullYear(),
    m = ver.getMonth();
  $("#mes").textContent = ver.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  const itens = ["D", "S", "T", "Q", "Q", "S", "S"].map((x) =>
    Object.assign(document.createElement("b"), { textContent: x }),
  );
  for (let i = 0; i < ver.getDay(); i++)
    itens.push(document.createElement("span"));
  for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
    const k = chave(new Date(y, m, n)),
      b = document.createElement("button");
    b.textContent = n;
    b.className = (k === dia ? "hoje " : "") + (plans[k]?.length ? "tem" : "");
    b.setAttribute("aria-pressed", k === esc);
    b.onclick = () => {
      esc = k;
      calendario();
    };
    itens.push(b);
  }
  $("#cal").replaceChildren(...itens);
  $("#sel").textContent = new Date(esc + "T12:00").toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
  });
  const lista = plans[esc] || [];
  $("#planos").replaceChildren(
    ...(lista.length
      ? lista.map((p, i) => {
          const li = document.createElement("li"),
            x = document.createElement("button");
          li.textContent = (p.h ? p.h + " · " : "") + p.t;
          x.textContent = "✕";
          x.setAttribute("aria-label", "Apagar");
          x.onclick = () => {
            lista.splice(i, 1);
            por("planner", plans);
            calendario();
          };
          li.append(x);
          return li;
        })
      : [
          Object.assign(document.createElement("li"), {
            textContent: "Nada planejado ainda.",
          }),
        ]),
  );
}
const mudar = (n) => {
  ver.setMonth(ver.getMonth() + n);
  calendario();
};
$("#ant").onclick = () => mudar(-1);
$("#seg").onclick = () => mudar(1);
$("#add").onclick = () => {
  const t = $("#plano").value.trim();
  if (!t) return $("#plano").focus();
  (plans[esc] ??= []).push({ t, h: $("#hora").value });
  plans[esc].sort((a, b) => a.h.localeCompare(b.h));
  por("planner", plans);
  $("#plano").value = $("#hora").value = "";
  calendario();
};
$("#plano").onkeydown = (e) => {
  if (e.key === "Enter") $("#add").click();
};
calendario();

/* ===== Sons de clique ===== */
let mudo = ler("mudo", false);
const rotulo = () => {
  $("#mudo").textContent = mudo ? "🔕 sem som" : "🔔 sons";
  $("#mudo").setAttribute("aria-pressed", mudo);
};
rotulo();
$("#mudo").onclick = () => {
  mudo = !mudo;
  por("mudo", mudo);
  rotulo();
};
function plim() {
  if (mudo) return;
  ac = ac || new AudioContext();
  ac.resume();
  const o = ac.createOscillator(),
    g = ac.createGain(),
    n = ac.currentTime;
  o.frequency.setValueAtTime(520, n);
  o.frequency.exponentialRampToValueAtTime(880, n + 0.08);
  g.gain.setValueAtTime(0.08, n);
  g.gain.exponentialRampToValueAtTime(0.001, n + 0.15);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(n + 0.16);
}
document.addEventListener(
  "click",
  (e) => {
    const el = e.target.closest("button,a,input[type=checkbox]");
    if (!el) return;
    plim();
    if (el.classList.contains("b") && e.clientX) {
      const r = el.getBoundingClientRect(),
        i = document.createElement("i");
      i.className = "onda";
      i.style.left = e.clientX - r.left + "px";
      i.style.top = e.clientY - r.top + "px";
      el.append(i);
      setTimeout(() => i.remove(), 500);
    }
  },
  true,
);

/* ===== Meu dia (conexões) ===== */
function praticou(min) {
  por("min" + dia, ler("min" + dia, 0) + min);
  atualizar();
}
function atualizar() {
  const itens = ler("itens-cuidados", base.cuidados),
    f = ler("feito-cuidados" + dia, []).filter((x) => itens.includes(x)).length,
    meta = ler("meta", 8),
    a = ler("agua" + dia, 0),
    min = ler("min" + dia, 0),
    h = ler("humor" + dia, -1),
    hoje = ler("planner", {})[dia] || [];
  $("#resumo").replaceChildren(
    ...[
      `Cuidados: ${f} de ${itens.length}`,
      `Água: ${a} de ${meta} copos`,
      `Meditação: ${min} min`,
      `Humor: ${h < 0 ? "ainda não marcado" : H[h][0]}`,
      ...hoje.map((p) => "Plano: " + (p.h ? p.h + " " : "") + p.t),
    ].map((t) =>
      Object.assign(document.createElement("li"), { textContent: t }),
    ),
  );
  $("#dp").value =
    ((itens.length ? f / itens.length : 0) +
      Math.min(1, a / meta) +
      (min ? 1 : 0) +
      (h < 0 ? 0 : 1)) /
    4;
  const hs = ler("humor" + esc, -1),
    diario = ler("diario" + esc, "");
  $("#registro").textContent =
    `Registro do dia: ${ler("agua" + esc, 0)} copos, ${ler("min" + esc, 0)} min de meditação${hs < 0 ? "" : ", humor " + H[hs][0]}${diario ? ". Diário: " + diario : ""}`;
}
$("#agendar").onclick = () => {
  (plans[dia] ??= []).push({ t: "Meditação: " + M[med][0], h: "" });
  por("planner", plans);
  esc = dia;
  calendario();
  $("#guia").textContent = "Adicionado ao planner de hoje.";
};

/* ===== Personalização ===== */
const blocos = $$("#cantinho .bloco,#meditar .grid>*").filter((x) =>
  x.querySelector("h3, .win"),
);
const titulo = (x) => x.querySelector("h3")?.textContent || "Janela com chuva";
function aplicar() {
  const fora = ler("ocultos", []);
  blocos.forEach((x) => (x.hidden = fora.includes(titulo(x))));
  document.documentElement.dataset.tema = ler("tema", "");
}
blocos.forEach((x) => {
  const n = titulo(x),
    l = document.createElement("label"),
    c = document.createElement("input");
  c.type = "checkbox";
  c.checked = !ler("ocultos", []).includes(n);
  c.onchange = () => {
    const f = ler("ocultos", []).filter((v) => v !== n);
    if (!c.checked) f.push(n);
    por("ocultos", f);
    aplicar();
  };
  l.append(n.replace(/^[^\p{L}]+/u, ""), c);
  $("#pblocos").append(l);
});
$("#abrir").onclick = () => {
  $("#pnome").value = ler("nome", "");
  $("#pmeta").value = ler("meta", 8);
  $(`[name=ptema][value="${ler("tema", "")}"]`).checked = true;
  $("#pers").showModal();
};
$("#fechar").onclick = () => $("#pers").close();
$("#pnome").oninput = (e) => {
  por("nome", e.target.value.trim());
  saudar();
};
$("#pmeta").onchange = (e) => {
  por("meta", Math.min(20, Math.max(1, +e.target.value || 8)));
  copos();
};
$$("[name=ptema]").forEach((radio) => {
  radio.onchange = (e) => {
    por("tema", e.target.value);
    aplicar();
  };
});
$$("[data-passo]").forEach((botao) => {
  botao.onclick = () => {
    $("#pmeta").value = +$("#pmeta").value + +botao.dataset.passo;
    $("#pmeta").dispatchEvent(new Event("change"));
    $("#pmeta").value = ler("meta", 8);
  };
});
["click", "input", "change"].forEach((t) =>
  document.addEventListener(t, () => setTimeout(atualizar)),
);
aplicar();
atualizar();