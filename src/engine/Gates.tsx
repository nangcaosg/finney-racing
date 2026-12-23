export function Gates({
  round,
  playing,
  feedback,
  gate,
  choose,
  cards = false,
}: {
  round: number;
  playing: boolean;
  feedback: string;
  gate: { id: string; img: string; en: string }[];
  choose: (i: number) => void;
  cards?: boolean;
}) {
  return (
    <div
      key={round}
      className={cards ? "gates" : "gates zones"}
      style={
        cards
          ? { animationPlayState: playing && !feedback ? "running" : "paused" }
          : undefined
      }
    >
      {gate.map((w, i) => (
        <button
          disabled={!!feedback}
          key={w.id}
          aria-label={w.en}
          onClick={() => choose(i)}
        >
          {cards && <img alt="" src={w.img} />}
          {w.en}
        </button>
      ))}
    </div>
  );
}
