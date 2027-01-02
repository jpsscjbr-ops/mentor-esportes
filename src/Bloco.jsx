import { PAPEIS, TIPOS, dur, num, resumoAtiv, ultimaDe } from './ativ'

// Formulário de um bloco de cardio (um trecho da sessão).
export default function BlocoForm({ b, onChange, onRemover, historico, rotulo, extra }) {
  const t = TIPOS[b.tipo]
  const set = (k, v) => onChange({ ...b, [k]: v })
  const campo = (k) => ({ value: b[k] ?? '', onChange: (e) => set(k, e.target.value) })
  const min = dur(b.dur)
  const d = t.metros ? num(b.dist) / 1000 : num(b.dist)
  const ao = min > 0 ? resumoAtiv(b.tipo, { min, km: d > 0 ? d : 0 }) : ''
  const ult = ultimaDe(historico, b.tipo, b.papel)
  return (
    <div className="cartao bloco faixa">
      <div className="linha">
        <strong className="num">{rotulo}</strong>
        {onRemover && <button type="button" aria-label={`Remover ${rotulo}`} onClick={onRemover}>✕</button>}
      </div>
      {extra}
      <div className="fichas">
        {Object.entries(TIPOS).map(([k, v]) => (
          <button type="button" key={k} className={k === b.tipo ? 'marcada' : ''} aria-pressed={k === b.tipo}
            onClick={() => onChange({ ...b, tipo: k, sub: '', nome: '' })}>{v.nome}</button>
        ))}
      </div>
      <div className="grade">
        <label>Momento
          <select {...campo('papel')}><option value="">Não informar</option>{PAPEIS.map((p) => <option key={p}>{p}</option>)}</select>
        </label>
        {t.subtipos.length > 0 && (
          <label>Tipo de treino
            <select {...campo('sub')}><option value="">Não informar</option>{t.subtipos.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
        )}
      </div>
      {t.ask && <label>{t.ask}<input {...campo('nome')} placeholder={b.tipo === 'esporte' ? 'Ex.: futsal' : b.tipo === 'cardio' ? 'Ex.: esteira' : ''} /></label>}
      <div className="grade">
        <label>Duração<input placeholder="45 ou 32:15" {...campo('dur')} /></label>
        {(t.dist || t.metros) && (
          <label>Distância ({t.metros ? 'm' : 'km'})<input type="number" inputMode="decimal" min="0" step="any" {...campo('dist')} /></label>
        )}
      </div>
      {b.dur && !(min > 0) && <p className="alerta">Duração inválida. Use minutos (45), mm:ss (32:15) ou h:mm:ss (1:05:30).</p>}
      {ao && <p className="resumo-vivo num">{ao}</p>}
      <div className="grade">
        {t.extras.map(([k, rotulo2, mn, mx]) => (
          <label key={k}>{rotulo2}<input type="number" inputMode="decimal" min={mn} max={mx} step="any" {...campo(k)} /></label>
        ))}
        <label>Esforço percebido (0-10)<input type="number" inputMode="decimal" min="0" max="10" step="any" {...campo('esforco')} /></label>
      </div>
      {ult && <small className="suave">Última vez ({ult})</small>}
    </div>
  )
}
