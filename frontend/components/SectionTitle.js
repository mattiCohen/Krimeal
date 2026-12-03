export default function SectionTitle({ eyebrow, title, id, subtitle }) {
  return (
    <div className="section-title">
      {eyebrow ? <p className="eyebrow latin">{eyebrow}</p> : null}
      <h2 id={id}>{title}</h2>
      {subtitle ? <p className="section-subtitle">{subtitle}</p> : null}
    </div>
  );
}
