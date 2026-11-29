import { BRAND, DOT, LEFT_BRACKET, LEFT_VIEWBOX, MARK_VIEWBOX, RIGHT_BRACKET, RIGHT_VIEWBOX } from "./brand";

/** ロゴマーク。breathe を付けると、間の点がゆっくり呼吸する（探しているとき・待っているとき） */
export function IdaMark({ size = 32, breathe = false, className }: { size?: number; breathe?: boolean; className?: string }) {
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={LEFT_BRACKET + RIGHT_BRACKET} fill="var(--brand-ink)" />
      <circle cx={DOT.cx} cy={DOT.cy} r={DOT.r} fill="var(--rose)" className={breathe ? "dot-breathe" : undefined} />
    </svg>
  );
}

/** ロゴの組み合わせ（マーク + I D A + あいだ）。ロゴシートと同じ字間 */
export function IdaLockup({ size = 120 }: { size?: number }) {
  return (
    <div className="lockup" role="img" aria-label="IDA（あいだ）">
      <IdaMark size={size} breathe />
      <span className="lockup-word">IDA</span>
      <span className="lockup-kana">あいだ</span>
    </div>
  );
}

/** 相手のことばを、ロゴの二つの括弧で包む（「その人のことば」を間に置く） */
export function BracketQuote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <blockquote className={`bq ${className ?? ""}`}>
      <svg className="bq-l" viewBox={LEFT_VIEWBOX} aria-hidden="true" preserveAspectRatio="none">
        <path d={LEFT_BRACKET} fill="var(--brand-ink)" />
      </svg>
      <span className="bq-text">{children}</span>
      <svg className="bq-r" viewBox={RIGHT_VIEWBOX} aria-hidden="true" preserveAspectRatio="none">
        <path d={RIGHT_BRACKET} fill="var(--brand-ink)" />
      </svg>
    </blockquote>
  );
}

export { BRAND };
