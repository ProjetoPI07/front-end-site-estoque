import { useEffect, useRef, useState } from "react";

const opcoes = { 1: "Este mês", 3: "Últimos 3 meses", 6: "Últimos 6 meses", ano: "Este ano", dia: "Uma data específica" };
const formatar = dia => dia.split("-").reverse().join("/");

export default function FiltroPeriodo({ hoje, valor, aplicar }) {
  const [aberto, abrir] = useState(false);
  const [rascunho, editar] = useState(valor);
  const [pagina, paginar] = useState(hoje.slice(0, 7));
  const raiz = useRef(null);
  const botao = useRef(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = e => { if (!raiz.current.contains(e.target)) abrir(false); };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberto]);
  const fechar = () => { abrir(false); botao.current.focus(); };
  const [ano, mes] = pagina.split("-").map(Number);
  const mover = n => paginar(new Date(ano, mes - 1 + n, 1).toLocaleDateString("sv-SE").slice(0, 7));
  return <div className="dash-seletor" ref={raiz} onKeyDown={e => { if (aberto && e.key === "Escape") fechar(); }}
    onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) abrir(false); }}>
    <button ref={botao} className="dash-filtro" aria-expanded={aberto} onClick={() => {
      editar(valor); paginar(valor.dia.slice(0, 7)); abrir(!aberto);
    }}>Período <b>{valor.periodo === "dia" ? formatar(valor.dia) : opcoes[valor.periodo]} ⌄</b></button>
    {aberto && <div className="dash-popup" role="group" aria-label="Selecionar período">
      {Object.entries(opcoes).map(([id, nome]) => <button key={id} aria-pressed={rascunho.periodo === id}
        onClick={() => { if (id === "dia" && rascunho.periodo !== id) paginar(hoje.slice(0, 7));
          editar({ periodo: id, dia: rascunho.periodo === id ? rascunho.dia : hoje }); }}>{nome}</button>)}
      {rascunho.periodo === "dia" && <div className="dash-cal">
        <label>Data <input type="date" value={rascunho.dia} max={hoje} onChange={e => {
          if (e.target.value && e.target.validity.valid) {
            editar({ ...rascunho, dia: e.target.value }); paginar(e.target.value.slice(0, 7));
          }
        }} /></label>
        <div className="dash-cal-nav"><button aria-label="Mês anterior" onClick={() => mover(-1)}>‹</button>
          {new Date(ano, mes - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
          <button aria-label="Próximo mês" disabled={pagina >= hoje.slice(0, 7)} onClick={() => mover(1)}>›</button></div>
        <div className="dash-dias">{["D","S","T","Q","Q","S","S"].map((d,i) => <small key={i}>{d}</small>)}
          {Array.from({ length: new Date(ano, mes, 0).getDate() }, (_, i) => {
            const dia = `${pagina}-${String(i + 1).padStart(2,"0")}`;
            return <button key={dia} aria-label={formatar(dia)} aria-pressed={dia === rascunho.dia} disabled={dia > hoje}
              style={!i ? { gridColumnStart: new Date(ano, mes - 1, 1).getDay() + 1 } : undefined}
              onClick={() => editar({ ...rascunho, dia })}>{i + 1}</button>;
          })}</div>
      </div>}
      <footer><button onClick={fechar}>Cancelar</button><button onClick={() => { aplicar(rascunho); fechar(); }}>Aplicar</button></footer>
    </div>}
  </div>;
}
