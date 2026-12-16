/* Mario Celio | Filmmaker Mobile — interações da landing page */
(() => {
  "use strict";

  const WHATSAPP = "5591981278084";
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  
  let portfolio = { reels: [], horizontais: [], fotos: [] };

  /* ---------------- topo e menu ---------------- */
  const topo = $("#topo");
  const menu = $("#menu");
  const menuBotao = $("#menuBotao");

  const marcarRolagem = () => topo.classList.toggle("rolou", scrollY > 20);
  addEventListener("scroll", marcarRolagem, { passive: true });
  marcarRolagem();

  const fecharMenu = () => {
    menu.classList.remove("aberto");
    menuBotao.setAttribute("aria-expanded", "false");
    menuBotao.setAttribute("aria-label", "Abrir menu");
  };
  menuBotao.addEventListener("click", () => {
    const abrir = !menu.classList.contains("aberto");
    menu.classList.toggle("aberto", abrir);
    menuBotao.setAttribute("aria-expanded", String(abrir));
    menuBotao.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
  });
  $$("a", menu).forEach((a) => a.addEventListener("click", fecharMenu));
  addEventListener("keydown", (e) => { if (e.key === "Escape") fecharMenu(); });

  // destaca no menu a seção visível
  const links = new Map($$("a", menu).map((a) => [a.getAttribute("href").slice(1), a]));
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      const link = links.get(en.target.id);
      if (link && en.isIntersecting) {
        links.forEach((l) => l.removeAttribute("aria-current"));
        link.setAttribute("aria-current", "true");
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => observador.observe(s));

  /* ---------------- timecode do visor ---------------- */
  const tc = $("#timecode");
  if (tc) {
    const inicio = performance.now();
    const dois = (n) => String(n).padStart(2, "0");
    const tick = (agora) => {
      const t = (agora - inicio) / 1000;
      const quadros = Math.floor((t % 1) * 30);
      const s = Math.floor(t) % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600);
      tc.textContent = `${dois(h)}:${dois(m)}:${dois(s)}:${dois(quadros)}`;
      requestAnimationFrame(tick);
    };
    if (!movimentoReduzido) requestAnimationFrame(tick);
  }

  /* ---------------- portfólio ---------------- */
  const escapar = (txt = "") =>
    String(txt).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const filtroAtivo = { videos: "", fotos: "" };
  const passa = (item, tipo) => item.grupo === filtroAtivo[tipo];

  function renderReels() {
    const lista = portfolio.reels.filter((v) => passa(v, "videos"));
    $("#blocoReels").hidden = !lista.length;
    $("#listaReels").innerHTML = lista.map((v, i) => `
      <li class="reel" style="--i:${i}">
        <div class="reel__quadro" data-video="${escapar(v.id)}">
          <img src="${escapar(v.poster)}" alt="" loading="lazy" decoding="async" width="360" height="640">
          <button class="reel__play" aria-label="Tocar ${escapar(v.titulo)}"></button>
        </div>
      </li>`).join("");
  }

  function renderHorizontais() {
    const lista = portfolio.horizontais.filter((v) => passa(v, "videos"));
    $("#blocoHorizontais").hidden = !lista.length;
    $("#listaHorizontais").innerHTML = lista.map((v, i) => `
      <li class="monitor" style="--i:${i}">
        <div class="monitor__moldura">
          <div class="monitor__tela" data-video="${escapar(v.id)}">
            <img src="${escapar(v.poster)}" alt="" loading="lazy" decoding="async" width="720" height="405">
            <button class="monitor__play" aria-label="Tocar ${escapar(v.titulo)}"></button>
          </div>
        </div>
        <span class="monitor__base" aria-hidden="true"></span>
      </li>`).join("");
  }

  let fotosVisiveis = [];
  function renderFotos() {
    fotosVisiveis = portfolio.fotos.filter((f) => passa(f, "fotos"));
    $("#listaFotos").innerHTML = fotosVisiveis.map((f, i) => `
      <li class="foto" style="--i:${i}">
        <button class="foto__botao" data-foto="${i}" aria-label="Ampliar foto: ${escapar(f.titulo)}">
          <img src="${escapar(f.mini)}" alt="${escapar(f.titulo)}" loading="lazy" decoding="async"
               width="${f.largura}" height="${f.altura}">
        </button>
      </li>`).join("");
  }

  function renderFiltros(tipo) {
    const caixa = $(`[data-filtro="${tipo}"]`);
    const cats = portfolio[tipo === "videos" ? "categorias_videos" : "categorias_fotos"] || [];
    const fonte = tipo === "videos" ? [...portfolio.reels, ...portfolio.horizontais] : portfolio.fotos;
    const comItens = cats
      .map((c) => ({ ...c, n: fonte.filter((i) => i.grupo === c.id).length }))
      .filter((c) => c.n);
    if (!comItens.some((c) => c.id === filtroAtivo[tipo])) filtroAtivo[tipo] = comItens[0]?.id || "";
    caixa.innerHTML = comItens
      .map((c) => `<button class="filtro" data-cat="${escapar(c.id)}" aria-pressed="${c.id === filtroAtivo[tipo]}">
          ${escapar(c.nome)} <span class="filtro__qtd">${c.n}</span></button>`).join("");
    caixa.onclick = (e) => {
      const b = e.target.closest(".filtro");
      if (!b) return;
      filtrar(tipo, b.dataset.cat);
    };
  }

  function filtrar(tipo, cat) {
    filtroAtivo[tipo] = cat;
    $$(`[data-filtro="${tipo}"] .filtro`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
    if (tipo === "videos") { renderReels(); renderHorizontais(); } else renderFotos();
  }

  const acharVideo = (id) => [...portfolio.reels, ...portfolio.horizontais].find((v) => v.id === id);

  fetch("data/portfolio.json", { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((dados) => {
      portfolio = { reels: [], horizontais: [], fotos: [], ...dados };
      renderFiltros("videos"); renderFiltros("fotos");
      renderReels(); renderHorizontais(); renderFotos();
    })
    .catch(() => {
      const aviso = `<li class="painel__dica">Não foi possível carregar o portfólio. Abra o site por um servidor
        (veja o README) em vez de clicar duas vezes no arquivo index.html.</li>`;
      ["#listaReels", "#listaHorizontais", "#listaFotos"].forEach((s) => ($(s).innerHTML = aviso));
    });

  /* ---------------- vídeos tocam dentro do próprio quadro ---------------- */
  function tocarNoQuadro(quadro) {
    const v = acharVideo(quadro.dataset.video);
    if (!v) return;
    let video = $("video", quadro);
    if (!video) {
      video = document.createElement("video");
      Object.assign(video, { src: v.src, poster: v.poster, controls: true, playsInline: true, preload: "auto" });
      video.setAttribute("playsinline", "");
      video.setAttribute("aria-label", v.titulo);
      quadro.replaceChildren(video);
      quadro.classList.add("tocando");
    }
    video.play().catch(() => {});
    return video;
  }

  document.addEventListener("click", (e) => {
    const quadro = e.target.closest("[data-video]");
    if (quadro && !quadro.classList.contains("tocando")) tocarNoQuadro(quadro);
  });

  // só um vídeo tocando por vez (o da capa segue em loop, mudo)
  document.addEventListener("play", (e) => {
    $$("[data-video] video").forEach((v) => { if (v !== e.target) v.pause(); });
  }, true);

  // botões "Assistir exemplo" dos serviços: leva até o vídeo e dá play nele
  $$(".servico__exemplo").forEach((btn) => btn.addEventListener("click", () => {
    const v = acharVideo(btn.dataset.exemplo);
    if (!v) return;
    if (v.grupo) filtrar("videos", v.grupo);
    const quadro = $(`[data-video="${CSS.escape(v.id)}"]`);
    if (!quadro) return;
    quadro.scrollIntoView({ behavior: movimentoReduzido ? "auto" : "smooth", block: "center", inline: "center" });
    tocarNoQuadro(quadro);
  }));

  /* ---------------- visualizador de fotos ---------------- */
  const viz = $("#visualizador");
  let fotoAtual = 0;
  function mostrarFoto(i) {
    const lista = fotosVisiveis;
    fotoAtual = (i + lista.length) % lista.length;
    const f = lista[fotoAtual];
    const img = $("#vizImagem");
    if (!viz.open || movimentoReduzido) { img.src = f.src; img.alt = f.titulo; return; }
    img.classList.add("trocando");
    setTimeout(() => {
      img.onload = () => img.classList.remove("trocando");
      img.src = f.src;
      img.alt = f.titulo;
      if (img.complete) img.classList.remove("trocando");
    }, 180);
  }
  document.addEventListener("click", (e) => {
    const alvo = e.target.closest("[data-foto]");
    if (!alvo) return;
    mostrarFoto(Number(alvo.dataset.foto));
    viz.showModal();
  });
  $("#vizFechar").addEventListener("click", () => viz.close());
  $("#vizAnterior").addEventListener("click", () => mostrarFoto(fotoAtual - 1));
  $("#vizProxima").addEventListener("click", () => mostrarFoto(fotoAtual + 1));
  viz.addEventListener("click", (e) => { if (e.target === viz) viz.close(); });
  viz.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") mostrarFoto(fotoAtual - 1);
    if (e.key === "ArrowRight") mostrarFoto(fotoAtual + 1);
  });
  // deslizar o dedo para trocar de foto
  let toqueX = null;
  viz.addEventListener("touchstart", (e) => (toqueX = e.touches[0].clientX), { passive: true });
  viz.addEventListener("touchend", (e) => {
    if (toqueX === null) return;
    const dx = e.changedTouches[0].clientX - toqueX;
    if (Math.abs(dx) > 50) mostrarFoto(fotoAtual + (dx < 0 ? 1 : -1));
    toqueX = null;
  });

  /* ---------------- formulário de orçamento ---------------- */
  const form = $("#formOrcamento");
  const status = $("#status");
  const botao = $("#enviar");
  const campoZap = $("#whatsapp");

  campoZap.addEventListener("input", () => {
    const d = campoZap.value.replace(/\D/g, "").slice(0, 11);
    let fmt = d;
    if (d.length > 2) fmt = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) fmt = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    campoZap.value = fmt;
  });

  function mensagemWhatsApp(d) {
    const dataBR = d.data_evento ? d.data_evento.split("-").reverse().join("/") : "";
    return [
      `Olá, Mario! Vim pelo seu site e quero um orçamento.`,
      ``,
      `*Nome:* ${d.nome}`,
      `*Filmagem:* ${d.servico}`,
      dataBR ? `*Data:* ${dataBR}` : null,
      `*Cidade:* ${d.cidade}`,
      d.mensagem ? `*Projeto:* ${d.mensagem}` : null,
    ].filter((l) => typeof l === "string").join("\n");
  }

  function validar() {
    let primeiroErro = null;
    $$("input[required], select[required]", form).forEach((el) => {
      let ok = el.value.trim().length >= 2;
      if (el === campoZap) ok = el.value.replace(/\D/g, "").length >= 10;
      el.setAttribute("aria-invalid", String(!ok));
      if (!ok && !primeiroErro) primeiroErro = el;
    });
    return primeiroErro;
  }

  function enviarWhatsApp(janela, url) {
    status.className = "formulario__status ok";
    if (janela && !janela.closed) {
      janela.location.href = url;
      status.textContent = "Pedido enviado. Termine a conversa no WhatsApp que acabou de abrir.";
    } else {
      // navegador bloqueou a aba nova: mostra o link para tocar
      status.innerHTML = 'Pedido pronto. <a class="link-seta" target="_blank" rel="noopener"></a>';
      const link = status.querySelector("a");
      link.href = url;
      link.textContent = "Toque aqui para abrir o WhatsApp";
    }
    form.reset();
    botao.disabled = false;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const erro = validar();
    if (erro) {
      status.className = "formulario__status erro";
      status.textContent = erro === campoZap
        ? "Digite o WhatsApp com DDD, por exemplo (91) 98127-8084."
        : `Preencha o campo "${$(`label[for="${erro.id}"]`).textContent.replace("*", "").trim()}".`;
      erro.focus();
      return;
    }

    const dados = Object.fromEntries(new FormData(form));
    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagemWhatsApp(dados))}`;

    // abre a aba já no clique, para o navegador não bloquear
    let janela = null;
    try { janela = window.open("about:blank", "_blank"); } catch (_) { janela = null; }
    botao.disabled = true;
    status.className = "formulario__status";
    status.textContent = "Enviando…";

    // hospedagem só com HTML (GitHub Pages, Netlify): o formulário não tem servidor e vai direto ao WhatsApp
    if (form.dataset.semServidor !== undefined) {
      enviarWhatsApp(janela, url);
      return;
    }

    try {
      const r = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...dados, origem: "site" }),
      });
      const resp = await r.json().catch(() => ({}));
      if (!r.ok && r.status === 422) {
        janela?.close();
        status.className = "formulario__status erro";
        status.textContent = resp.erro || "Confira os campos e tente de novo.";
        botao.disabled = false;
        return;
      }
    } catch (_) {
      // sem servidor (ex.: hospedagem só com HTML): segue direto para o WhatsApp
    }

    enviarWhatsApp(janela, url);
  });

  form.addEventListener("change", (e) => {
    if (e.target.matches("select") && e.target.value) e.target.removeAttribute("aria-invalid");
  });
  form.addEventListener("input", (e) => {
    if (e.target.getAttribute("aria-invalid") === "true" && e.target.value.trim()) e.target.removeAttribute("aria-invalid");
  });

  $("#ano").textContent = new Date().getFullYear();
})();
