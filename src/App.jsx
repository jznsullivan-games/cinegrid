import { useState } from "react";

const TMDB_KEY = "1cca9593ae9e362c5f33569e11401b0a";
const TMDB = "https://api.themoviedb.org/3";

const PUZZLE = {
  rows: ["Tom Hanks", "Natalie Portman", "Leonardo DiCaprio"],
  cols: [
    { label: "Released in the 1990s", check: (movie) => { const y = new Date(movie.release_date).getFullYear(); return y >= 1990 && y < 2000; } },
    { label: "Runtime over 2 Hours", check: (movie) => movie.runtime >= 120 },
    { label: "Drama or Thriller", check: (movie) => movie.genres?.some(g => [18, 53].includes(g.id)) },
  ]
};

const WINNING_LINES = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

function checkWinner(cells) {
  for (const [a,b,c] of WINNING_LINES) {
    if (cells[a] && cells[a].player === cells[b]?.player && cells[a].player === cells[c]?.player)
      return { player: cells[a].player, line: [a,b,c] };
  }
  if (cells.every(c => c !== null)) return { player: "draw" };
  return null;
}

async function validateWithTMDB(actorName, criteriaCheck, movieTitle) {
  const searchRes = await fetch(`${TMDB}/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(movieTitle)}`);
  const searchData = await searchRes.json();
  if (!searchData.results?.length) return { valid: false, reason: "Movie not found in TMDB" };

  const movieId = searchData.results[0].id;
  const [detailRes, creditsRes] = await Promise.all([
    fetch(`${TMDB}/movie/${movieId}?api_key=${TMDB_KEY}`),
    fetch(`${TMDB}/movie/${movieId}/credits?api_key=${TMDB_KEY}`)
  ]);
  const movie = await detailRes.json();
  const credits = await creditsRes.json();

  const lastName = actorName.split(" ").slice(-1)[0].toLowerCase();
  const actorMatch = credits.cast?.some(c => c.name.toLowerCase().includes(lastName));
  if (!actorMatch) return { valid: false, reason: `${actorName} not in that film's cast` };

  const criteriaMatch = criteriaCheck(movie);
  if (!criteriaMatch) return { valid: false, reason: "Doesn't meet the column criteria" };

  return { valid: true, movie: movie.title };
}

export default function CineGrid() {
  const [cells, setCells] = useState(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState(1);
  const [activeCell, setActiveCell] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [winner, setWinner] = useState(null);
  const [winLine, setWinLine] = useState([]);
  const [shakeCell, setShakeCell] = useState(null);

  const cellIndex = (row, col) => row * 3 + col;

  const handleCellClick = (row, col) => {
    const idx = cellIndex(row, col);
    if (cells[idx] || winner || loading) return;
    setActiveCell(idx);
    setInputValue("");
    setMessage(null);
  };

  const handleSubmit = async () => {
    if (!inputValue.trim() || activeCell === null || loading) return;
    const row = Math.floor(activeCell / 3);
    const col = activeCell % 3;

    setLoading(true);
    setMessage({ type: "checking", text: "Checking TMDB..." });

    try {
      const result = await validateWithTMDB(PUZZLE.rows[row], PUZZLE.cols[col].check, inputValue.trim());

      if (result.valid) {
        const newCells = [...cells];
        newCells[activeCell] = { player: currentPlayer, movie: result.movie || inputValue.trim() };
        setCells(newCells);
        setActiveCell(null);

        const gameResult = checkWinner(newCells);
        if (gameResult) {
          if (gameResult.player === "draw") {
            setMessage({ type: "draw", text: "It's a draw!" });
          } else {
            setWinner(gameResult.player);
            setWinLine(gameResult.line);
            setMessage({ type: "win", text: `Player ${gameResult.player} wins! 🎬` });
          }
        } else {
          setCurrentPlayer(p => p === 1 ? 2 : 1);
          setMessage({ type: "success", text: "✓ Correct!" });
          setTimeout(() => setMessage(null), 1500);
        }
      } else {
        setShakeCell(activeCell);
        setMessage({ type: "error", text: `✗ ${result.reason} — turn passes` });
        setTimeout(() => setShakeCell(null), 600);
        setTimeout(() => {
          setCurrentPlayer(p => p === 1 ? 2 : 1);
          setActiveCell(null);
          setMessage(null);
        }, 2000);
      }
    } catch (e) {
      setMessage({ type: "error", text: "Network error — try again" });
    }
    setLoading(false);
  };

  const handlePass = () => {
    setActiveCell(null);
    setInputValue("");
    setMessage(null);
    setCurrentPlayer(p => p === 1 ? 2 : 1);
  };

  const handleReset = () => {
    setCells(Array(9).fill(null));
    setCurrentPlayer(1);
    setActiveCell(null);
    setInputValue("");
    setMessage(null);
    setWinner(null);
    setWinLine([]);
  };

  const p1Color = "#e74c3c";
  const p2Color = "#3b82f6";
  const currentColor = currentPlayer === 1 ? p1Color : p2Color;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0a0f",
      backgroundImage: "radial-gradient(ellipse at 20% 50%, #1a0808 0%, transparent 55%), radial-gradient(ellipse at 80% 20%, #080814 0%, transparent 55%)",
      fontFamily: "'Georgia', serif",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "28px 16px",
      color: "#f0e6d3"
    }}>
      <style>{`
        @keyframes shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-5px)} 80%{transform:translateX(5px)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes winGlow { 0%,100%{box-shadow:0 0 12px rgba(255,215,0,0.3)} 50%{box-shadow:0 0 32px rgba(255,215,0,0.6)} }
        .cell-clickable:hover { background: #12121f !important; }
        input:focus { border-color: #b8860b !important; box-shadow: 0 0 0 2px rgba(184,134,11,0.15); }
      `}</style>

      {/* Title */}
      <div style={{ textAlign: "center", marginBottom: "32px" }}>
        <div style={{ fontSize: "9px", letterSpacing: "7px", color: "#b8860b", marginBottom: "10px" }}>★ NOW PLAYING ★</div>
        <h1 style={{ margin: 0, fontSize: "clamp(36px, 7vw, 56px)", fontWeight: "normal", letterSpacing: "6px", color: "#f5deb3", textShadow: "0 2px 40px rgba(184,134,11,0.2)" }}>
          CINE<span style={{ color: "#b8860b" }}>GRID</span>
        </h1>
        <div style={{ fontSize: "9px", letterSpacing: "5px", color: "#333", marginTop: "8px" }}>MOVIE TRIVIA · TIC-TAC-TOE</div>
      </div>

      {/* Player indicators */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "32px" }}>
        {[1, 2].map(p => (
          <div key={p} style={{
            display: "flex", alignItems: "center", gap: "8px",
            padding: "8px 22px", borderRadius: "3px",
            border: `1px solid ${currentPlayer === p && !winner ? (p === 1 ? p1Color : p2Color) : "#1e1e1e"}`,
            background: currentPlayer === p && !winner ? "rgba(255,255,255,0.02)" : "transparent",
            transition: "all 0.3s",
            opacity: winner && winner !== p ? 0.3 : 1
          }}>
            <div style={{
              width: "8px", height: "8px", borderRadius: "50%",
              background: p === 1 ? p1Color : p2Color,
              boxShadow: currentPlayer === p && !winner ? `0 0 10px ${p === 1 ? p1Color : p2Color}` : "none"
            }} />
            <span style={{ fontSize: "11px", letterSpacing: "3px", color: currentPlayer === p && !winner ? "#e0d0bc" : "#3a3a3a" }}>
              PLAYER {p}
            </span>
            {currentPlayer === p && !winner && <span style={{ fontSize: "8px", color: p === 1 ? p1Color : p2Color }}>▶</span>}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div style={{ width: "clamp(380px, 85vw, 600px)" }}>
        {/* Col headers */}
        <div style={{ display: "grid", gridTemplateColumns: "100px repeat(3, 1fr)", gap: "5px", marginBottom: "5px" }}>
          <div />
          {PUZZLE.cols.map((col, i) => (
            <div key={i} style={{ textAlign: "center", fontSize: "10px", color: "#b8860b", lineHeight: "1.5", padding: "0 4px", fontStyle: "italic", letterSpacing: "0.3px" }}>
              {col.label}
            </div>
          ))}
        </div>

        {/* Rows */}
        {PUZZLE.rows.map((actor, row) => (
          <div key={row} style={{ display: "grid", gridTemplateColumns: "100px repeat(3, 1fr)", gap: "5px", marginBottom: "5px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: "10px", fontSize: "11px", color: "#c9a96e", fontStyle: "italic", lineHeight: "1.4", textAlign: "right" }}>
              {actor}
            </div>
            {PUZZLE.cols.map((_, col) => {
              const idx = cellIndex(row, col);
              const cell = cells[idx];
              const isActive = activeCell === idx;
              const isWinCell = winLine.includes(idx);

              return (
                <div
                  key={col}
                  className={!cell && !winner ? "cell-clickable" : ""}
                  onClick={() => handleCellClick(row, col)}
                  style={{
                    aspectRatio: "1.1",
                    border: isWinCell ? "2px solid #ffd700" : isActive ? `2px solid ${currentColor}` : "1px solid #1a1a28",
                    borderRadius: "5px",
                    background: cell ? "rgba(34,197,94,0.1)" : isActive ? "rgba(255,255,255,0.02)" : "#0c0c17",
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: !cell && !winner ? "pointer" : "default",
                    animation: shakeCell === idx ? "shake 0.5s ease" : isWinCell ? "winGlow 1.5s ease infinite" : "none",
                    overflow: "hidden",
                    transition: "background 0.15s"
                  }}
                >
                  {cell ? (
                    <>
                      <div style={{
                        position: "absolute", top: "5px", right: "5px",
                        width: "7px", height: "7px", borderRadius: "50%",
                        background: cell.player === 1 ? p1Color : p2Color,
                        boxShadow: `0 0 6px ${cell.player === 1 ? p1Color : p2Color}`
                      }} />
                      <div style={{ padding: "8px", textAlign: "center", fontSize: "10px", color: "#86efac", lineHeight: "1.4", fontStyle: "italic" }}>
                        {cell.movie}
                      </div>
                    </>
                  ) : isActive ? (
                    <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: currentColor, animation: "pulse 1s ease infinite" }} />
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Input row */}
      {activeCell !== null && !winner && (
        <div style={{ marginTop: "22px", width: "clamp(380px, 85vw, 600px)", animation: "fadeIn 0.2s ease" }}>
          <div style={{ fontSize: "9px", color: "#b8860b", letterSpacing: "2px", textAlign: "center", marginBottom: "10px" }}>
            {PUZZLE.rows[Math.floor(activeCell/3)].toUpperCase()}  ×  {PUZZLE.cols[activeCell%3].label.toUpperCase()}
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              autoFocus
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSubmit()}
              placeholder="Enter a movie title..."
              disabled={loading}
              style={{
                flex: 1, padding: "12px 16px",
                background: "#0c0c17", border: "1px solid #1a1a28",
                borderRadius: "4px", color: "#f0e6d3",
                fontSize: "14px", fontFamily: "Georgia, serif",
                outline: "none", transition: "border-color 0.2s, box-shadow 0.2s"
              }}
            />
            <button onClick={handleSubmit} disabled={loading || !inputValue.trim()} style={{
              padding: "12px 22px", background: loading ? "#1a1a1a" : p1Color,
              border: "none", borderRadius: "4px", color: "#fff",
              fontSize: "11px", letterSpacing: "2px", cursor: loading || !inputValue.trim() ? "default" : "pointer",
              opacity: !inputValue.trim() ? 0.4 : 1, transition: "all 0.2s"
            }}>
              {loading ? "···" : "CLAIM"}
            </button>
            <button onClick={handlePass} disabled={loading} style={{
              padding: "12px 16px", background: "#0c0c17",
              border: "1px solid #1a1a28", borderRadius: "4px",
              color: "#444", fontSize: "11px", letterSpacing: "1px", cursor: "pointer"
            }}>
              PASS
            </button>
          </div>
        </div>
      )}

      {/* Message */}
      {message && (
        <div style={{
          marginTop: "14px", padding: "10px 28px", borderRadius: "3px",
          fontSize: "11px", letterSpacing: "1px", animation: "fadeIn 0.2s ease",
          background: message.type === "win" ? "rgba(255,215,0,0.06)" : message.type === "success" ? "rgba(34,197,94,0.06)" : message.type === "error" ? "rgba(231,76,60,0.06)" : "rgba(255,255,255,0.03)",
          border: `1px solid ${message.type === "win" ? "#ffd700" : message.type === "success" ? "#22c55e" : message.type === "error" ? "#e74c3c" : "#333"}`,
          color: message.type === "win" ? "#ffd700" : message.type === "success" ? "#22c55e" : message.type === "error" ? "#f87171" : "#666"
        }}>
          {message.text}
        </div>
      )}

      {/* New game button */}
      {(winner || cells.every(c => c !== null)) && (
        <button onClick={handleReset} style={{
          marginTop: "28px", padding: "13px 40px",
          background: "transparent", border: "1px solid #b8860b",
          borderRadius: "3px", color: "#b8860b",
          fontSize: "10px", letterSpacing: "5px", cursor: "pointer"
        }}>
          NEW GAME
        </button>
      )}

      {!activeCell && !winner && (
        <div style={{ marginTop: "36px", fontSize: "9px", color: "#1e1e2e", letterSpacing: "4px" }}>
          TAP A CELL TO CLAIM IT
        </div>
      )}
    </div>
  );
}