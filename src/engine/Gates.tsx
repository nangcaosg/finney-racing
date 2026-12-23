export function Gates({
  highlighted,
  round,
  playing,
  feedback,
  gate,
  choose,
}: {
  highlighted: number;
  round: number;
  playing: boolean;
  feedback: boolean;
  gate: { id: string; img: string; en: string }[];
  choose: (i: number) => void;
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
          className={highlighted < 0 ? undefined : highlighted === i ? "highlighted" : "dim"}
          aria-label={w.en}
          style={
            w.en.length > 4
              ? {
                  fontSize:
                    "min(" +
                    (matchMedia("(orientation:portrait)").matches ? 39 : 22) /
                      Math.max(7, ...w.en.split(" ").map((s) => s.length)) +
                    "vw,4dvh)",
                }
              : {}
          }
          disabled={!!feedback}
          key={w.id}
          onClick={() => choose(i)}
        >
          <img alt="" src={w.img} />
          {w.en}
        </button>
      ))}
    </div>
  );
}
