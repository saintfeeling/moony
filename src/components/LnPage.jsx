// The Launcher page frame every page is built on: a header bar, an optional tab tray, the main column and a side column.
export function LnPage({ title, sub, actions, tabs, side, className = "", children }) {
  return (
    <div className={"page ln-page " + className}>
      <header className="ln-head">
        <div className="ln-head-txt"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
        {actions && <div className="ln-head-act">{actions}</div>}
      </header>
      {tabs && <div className="ln-tabs">{tabs}</div>}
      <div className={"ln-body" + (side ? " has-side" : "")}>
        <div className="ln-main">{children}</div>
        {side && <aside className="ln-side">{side}</aside>}
      </div>
    </div>
  );
}

export function LnPanel({ title, link, onLink, className = "", children }) {
  return (
    <section className={"ln-panel " + className}>
      {title && <header><h2>{title}</h2>{link && <button className="link" onClick={onLink}>{link}</button>}</header>}
      {children}
    </section>
  );
}

// A compact game row for side panels: rank or icon, name, one line of detail.
export function LnRow({ icon, rank, title, detail, onClick, right }) {
  return (
    <div className="ln-row" role="button" tabIndex={0} onClick={onClick} onKeyDown={(e) => e.key === "Enter" && onClick?.()}>
      {rank != null && <span className="ln-rank">{rank}</span>}
      {icon}
      <span className="ln-row-txt"><b className="ellipsis">{title}</b>{detail && <small className="ellipsis">{detail}</small>}</span>
      {right}
    </div>
  );
}
