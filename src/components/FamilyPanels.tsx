import { useEffect, useState } from "react";
import { ageBands, topicsForAge, type AgeLevel } from "../data/topics";
import { words } from "../data";
import { familyData, resetFamilyData } from "../db";

type Data = Awaited<ReturnType<typeof familyData>>;
const wordsById = new Map(words.map((word) => [word.id, word]));
const dayLabel = new Intl.DateTimeFormat("vi-VN", { weekday: "short" });

export function FamilyPanels({
  age,
  chooseAge,
}: {
  age: AgeLevel | null;
  chooseAge: (age: AgeLevel) => void;
}) {
  const [data, setData] = useState<Data>();
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let mounted = true;
    void familyData().then(
      (value) => {
        if (mounted) setData(value);
      },
      () => {
        if (mounted) setMessage("Không đọc được dữ liệu lưu trên máy.");
      },
    );
    return () => {
      mounted = false;
    };
  }, []);
  const current = topicsForAge(age ?? 1);
  const allowed = new Set(
    current.flatMap((topic) => topic.words.map((word) => word.id)),
  );
  const review = (data?.words ?? [])
    .filter((word) => allowed.has(word.id) && word.accuracy < 1)
    .sort((a, b) => a.accuracy - b.accuracy || b.lastSeenAt - a.lastSeenAt);
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (6 - i));
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return {
      name: dayLabel.format(start),
      count: (data?.races ?? []).filter(
        (race) => race.createdAt >= +start && race.createdAt < +end,
      ).length,
    };
  });
  const max = Math.max(1, ...days.map((day) => day.count));
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - 6);
  const practiced = data?.words.filter(
    (word) => word.lastSeenAt >= +weekStart,
  ).length;

  async function exportData() {
    try {
      const snapshot = await familyData();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot, null, 2)], {
          type: "application/json",
        }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "finney-racing-family-data.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage("Không xuất được dữ liệu. Hãy thử lại.");
    }
  }
  async function wipe() {
    setBusy(true);
    try {
      await resetFamilyData();
      setData({ settings: [], words: [], races: [] });
      location.reload();
    } catch {
      setBusy(false);
      setMessage("Chưa xóa được dữ liệu. Hãy thử lại.");
    }
  }
  return (
    <>
      <div className="family-panel">
        <h2>Độ tuổi &amp; nội dung</h2>
        <p>
          {allowed.size}/203 từ trong {current.length} chủ đề
        </p>
        <progress max={203} value={allowed.size} aria-label="Số từ hiển thị" />
        {ageBands.map(({ level, label }) => (
          <button
            key={level}
            aria-pressed={(age ?? 1) === level}
            onClick={() => chooseAge(level)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        role="region"
        className="family-panel vocabulary-stats"
        aria-label="Thống kê từ vựng"
      >
        <h2>Thống kê từ vựng</h2>
        <div className="vocabulary-metrics">
          <div>
            <strong>{practiced ?? "–"}</strong>
            <span>Từ đã luyện trong 7 ngày</span>
          </div>
          <div>
            <strong>{data ? review.length : "–"}</strong>
            <span>Từ cần ôn theo độ tuổi</span>
          </div>
        </div>
        <h3>Lượt đua trong 7 ngày</h3>
        <ul className="activity-bars" aria-label="Số lượt đua theo ngày">
          {days.map((day, i) => (
            <li key={i}>
              <b>{data ? day.count : "–"}</b>
              <span
                aria-hidden="true"
                style={
                  {
                    "--bar-fill": (day.count / max) * 100 + "%",
                  } as React.CSSProperties
                }
              />
              <small>{day.name}</small>
            </li>
          ))}
        </ul>
        <h3>Từ cần ôn</h3>
        {data &&
          (review.length === 0 ? (
            <p>Chưa có từ cần ôn trong nhóm tuổi này.</p>
          ) : (
            <ul className="review-words">
              {review.slice(0, 6).map((entry) => {
                const word = wordsById.get(entry.id);
                return (
                  word && (
                    <li key={word.id}>
                      <img src={word.img} alt="" loading="lazy" />
                      <span>
                        <strong lang="en">{word.en}</strong>
                        <small>{word.vi}</small>
                      </span>
                      <b>{Math.round(entry.accuracy * 100)}% đúng</b>
                    </li>
                  )
                );
              })}
            </ul>
          ))}
        {review.length > 6 && <p>Hiện 6 từ có tỷ lệ đúng thấp nhất.</p>}
      </div>
      <details className="family-panel">
        <summary>Xem tất cả chủ đề</summary>
        <ul>
          {topicsForAge(3).map((topic) => (
            <li key={topic.id}>
              {topic.name} ·{" "}
              {current.find((item) => item.id === topic.id)?.words.length ?? 0}/
              {topic.words.length} từ
            </li>
          ))}
        </ul>
      </details>
      <div className="family-panel">
        <h2>Quyền riêng tư &amp; dữ liệu</h2>
        <a
          className="privacy-link"
          href="/privacy.html"
          target="_blank"
          rel="noopener"
        >
          Chính sách quyền riêng tư · Privacy Policy
        </a>
        <button onClick={exportData}>Xuất dữ liệu JSON</button>
        <button
          onClick={() => {
            setConfirm(true);
            setMessage("");
          }}
        >
          Xóa dữ liệu gia đình
        </button>
        {confirm && (
          <div>
            <p>
              Xóa lịch sử đua, tiến độ từ và cài đặt Finney Racing trên máy này?
            </p>
            <button disabled={busy} onClick={wipe}>
              Xác nhận xóa
            </button>
            <button disabled={busy} onClick={() => setConfirm(false)}>
              Hủy
            </button>
          </div>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </>
  );
}
