import { useEffect, useState } from "react";
import Icon from "../ui/Icon";
import "./ZoomButton.css";

const CHAVE_ARMAZENAMENTO = "construmoveis-zoom-nivel";
const NIVEL_MAXIMO = 3;
const PASSO = 5;

export default function ZoomButton() {
  const [nivel, setNivel] = useState(() => {
    const salvo = Number(window.localStorage.getItem(CHAVE_ARMAZENAMENTO));
    return Number.isFinite(salvo)
      ? Math.min(NIVEL_MAXIMO, Math.max(0, salvo))
      : 0;
  });

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--zoom-offset",
      `${nivel * PASSO}px`,
    );
    window.localStorage.setItem(CHAVE_ARMAZENAMENTO, String(nivel));
  }, [nivel]);

  const aumentar = () => setNivel((atual) => Math.min(NIVEL_MAXIMO, atual + 1));
  const diminuir = () => setNivel((atual) => Math.max(0, atual - 1));

  return (
    <div className="zoom-controle" role="group" aria-label="Controle de zoom da tipografia">
      <button
        type="button"
        className="zoom-controle__botao"
        onClick={diminuir}
        disabled={nivel === 0}
        aria-label="Diminuir zoom da tipografia"
        title="Diminuir zoom"
      >
        <span aria-hidden="true">−</span>
      </button>

      <span className="zoom-controle__icone" aria-hidden="true" title={`Zoom ${nivel} de ${NIVEL_MAXIMO}`}>
        <Icon name="search" size={18} />
      </span>

      <button
        type="button"
        className="zoom-controle__botao"
        onClick={aumentar}
        disabled={nivel === NIVEL_MAXIMO}
        aria-label="Aumentar zoom da tipografia"
        title="Aumentar zoom"
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}