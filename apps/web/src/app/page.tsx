"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";

type Activity = { id: number; title: string; date: string; place: string; reward: number; status: "Disponible" | "Completada" };
type Proposal = { id: number; title: string; description: string; ends: string; yes: number; no: number; voted: boolean };

const initialActivities: Activity[] = [
  { id: 1, title: "Laboratori de videojocs", date: "18 des. · 17:00", place: "Kesse Digital", reward: 20, status: "Disponible" },
  { id: 2, title: "Taller de serigrafia", date: "20 des. · 17:30", place: "Espai Jove Kesse", reward: 10, status: "Disponible" },
  { id: 3, title: "Jam creativa", date: "10 des. · 18:00", place: "Espai Jove Kesse", reward: 30, status: "Completada" },
];

const initialProposals: Proposal[] = [
  { id: 1, title: "Quin taller fem al gener?", description: "Tria la propera activitat creativa de la comunitat.", ends: "Tanca d'aquí a 2 dies", yes: 24, no: 8, voted: false },
  { id: 2, title: "Nou espai chill", description: "Proposta per crear una zona de descans i trobada.", ends: "Tanca d'aquí a 5 dies", yes: 31, no: 12, voted: false },
];

const badges = [
  { name: "KES Explorer", threshold: 100, level: "BRONZE", mark: "✦", tone: "bronze", detail: "Has començat a participar." },
  { name: "KES Active", threshold: 300, level: "SILVER", mark: "✧", tone: "silver", detail: "La teva participació suma." },
  { name: "KES Creator", threshold: 600, level: "GOLD", mark: "✺", tone: "gold", detail: "Transformes idees en acció." },
  { name: "KES Legend", threshold: 1000, level: "PLATINUM", mark: "✹", tone: "platinum", detail: "Ets part essencial de la comunitat." },
];

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
    wallet: "M3 6.5A2.5 2.5 0 0 1 5.5 4H21v16H5.5A2.5 2.5 0 0 1 3 17.5z M3 8h18 M16 13h3",
    activity: "M3 12h4l3-8 4 16 3-8h4",
    vote: "M4 5h16M4 12h16M4 19h10 M7 2v6 M17 9v6",
    trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4",
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 8v6 M23 11h-6",
    settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.1h-2.6v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1A1.7 1.7 0 0 0 8 15a1.7 1.7 0 0 0-1.5-1H6.4v-2.6h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.1H15v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1v2.6h-.1a1.7 1.7 0 0 0-1.5 1",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name] || paths.home} /></svg>;
}

export default function Home() {
  const [role, setRole] = useState<"member" | "admin">("member");
  const [section, setSection] = useState("inici");
  const [balance, setBalance] = useState(280);
  const [earned, setEarned] = useState(420);
  const [activities, setActivities] = useState(initialActivities);
  const [proposals, setProposals] = useState(initialProposals);
  const [notice, setNotice] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newReward, setNewReward] = useState("10");
  const [showNew, setShowNew] = useState(false);
  const [personalQr, setPersonalQr] = useState("");
  const [activityQr, setActivityQr] = useState<{title:string; url:string} | null>(null);
  const [scanActive, setScanActive] = useState(false);
  const [scanValue, setScanValue] = useState("");
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(`kes-demo:${crypto.randomUUID()}`, { width: 220, margin: 2 }).then(url => { if (active) setPersonalQr(url); }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => () => { streamRef.current?.getTracks().forEach(track => track.stop()); }, []);
  async function createActivityQr(activity: Activity) {
    try { const url = await QRCode.toDataURL(`kes-activity:${activity.id}:${crypto.randomUUID()}`, { width: 220, margin: 2 }); setActivityQr({ title: activity.title, url }); }
    catch { showNotice("No s'ha pogut generar el QR."); }
  }
  function stopScanner() { streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null; setScanActive(false); }
  async function startScanner() {
    setCameraError("");
    if (!("BarcodeDetector" in window)) { setCameraError("Aquest navegador no ofereix lectura QR nativa. Pots introduir el codi manualment."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setScanActive(true);
      const Detector = (window as any).BarcodeDetector;
      const detector = new Detector({ formats: ["qr_code"] });
      const scan = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try { const codes = await detector.detect(videoRef.current); if (codes.length) { setScanValue(codes[0].rawValue || ""); stopScanner(); showNotice("QR llegit. Verifica la identitat abans de registrar l'assistència."); return; } } catch {}
        if (streamRef.current) requestAnimationFrame(scan);
      };
      requestAnimationFrame(scan);
    } catch { setCameraError("No s'ha pogut accedir a la càmera. Comprova els permisos i utilitza HTTPS o localhost."); }
  }

  const currentBadge = [...badges].reverse().find(b => earned >= b.threshold);
  const nextBadge = badges.find(b => earned < b.threshold);
  const progress = nextBadge ? Math.min(100, Math.round((earned / nextBadge.threshold) * 100)) : 100;
  const votingPower = balance >= 1000 ? 5 : balance >= 600 ? 4 : balance >= 300 ? 3 : balance >= 100 ? 2 : 1;

  const nav = role === "member"
    ? [{ id: "inici", label: "Inici", icon: "home" }, { id: "wallet", label: "La meva wallet", icon: "wallet" }, { id: "identitat", label: "El meu QR", icon: "users" }, { id: "activitats", label: "Activitats", icon: "activity" }, { id: "votacions", label: "Votacions", icon: "vote" }, { id: "colleccio", label: "Les meves fites", icon: "trophy" }]
    : [{ id: "resum", label: "Resum", icon: "home" }, { id: "gestio", label: "Activitats", icon: "activity" }, { id: "assistencies", label: "Assistències", icon: "users" }, { id: "membres", label: "Membres", icon: "users" }, { id: "governanca", label: "Governança", icon: "vote" }];

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3200);
  };

  function attend(activity: Activity) {
    if (activity.status === "Completada") return;
    setActivities(items => items.map(a => a.id === activity.id ? { ...a, status: "Completada" } : a));
    setBalance(v => v + activity.reward);
    setEarned(v => v + activity.reward);
    showNotice(`Activitat validada! +${activity.reward} KES afegits a la wallet de demostració.`);
  }

  function castVote(id: number, choice: "yes" | "no") {
    setProposals(items => items.map(p => p.id === id && !p.voted ? { ...p, [choice]: p[choice] + votingPower, voted: true } : p));
    showNotice(`Vot registrat amb un pes de ${votingPower}.`);
  }

  function createActivity() {
    if (!newTitle.trim()) return showNotice("Escriu el nom de l'activitat.");
    const reward = Math.max(0, Number(newReward) || 0);
    setActivities(items => [{ id: Date.now(), title: newTitle, date: "Data per confirmar", place: "Espai Jove", reward, status: "Disponible" }, ...items]);
    setNewTitle(""); setNewReward("10"); setShowNew(false);
    showNotice("Activitat creada en mode demostració.");
  }

  const title = useMemo(() => {
    const labels: Record<string, string> = { identitat: "La meva identitat", inici: "Bon dia, Alex!", wallet: "La meva wallet", activitats: "Activitats", votacions: "Votacions", colleccio: "Les meves fites", resum: "Resum general", gestio: "Gestió d'activitats", assistencies: "Assistències", membres: "Membres de la comunitat", governanca: "Governança" };
    return labels[section] || "KES DAO";
  }, [section]);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">K</div><div><strong>KES<span>.</span></strong><small>ESPAI JOVE COMMUNITY</small></div></div>
        <div className="role-switch">
          <button className={role === "member" ? "selected" : ""} onClick={() => { setRole("member"); setSection("inici"); }}>Àrea jove</button>
          <button className={role === "admin" ? "selected" : ""} onClick={() => { setRole("admin"); setSection("resum"); }}>Administració</button>
        </div>
        <div className="nav-caption">{role === "member" ? "EL MEU ESPAI" : "GESTIÓ"}</div>
        <nav>{nav.map(item => <button key={item.id} className={section === item.id ? "nav-item active" : "nav-item"} onClick={() => setSection(item.id)}><Icon name={item.icon}/><span>{item.label}</span>{item.id === "votacions" && role === "member" ? <i>2</i> : null}</button>)}</nav>
        <div className="sidebar-bottom"><div className="avatar">A</div><div><strong>{role === "member" ? "Alex R." : "Equip KES"}</strong><small>{role === "member" ? "Membre de la comunitat" : "Administrador"}</small></div><button className="dots" aria-label="Més opcions">···</button></div>
      </aside>

      <section className="main-area">
        <header className="topbar"><div className="mobile-brand"><div className="brand-mark">K</div><strong>KES<span>.</span></strong></div><div className="breadcrumb">KES DAO <span>/</span> {role === "member" ? "Àrea jove" : "Administració"}</div><div className="top-actions"><span className="network-pill"><b/> ENTORN DE DEMOSTRACIÓ</span><button className="icon-button" aria-label="Notificacions">♧</button><div className="avatar small">A</div></div></header>
        <div className="content">
          <div className="page-heading"><div><div className="eyebrow">{role === "member" ? "LA TEVA COMUNITAT, LA TEVA VEU" : "PANELL DE CONTROL"}</div><h1>{title}</h1><p>{role === "member" ? "Participa, suma KES i fes que les teves idees comptin." : "Gestiona la participació i l'activitat de la comunitat."}</p></div><div className="heading-date">DESEMBRE 2026 <span>✳</span></div></div>

          {notice && <div className="toast">✓ &nbsp;{notice}</div>}

          {role === "member" && section === "inici" && <>
            <div className="hero-card"><div className="hero-glow"/><div className="hero-copy"><div className="hero-label"><span/> EL TEU IMPACTE COMPTA</div><h2>Participar<br/>té recompensa<span>.</span></h2><p> cada activitat, cada idea i cada pas endavant suma a la comunitat.</p><button className="light-button" onClick={() => setSection("activitats")}>Descobreix activitats <b>↗</b></button></div><div className="hero-orbit"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core">K<span>✳</span></div><div className="orbit-tag tag-one">PARTICIPA</div><div className="orbit-tag tag-two">DECIDEIX</div><div className="orbit-tag tag-three">CREA</div></div><div className="hero-data-card"><div className="hero-data-head"><span>IMPACTE COL·LECTIU</span><b>+18,6%</b></div><svg viewBox="0 0 260 92" role="img" aria-label="Gràfic il·lustratiu de participació creixent"><defs><linearGradient id="kesChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#55d9c2" stopOpacity=".34"/><stop offset="1" stopColor="#55d9c2" stopOpacity="0"/></linearGradient></defs><path d="M4 78 C28 72 35 61 57 65 S91 49 112 55 S145 35 165 42 S204 13 256 8 L256 92 L4 92Z" fill="url(#kesChartFill)"/><path d="M4 78 C28 72 35 61 57 65 S91 49 112 55 S145 35 165 42 S204 13 256 8" fill="none" stroke="#65e2ca" strokeWidth="2.8" strokeLinecap="round"/><circle cx="256" cy="8" r="4" fill="#b9a5ff" stroke="#fff" strokeWidth="2"/></svg><div className="hero-data-foot"><span>PARTICIPACIÓ</span><span>DEMO · DADES IL·LUSTRATIVES</span></div></div><div className="hero-index">01 — 04</div></div>
            <section className="panel dao-explainer"><div className="panel-heading"><div><span className="eyebrow">COMUNITAT I GOVERNANÇA</span><h3>Què és una DAO?</h3></div><span className="count-pill">DECIDIM EN COMUNITAT</span></div><p>Una DAO és una comunitat que s’organitza per prendre decisions de manera col·lectiva i transparent. A KES, pots proposar idees, participar en votacions i contribuir a decidir les activitats i prioritats de l’espai jove.</p></section>
            <div className="stats-grid"><div className="stat-card balance-card"><div className="stat-top"><span>EL MEU SALDO</span><span className="stat-icon">◈</span></div><div className="stat-value">{balance.toLocaleString("ca-ES")} <small>KES</small></div><div className="stat-foot"><span className="positive">↗ +40</span> aquest mes</div></div><div className="stat-card"><div className="stat-top"><span>PARTICIPACIÓ</span><span className="stat-icon">↗</span></div><div className="stat-value">12 <small>activitats</small></div><div className="stat-foot">Continua així, vas molt bé!</div></div><div className="stat-card"><div className="stat-top"><span>PES DE VOT</span><span className="stat-icon">◎</span></div><div className="stat-value">{votingPower} <small>vots</small></div><div className="stat-foot">1 vot base + participació</div></div></div>
            <div className="two-col"><section className="panel"><div className="panel-heading"><div><span className="eyebrow">SEGÜENT PAS</span><h3>El teu proper assoliment</h3></div><button className="text-button" onClick={() => setSection("colleccio")}>Veure les meves fites ↗</button></div><div className="achievement-row"><div className={`badge-art ${nextBadge ? nextBadge.tone : "platinum"}`}>{nextBadge ? nextBadge.mark : "✹"}</div><div className="achievement-info"><strong>{nextBadge ? nextBadge.name : "Tots els nivells assolits"}</strong><span>{nextBadge ? `${Math.max(0, nextBadge.threshold - earned)} KES per desbloquejar` : "Enhorabona!"}</span><div className="progress"><span style={{ width: `${progress}%` }}/></div><small>{earned} / {nextBadge?.threshold ?? 1000} KES acumulats</small></div></div></section><section className="panel vote-panel"><div className="panel-heading"><div><span className="eyebrow">LA COMUNITAT DECIDEIX</span><h3>La teva veu importa</h3></div><span className="live-dot">EN CURS</span></div><p>Hi ha propostes obertes que esperen la teva opinió.</p><button className="dark-button" onClick={() => setSection("votacions")}>Participa en les votacions <b>↗</b></button></section></div>
            <section className="panel activities-panel"><div className="panel-heading"><div><span className="eyebrow">NO ET QUEDIS FORA</span><h3>Activitats per a tu</h3></div><button className="text-button" onClick={() => setSection("activitats")}>Totes les activitats ↗</button></div><div className="activity-list">{activities.slice(0, 2).map(a => <div className="activity-row" key={a.id}><div className="activity-date"><b>{a.date.split(" ")[0]}</b><span>{a.date.split("·")[0].split(" ").slice(1).join(" ") || "DES"}</span></div><div className="activity-main"><strong>{a.title}</strong><span>{a.place} · {a.date}</span></div><div className="reward">+{a.reward} KES</div><button className="round-arrow" onClick={() => setSection("activitats")}>↗</button></div>)}</div></section>
          </>}

          {role === "member" && section === "wallet" && <><div className="wallet-hero"><span>EL TEU MONEDER DIGITAL</span><div className="wallet-balance">{balance.toLocaleString("ca-ES")} <small>KES</small></div><p>Tokens de participació · Sense valor monetari</p><div className="wallet-address">WALLET · NO CONNECTADA <span>DEMO</span></div></div><div className="two-col"><section className="panel"><div className="panel-heading"><h3>El teu poder de decisió</h3><span className="big-number">{votingPower}</span></div><p>El teu vot combina un vot base amb el reconeixement de la teva participació.</p><div className="tier-list">{[[0,"1 vot"],[100,"2 vots"],[300,"3 vots"],[600,"4 vots"],[1000,"5 vots"]].map(([n,label])=><div className={balance >= Number(n) ? "tier reached" : "tier"} key={n}><span>{n} KES</span><b>{label}</b></div>)}</div></section><section className="panel"><div className="panel-heading"><h3>Activitat recent</h3></div>{activities.filter(a=>a.status==="Completada").map(a=><div className="ledger-row" key={a.id}><span className="ledger-plus">+</span><div><strong>{a.title}</strong><small>Recompensa validada</small></div><b>+{a.reward} KES</b></div>)}</section></div></>}

          {role === "member" && section === "identitat" && <section className="panel qr-identity"><span className="eyebrow">IDENTITAT DIGITAL · DEMOSTRACIÓ</span><h3>El teu codi KES</h3><p>El QR conté un token aleatori de demostració, no dades personals. En producció el servidor haurà de signar-lo i validar-ne la vigència.</p><div className="qr-frame">{personalQr ? <img src={personalQr} alt="Codi QR personal de demostració"/> : <span>Generant QR…</span>}</div><span className="count-pill">@alexr · TOKEN LOCAL</span><p className="note">No és una credencial vàlida per registrar assistències reals.</p></section>}

          {role === "member" && section === "activitats" && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">PARTICIPA I SUMA</span><h3>Activitats disponibles</h3></div><span className="count-pill">{activities.filter(a=>a.status==="Disponible").length} obertes</span></div><div className="activity-list">{activities.map(a=><div className="activity-row" key={a.id}><div className="activity-date"><b>{a.date.split(" ")[0]}</b><span>{a.date.split("·")[0].split(" ").slice(1).join(" ") || "DES"}</span></div><div className="activity-main"><strong>{a.title}</strong><span>{a.place} · {a.date}</span></div><div className="reward">+{a.reward} KES</div>{a.status==="Disponible" ? <button className="small-action" onClick={()=>attend(a)}>Validar demo</button> : <span className="done-label">✓ Completada</span>}</div>)}</div><p className="note">Mode demostració: el botó simula la validació de l'assistència. En producció, aquesta acció requerirà QR vàlid o confirmació del personal.</p></section>}

          {role === "member" && section === "votacions" && <div className="proposal-grid">{proposals.map(p=><section className="panel proposal-card" key={p.id}><div className="proposal-meta"><span className="live-dot">OBERTA</span><small>{p.ends}</small></div><h3>{p.title}</h3><p>{p.description}</p><div className="vote-results"><div><span>A favor</span><b>{p.yes}</b></div><div><span>En contra</span><b>{p.no}</b></div></div><div className="vote-bar"><span style={{width:`${Math.round(p.yes/(p.yes+p.no)*100)}%`}}/></div>{p.voted ? <div className="voted-label">✓ Ja has participat en aquesta votació</div> : <div className="vote-actions"><button onClick={()=>castVote(p.id,"yes")}>A favor</button><button onClick={()=>castVote(p.id,"no")}>En contra</button></div>}<small className="weight-note">El teu vot té un pes de {votingPower}.</small></section>)}</div>}

          {role === "member" && section === "colleccio" && <><div className="collection-intro"><div><span className="eyebrow">ELS TEUS ASSOLIMENTS</span><h2>Petites accions.<br/>Grans canvis<span>.</span></h2></div><div className="collection-count">{badges.filter(b=>earned>=b.threshold).length}<small>/ 4 desbloquejats</small></div></div><div className="badge-grid">{badges.map(b=>{const unlocked=earned>=b.threshold;return <div className={`badge-card ${unlocked?"":"locked"}`} key={b.name}><div className={`badge-art large ${b.tone}`}>{unlocked?b.mark:"?"}</div><span className="eyebrow">{b.level}</span><h3>{b.name}</h3><p>{b.detail}</p><div className="badge-threshold">{unlocked?"✓ DESBLOQUEJAT":`${b.threshold} KES acumulats`}</div></div>})}</div><p className="note">Les insígnies Soulbound són reconeixements personals no transferibles. Les d'aquesta maqueta són simulades.</p></>}

          {role === "admin" && section === "resum" && <><div className="stats-grid"><div className="stat-card"><div className="stat-top"><span>MEMBRES ACTIUS</span><span className="stat-icon">♙</span></div><div className="stat-value">248</div><div className="stat-foot">+12 aquest mes</div></div><div className="stat-card"><div className="stat-top"><span>ACTIVITATS</span><span className="stat-icon">▦</span></div><div className="stat-value">36</div><div className="stat-foot">8 programades</div></div><div className="stat-card"><div className="stat-top"><span>KES EMESOS</span><span className="stat-icon">◈</span></div><div className="stat-value">42.850</div><div className="stat-foot">Dades fictícies · sense xarxa</div></div></div><div className="two-col"><section className="panel"><div className="panel-heading"><h3>Activitat recent</h3><span className="count-pill">Aquesta setmana</span></div><div className="admin-metric"><b>86</b><span>assistències validades</span></div><div className="progress"><span style={{width:"72%"}}/></div><p className="note">Dades fictícies de demostració.</p></section><section className="panel"><div className="panel-heading"><h3>Accions ràpides</h3></div><button className="dark-button full" onClick={()=>setSection("gestio")}>＋ Crear activitat</button><button className="outline-button full" onClick={()=>setSection("assistencies")}>Validar assistències ↗</button><button className="outline-button full" onClick={()=>setSection("governanca")}>Gestionar votacions ↗</button></section></div></>}

          {role === "admin" && section === "gestio" && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">PROGRAMACIÓ</span><h3>Activitats</h3></div><button className="dark-button" onClick={()=>setShowNew(v=>!v)}>＋ Nova activitat</button></div>{showNew&&<div className="create-form"><label>Nom de l'activitat<input value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="Ex. Taller de fotografia"/></label><label>Recompensa KES<input type="number" min="0" value={newReward} onChange={e=>setNewReward(e.target.value)}/></label><button className="dark-button" onClick={createActivity}>Crear activitat</button></div>}<div className="activity-list">{activities.map(a=><div className="activity-row" key={a.id}><div className="activity-main"><strong>{a.title}</strong><span>{a.date} · {a.place}</span></div><div className="reward">+{a.reward} KES</div><span className={a.status==="Completada"?"done-label":"count-pill"}>{a.status}</span></div>)}</div></section>}

          {role === "admin" && section === "assistencies" && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">CONTROL DE PARTICIPACIÓ</span><h3>Validació d'assistències</h3></div><span className="count-pill">LECTOR QR · DEMO</span></div><div className="scanner-layout"><div className="scanner-view"><><video ref={videoRef} muted playsInline className={scanActive ? "" : "video-hidden"}/>{!scanActive && <div className="scanner-placeholder">▦<small>LECTOR QR</small></div>}</></div><div className="scanner-controls"><h3>Escaneig de codis QR</h3><p>Lectura local amb la càmera. Escanejar no valida per si sol la identitat ni registra una assistència.</p><button className="dark-button" onClick={scanActive ? stopScanner : startScanner}>{scanActive ? "Aturar càmera" : "Activar càmera"}</button>{cameraError && <p className="camera-error">{cameraError}</p>}<label className="scan-input">Token llegit<input value={scanValue} onChange={e=>setScanValue(e.target.value)} placeholder="Enganxa el token QR"/></label><button className="outline-button" onClick={()=>showNotice(scanValue.trim()?"Token rebut. Cal verificar-lo al backend abans de confirmar.":"Introdueix o escaneja un token.")}>Verificar token</button></div></div><div className="activity-list">{activities.map(a=><div className="activity-row" key={a.id}><div className="activity-main"><strong>{a.title}</strong><span>{a.date} · {a.place}</span></div><span className={a.status==="Completada"?"done-label":"count-pill"}>{a.status==="Completada"?"Validada":"Pendent"}</span><button className="small-action" onClick={()=>createActivityQr(a)}>Generar QR</button><button className="small-action" onClick={()=>{if(a.status==="Completada") return showNotice("Ja consta com a completada en aquesta demo.");attend(a);}}>Validar manualment</button></div>)}</div>{activityQr && <div className="activity-qr-card"><div><span className="eyebrow">QR D'ACTIVITAT · TOKEN DEMO</span><h3>{activityQr.title}</h3><p className="note">Token local de demostració. En producció cal signatura, caducitat i prevenció de reutilització al servidor.</p></div><img src={activityQr.url} alt="QR d'activitat"/><button className="outline-button" onClick={()=>{const a=document.createElement("a");a.href=activityQr.url;a.download="kes-activity-qr.png";a.click();}}>Descarregar QR</button></div>}<p className="note">La validació no escriu a una base de dades ni emet KES on-chain. La unicitat real requereix una restricció per activitat + membre i una operació idempotent.</p></section>}

          {role === "admin" && section === "membres" && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">COMUNITAT</span><h3>Membres</h3></div><span className="count-pill">248 membres</span></div>{[["Alex R.","alexr","1.250","Actiu"],["Júlia M.","juliam","860","Activa"],["Pol G.","polg","420","Actiu"],["Laia S.","laias","120","Activa"]].map((m,i)=><div className="member-row" key={m[1]}><div className="avatar">{m[0][0]}</div><div><strong>{m[0]}</strong><small>@{m[1]}</small></div><b>{m[2]} KES</b><span className="done-label">{m[3]}</span></div>)}</section>}

          {role === "admin" && section === "governanca" && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">DECISIÓ COL·LECTIVA</span><h3>Governança</h3></div><button className="dark-button" onClick={()=>showNotice("Formulari de nova proposta: properament.")}>＋ Nova proposta</button></div>{proposals.map(p=><div className="admin-proposal" key={p.id}><div><strong>{p.title}</strong><small>{p.ends}</small></div><div className="proposal-total">{p.yes+p.no} vots ponderats</div><span className="live-dot">OBERTA</span></div>)}<p className="note">Les votacions d'aquesta maqueta són locals. En producció, els resultats i els snapshots es validaran amb els contractes de governança.</p></section>}
        </div>
        <footer className="footer"><span>KES DAO · ESPAI JOVE</span><span>PROTOTIP 0.5 · SENSE BLOCKCHAIN CONNECTADA</span></footer>
      </section>
    </main>
  );
}
