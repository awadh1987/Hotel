import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, num } from "./ui";
import { routes, rooms } from "./data";

// Illustrated architectural-topographic SVG estate map of KALDRA (supports Daylight & After Dark)
function EstateCanvas({ night, activeStop }) {
  return (
    <svg
      className="estate-canvas"
      viewBox="0 0 1536 1024"
      role="img"
      aria-label="Illustrated topographic atlas of KALDRA lodge, birch ledges, cedar sauna, and timber fjord pier"
    >
      <defs>
        <linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#efeae0" />
          <stop offset="100%" stopColor="#dde3dc" />
        </linearGradient>
        <linearGradient id="skyNight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#091821" />
          <stop offset="100%" stopColor="#122b38" />
        </linearGradient>
        <linearGradient id="fjordDay" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#355866" />
          <stop offset="55%" stopColor="#1f4150" />
          <stop offset="100%" stopColor="#153240" />
        </linearGradient>
        <linearGradient id="fjordNight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#081a24" />
          <stop offset="60%" stopColor="#0c2431" />
          <stop offset="100%" stopColor="#06141d" />
        </linearGradient>
        <linearGradient id="slopeDay" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#cfd7c9" />
          <stop offset="55%" stopColor="#9db09a" />
          <stop offset="100%" stopColor="#6a8172" />
        </linearGradient>
        <linearGradient id="slopeNight" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#182c32" />
          <stop offset="55%" stopColor="#12242a" />
          <stop offset="100%" stopColor="#0c1b22" />
        </linearGradient>
      </defs>

      {/* Atmospheric backdrop */}
      <rect width="1536" height="1024" fill={night ? "url(#skyNight)" : "url(#skyDay)"} />

      {/* Distant opposite fjord ridge */}
      <path
        d="M0 190 Q240 120 490 168 T1040 135 T1536 175 L1536 420 L0 420 Z"
        fill={night ? "#0e222c" : "#c5d0ce"}
      />

      {/* Deep Aurlandsfjord water */}
      <path
        d="M0 540 Q320 500 680 565 T1536 520 L1536 1024 L0 1024 Z"
        fill={night ? "url(#fjordNight)" : "url(#fjordDay)"}
      />

      {/* KALDRA Granite Headland & Terraced Birch Slope */}
      <path
        d="M0 160 Q310 130 610 155 T1140 190 Q1380 220 1536 310 L1536 575 Q1280 655 1030 695 Q760 730 480 640 Q210 565 0 605 Z"
        fill={night ? "url(#slopeNight)" : "url(#slopeDay)"}
      />

      {/* Topographic contour elevation lines */}
      <g
        fill="none"
        stroke={night ? "#89a9b5" : "#273d36"}
        strokeOpacity={night ? 0.16 : 0.18}
        strokeWidth="1.4"
      >
        <path d="M30 230 Q360 195 720 225 T1360 320" />
        <path d="M20 315 Q390 275 760 315 T1410 410" />
        <path d="M40 410 Q420 380 790 430 T1380 510" />
        <path d="M90 505 Q460 495 820 545 T1290 615" />
      </g>

      {/* Glacial meltwater cascade (left canyon) */}
      <path
        d="M272 178 Q250 325 224 445 T190 615"
        fill="none"
        stroke={night ? "#5c8fa3" : "#dceef2"}
        strokeWidth="12"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <path
        d="M272 178 Q250 325 224 445 T190 615"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeDasharray="10 14"
        strokeOpacity="0.65"
      />

      {/* Stylized Birch & Spruce Clusters */}
      <g fill={night ? "#1f3a3e" : "#4d6758"} stroke={night ? "#365c61" : "#233830"} strokeWidth="1.2">
        {[
          [145, 215, 22], [195, 245, 18], [320, 225, 20], [365, 260, 17],
          [1040, 250, 21], [1110, 275, 18], [480, 415, 19], [535, 445, 16],
          [940, 470, 20], [1005, 500, 17], [1220, 430, 19], [320, 495, 18],
        ].map(([cx, cy, r], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r={r} />
            <circle cx={cx + r * 0.65} cy={cy + r * 0.35} r={r * 0.72} />
          </g>
        ))}
      </g>

      {/* 1. Main Lodge Cantilever (Center Upper Ridge: x=53%, y=23% -> 814, 235) */}
      <g transform="translate(740, 188)">
        <polygon points="0,34 150,12 182,42 32,64" fill={night ? "#2c3d44" : "#3a4a4e"} />
        <rect x="26" y="42" width="128" height="44" fill={night ? "#213138" : "#6c5a49"} stroke="#1b2a2f" strokeWidth="1.5" />
        {/* Warm glowing windows */}
        {[40, 66, 92, 118].map((wx) => (
          <rect
            key={wx}
            x={wx}
            y="52"
            width="18"
            height="24"
            fill={night ? "#ffcb72" : "#e8dcc4"}
            fillOpacity={night ? 0.92 : 0.85}
          />
        ))}
        {/* Cantilever deck */}
        <path d="M-12 78 L168 78 L168 86 L-12 86 Z" fill={night ? "#3b474a" : "#b8a389"} />
      </g>

      {/* 3. The Hearth Room & Terrace (Right Ridge: x=79%, y=32% -> 1213, 327) */}
      <g transform="translate(1152, 294)">
        <polygon points="0,24 106,10 124,34 18,48" fill={night ? "#2c3d44" : "#445356"} />
        <rect x="16" y="34" width="90" height="32" fill={night ? "#24353c" : "#806b57"} stroke="#1b2a2f" strokeWidth="1.4" />
        <rect x="30" y="42" width="24" height="16" fill={night ? "#ffc86b" : "#ede1ca"} />
        <rect x="66" y="42" width="24" height="16" fill={night ? "#ffc86b" : "#ede1ca"} />
      </g>

      {/* 4. Cedar Sauna & Basalt Plunge (Left Lower Ledge: x=24%, y=56% -> 368, 573) */}
      <g transform="translate(310, 540)">
        <rect x="0" y="28" width="126" height="24" fill={night ? "#15262e" : "#273b42"} />
        <rect x="10" y="32" width="52" height="16" fill={night ? "#2e5f73" : "#6391a3"} />
        <rect x="68" y="8" width="54" height="36" fill={night ? "#2e3d42" : "#a38768"} stroke="#1b2a2f" strokeWidth="1.4" />
        <rect x="78" y="16" width="26" height="18" fill={night ? "#ffb85c" : "#f0e3cc"} />
      </g>

      {/* 5. Cliffside Cabins Walk (Mid Ridge: x=52%, y=49% -> 798, 501) */}
      <g transform="translate(744, 470)">
        {[0, 48, 96].map((ox) => (
          <g key={ox} transform={`translate(${ox}, ${ox * 0.14})`}>
            <polygon points="0,14 34,8 40,20 6,26" fill={night ? "#2c3d44" : "#3a4a4e"} />
            <rect x="6" y="20" width="28" height="18" fill={night ? "#263840" : "#7c6753"} />
            <rect x="13" y="25" width="12" height="9" fill={night ? "#ffd07a" : "#efe5d2"} />
          </g>
        ))}
      </g>

      {/* 6. Timber Fjord Pier & Boathouse Bar (Lower Right Shore: x=76%, y=71% -> 1167, 727) */}
      <g transform="translate(1080, 682)">
        {/* Falu-red traditional boathouse */}
        <polygon points="0,24 58,10 74,28 16,42" fill={night ? "#362523" : "#404d50"} />
        <rect x="14" y="28" width="48" height="28" fill={night ? "#6b261c" : "#b83b28"} stroke="#1b2a2f" strokeWidth="1.3" />
        <rect x="28" y="36" width="16" height="14" fill={night ? "#ffd07a" : "#f5ebd8"} />
        {/* Timber jetty */}
        <rect x="64" y="42" width="128" height="18" fill={night ? "#374347" : "#a69278"} stroke="#1b2a2f" strokeWidth="1.2" />
        <line x1="88" y1="60" x2="88" y2="74" stroke="#1b2a2f" strokeWidth="2.5" />
        <line x1="130" y1="60" x2="130" y2="74" stroke="#1b2a2f" strokeWidth="2.5" />
        <line x1="172" y1="60" x2="172" y2="74" stroke="#1b2a2f" strokeWidth="2.5" />
      </g>

      {/* Starlight speckles when After Dark */}
      {night && (
        <g fill="#f7f6f2" fillOpacity="0.72">
          {[
            [120, 48], [260, 74], [410, 42], [580, 68], [720, 36],
            [890, 58], [1040, 40], [1220, 72], [1390, 48], [1470, 92],
            [330, 108], [640, 102], [960, 94], [1310, 118],
          ].map(([sx, sy], idx) => (
            <circle key={idx} cx={sx} cy={sy} r={idx % 3 === 0 ? 2.2 : 1.4} />
          ))}
        </g>
      )}

      {/* Compass Rose (bottom left of fjord water) */}
      <g
        transform="translate(110, 910)"
        stroke={night ? "#f7f6f2" : "#f7f6f2"}
        strokeOpacity="0.58"
        fill="none"
        strokeWidth="1.2"
      >
        <circle r="30" />
        <path d="M0 -38 V38 M-38 0 H38" />
        <polygon points="0,-24 6,-4 0,-9 -6,-4" fill="#b83b28" stroke="none" />
        <text
          x="0"
          y="-44"
          textAnchor="middle"
          fontSize="12"
          fontFamily="'Syne Variable', sans-serif"
          fill="#f7f6f2"
          stroke="none"
          letterSpacing="2"
        >
          N
        </text>
      </g>

      {/* Scale & Fjord label */}
      <text
        x="768"
        y="956"
        textAnchor="middle"
        fontSize="20"
        fontFamily="'Syne Variable', sans-serif"
        fill="#f7f6f2"
        fillOpacity="0.58"
        letterSpacing="14"
      >
        AURLANDSFJORD
      </text>

      {/* Lantern Glows (After Dark) */}
      <g className="lanterns">
        {[788, 840, 1192, 1116, 1218, 398].map((xx, i) => (
          <circle
            key={i}
            cx={xx}
            cy={[252, 252, 344, 722, 722, 566][i]}
            r="22"
            fill="#ffd27d"
          />
        ))}
      </g>

      {/* Fjord Water Ripples */}
      <g className="ripples" fill="none" stroke="white" strokeWidth="1.8">
        {Array.from({ length: 14 }, (_, i) => (
          <path
            d={
              "M" +
              (190 + ((i * 213) % 1020)) +
              " " +
              (754 + ((i * 29) % 136)) +
              "q18 4 36 0t36 0"
            }
            key={i}
          />
        ))}
      </g>

      {/* Gliding Wooden Launch Stella */}
      {!night && (
        <g
          className="littleboat"
          stroke="#1b2a2f"
          strokeWidth="1.4"
          fill="#f7f6f2"
        >
          <path
            d="M420 842 Q475 848 532 838 L516 856 L436 858 Z"
            fill="#8c542e"
          />
          <path d="M446 842 L456 824 L498 824 L506 840 Z" fill="#f7f6f2" />
          <path d="M422 842 L416 820" stroke="#1b2a2f" />
          <path d="M416 820 L402 824 L416 829 Z" fill="#b83b28" stroke="none" />
          <path d="M350 860 L452 856 M405 863 L496 858" stroke="#fff" strokeOpacity="0.7" />
        </g>
      )}

      {/* Animated Footpath from Main Lodge to Active Stop */}
      {activeStop > 0 && (
        <path
          key={activeStop}
          className="footpath"
          d={
            [
              "",
              "M814 265 Q590 250 420 260 T270 250",
              "M814 265 Q1010 278 1205 326",
              "M814 265 Q610 385 490 480 T370 572",
              "M814 265 Q825 385 802 496",
              "M814 265 Q990 385 1030 535 T1168 725",
            ][activeStop]
          }
        />
      )}
    </svg>
  );
}

export function EstatePreviewGraphic() {
  return <EstateCanvas night={false} activeStop={0} />;
}

export function Estate({ stops }) {
  const [n, set] = useState(0),
    [night, light] = useState(false),
    [zoom, scale] = useState(1);
  const [pos, pan] = useState([0, 0]);
  const drag = useRef(null);
  const [title, x, y, pic, copy, url] = stops[n];

  function clamp(offset, z) {
    return offset.map((v) =>
      Math.max(-50 * (z - 1), Math.min(50 * (z - 1), v)),
    );
  }
  function focus(z, index = n) {
    const [_, tx, ty] = stops[index];
    scale(z);
    pan(clamp([(50 - tx) * z, (50 - ty) * z], z));
  }
  function pick(i) {
    set(i);
    focus(zoom, i);
  }
  function begin(e) {
    if (zoom === 1 || e.target.closest("button")) return;
    const { width, height } = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, width, height, pos };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add("dragging");
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    pan(
      clamp(
        [
          d.pos[0] + (100 * (e.clientX - d.x)) / d.width,
          d.pos[1] + (100 * (e.clientY - d.y)) / d.height,
        ],
        zoom,
      ),
    );
  }
  function finish(e) {
    drag.current = null;
    e.currentTarget.classList.remove("dragging");
  }

  return (
    <section className={"map " + (night ? "afterDark" : "")}>
      <section className="ed-s2-head">
        <div className="ed-folio-sm">
          Estate Atlas
          <br />
          Six Stops
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display">Walk KALDRA</h1>
        </div>
        <div className="ed-num">{num(n + 1)}</div>
      </section>
      <section className="ed-meta">
        <span>
          Current stop<strong>{title}</strong>
        </span>
        <span>
          Atmosphere<strong>{night ? "After dark" : "Daylight"}</strong>
        </span>
        <span>
          Zoom<strong>{100 * zoom}%</strong>
        </span>
        <span>
          Index<strong>{num(n + 1)} of 06</strong>
        </span>
      </section>
      <div>
        <div className="mapSide">
          <div className="row maptools">
            <button className="label" onClick={() => light(!night)}>
              {night ? "Daylight" : "After dark"}
            </button>
            <span>
              <button
                onClick={() => focus(zoom - 0.5)}
                disabled={zoom === 1}
                aria-label="Zoom out map"
              >
                −
              </button>
              <button onClick={() => focus(1)} aria-label="Reset zoom">
                {100 * zoom}%
              </button>
              <button
                onClick={() => focus(zoom + 0.5)}
                disabled={zoom >= 3}
                aria-label="Zoom in map"
              >
                +
              </button>
            </span>
          </div>
          <div
            className={"viewport " + (zoom > 1 ? "zoomed" : "")}
            onPointerDown={begin}
            onPointerMove={move}
            onLostPointerCapture={finish}
            onPointerCancel={finish}
            onPointerUp={finish}
          >
            <div
              className="drawing"
              style={{
                transform:
                  "translate(" +
                  pos[0] +
                  "%," +
                  pos[1] +
                  "%) scale(" +
                  zoom +
                  ")",
                "--inverse": 1 / zoom,
              }}
            >
              <EstateCanvas night={night} activeStop={n} />
              {stops.map(([name, px, py], i) => (
                <button
                  style={{ left: px + "%", top: py + "%" }}
                  key={name}
                  aria-label={name}
                  aria-pressed={n === i}
                  onClick={() => pick(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="stop" aria-live="polite">
          <Photo id={pic} key={pic} eager />
          <span className="label">{num(n + 1)} / 06</span>
          <h3>{title}</h3>
          <p>{copy}</p>
          {n === 0 && (
            <div className="ed-open-block">
              <div className="ed-open-title">All eight cabins &amp; suites</div>
              <div className="roomList">
                {rooms.map((r) => (
                  <Link key={r.slug} to={r.url}>
                    {r.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <Action to={url}>{routes[url]}</Action>
        </div>
      </div>
      <div className="filters">
        {stops.map(([name], i) => (
          <button key={name} aria-pressed={n === i} onClick={() => pick(i)}>
            {i + 1}. {name}
          </button>
        ))}
      </div>
    </section>
  );
}
