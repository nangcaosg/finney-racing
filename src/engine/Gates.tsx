export function Gates({
  highlighted,
  round,
  playing,
  feedback,
  gate,
  choose,
  fork,
}: {
  highlighted: number;
  round: number;
  playing: boolean;
  feedback: boolean;
  gate: { id: string; img: string; en: string }[];
  choose: (i: number) => void;
  fork: { target: number; hazard: number } | null;
}) {
  return (
    <div
      key={round}
      className={feedback ? "gates passing" : "gates"}
      style={{
        animationPlayState: playing ? "running" : "paused",
      }}
    >
      {gate.map((w, i) => (
        <button
          className={
            highlighted < 0
              ? undefined
              : highlighted === i
                ? "highlighted"
                : "dim"
          }
          aria-label={fork?.hazard === i ? w.en + ", Wrong Turn" : w.en}
          data-hazard={fork?.hazard === i || undefined}
          data-target={fork?.target === i || undefined}
          disabled={!!feedback}
          key={w.id}
          onClick={() => choose(i)}
        >
          <img alt="" src={w.img} />
          {w.en}
          {fork?.hazard === i && <small>Wrong Turn</small>}
          {fork?.target === i && <small>★ Target</small>}
        </button>
      ))}
    </div>
  );
}
