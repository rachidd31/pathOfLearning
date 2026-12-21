'use client';
// Graph search you can watch (BFS, DFS, Dijkstra) or a path you build yourself by clicking nodes.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { C, T, Stage, Btn, Controls, fmt } from './kit';

function run(nodes, edges, algo, start, goal) {
  const adj = Object.fromEntries(nodes.map((n) => [n.id, []])); edges.forEach(([a, b, w = 1]) => { adj[a]?.push([b, w]); adj[b]?.push([a, w]); });
  Object.values(adj).forEach((l) => l.sort((p, q) => String(p[0]).localeCompare(String(q[0]))));
  const steps = []; const dist = { [start]: 0 }; const prev = {}; const seen = new Set();
  if (algo === 'dijkstra') {
    const open = new Set([start]);
    while (open.size) { const u = [...open].sort((a, b) => dist[a] - dist[b])[0]; open.delete(u); if (seen.has(u)) continue; seen.add(u); steps.push({ cur: u, seen: [...seen], frontier: [...open], dist: { ...dist } }); if (u === goal) break; for (const [v, w] of adj[u]) if (!seen.has(v) && (dist[v] === undefined || dist[u] + w < dist[v])) { dist[v] = dist[u] + w; prev[v] = u; open.add(v); } }
  } else {
    const q = [start]; const queued = new Set([start]);
    while (q.length) { const u = algo === 'dfs' ? q.pop() : q.shift(); if (seen.has(u)) continue; seen.add(u); steps.push({ cur: u, seen: [...seen], frontier: q.slice(), dist: { ...dist } }); if (u === goal) break; for (const [v, w] of (algo === 'dfs' ? adj[u].slice().reverse() : adj[u])) if (!seen.has(v) && (algo === 'dfs' || !queued.has(v))) { q.push(v); queued.add(v); if (dist[v] === undefined) { dist[v] = dist[u] + w; prev[v] = u; } } }
  }
  const path = []; if (goal && (goal in prev || goal === start)) { for (let c = goal; c !== undefined; c = prev[c]) path.unshift(c); }
  return { steps, path, adj, best: dist[goal] };
}
export default function GraphPath({ spec = {}, onState }) {
  const nodes = (spec.nodes || [{ id: 'A', x: 10, y: 50 }, { id: 'B', x: 35, y: 20 }, { id: 'C', x: 35, y: 80 }, { id: 'D', x: 65, y: 30 }, { id: 'E', x: 65, y: 75 }, { id: 'F', x: 90, y: 50 }]).slice(0, 16);
  const edges = spec.edges || [['A', 'B', 4], ['A', 'C', 2], ['B', 'D', 5], ['C', 'E', 3], ['C', 'B', 1], ['D', 'F', 2], ['E', 'F', 6], ['E', 'D', 1]];
  const algo = ['bfs', 'dfs', 'dijkstra'].includes(spec.algorithm) ? spec.algorithm : 'dijkstra'; const start = spec.start || nodes[0].id, goal = spec.goal || nodes.at(-1).id; const mode = spec.mode === 'pick' ? 'pick' : 'watch';
  const R = useMemo(() => run(nodes, edges, algo, start, goal), [JSON.stringify(nodes), JSON.stringify(edges), algo, start, goal]);
  const [k, setK] = useState(0); const [mine, setMine] = useState([start]); const [play, setPlay] = useState(false);
  const step = R.steps[Math.min(k, R.steps.length - 1)] || { seen: [], frontier: [], dist: {} }; const done = mode === 'watch' && k >= R.steps.length - 1;
  const w = (a, b) => (edges.find(([p, q]) => (p === a && q === b) || (p === b && q === a)) || [])[2] ?? 1;
  const myCost = mine.slice(1).reduce((s, v, i) => s + w(mine[i], v), 0); const reached = mine.at(-1) === goal;
  useEffect(() => { onState?.(mode === 'pick' ? { cost: myCost, reached, optimal: reached && Math.abs(myCost - R.best) < 1e-9, best: R.best } : { step: k, done, visited: step.seen.length }); }, [k, mine.join()]);
  const t = useRef(0); useEffect(() => { if (!play) return; t.current = setInterval(() => setK((x) => { if (x >= R.steps.length - 1) { setPlay(false); return x; } return x + 1; }), 700); return () => clearInterval(t.current); }, [play]);
  const Wd = 640, Hd = 320; const P = (id) => { const n = nodes.find((q) => q.id === id); return [20 + (n.x / 100) * (Wd - 40), 20 + (n.y / 100) * (Hd - 40)]; };
  const onPath = (a, b, p) => p.some((v, i) => i && ((p[i - 1] === a && v === b) || (p[i - 1] === b && v === a)));
  const click = (id) => { if (mode !== 'pick' || reached) return; const last = mine.at(-1); if (id === last && mine.length > 1) { setMine(mine.slice(0, -1)); return; } if (R.adj[last].some(([v]) => v === id) && !mine.includes(id)) setMine([...mine, id]); };
  return (
    <Stage caption={spec.caption || (mode === 'pick' ? (reached ? (Math.abs(myCost - R.best) < 1e-9 ? `Shortest path! cost ${fmt(myCost)}` : `Reached ${goal} with cost ${fmt(myCost)} — can you do better?`) : `Click neighbours to go from ${start} to ${goal}`) : `${algo.toUpperCase()} from ${start} · visiting ${step.cur || start}`)} h={Hd}>
      <svg viewBox={`0 0 ${Wd} ${Hd}`} className="block w-full select-none">
        {edges.map(([a, b, ew], i) => { const [x1, y1] = P(a), [x2, y2] = P(b); const hot = mode === 'pick' ? onPath(a, b, mine) : done && onPath(a, b, R.path);
          return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={hot ? C.yellow : C.ink} strokeWidth={hot ? 7 : 2} style={{ transition: `stroke ${T()}, stroke-width ${T()}` }} />{hot && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ink} strokeWidth="2" />}{ew !== undefined && spec.weights !== false && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} textAnchor="middle" fontSize="13" fontWeight="900" paintOrder="stroke" stroke="#fff" strokeWidth="4">{ew}</text>}</g>; })}
        {nodes.map((n) => { const [x, y] = P(n.id); const seen = step.seen.includes(n.id), front = step.frontier.includes(n.id), cur = step.cur === n.id, mineOn = mine.includes(n.id);
          const fill = mode === 'pick' ? (mineOn ? C.yellow : '#fff') : cur ? C.yellow : seen ? '#BFDBFE' : front ? '#FDE68A' : '#fff';
          return (
            <g key={n.id} onClick={() => click(n.id)} style={{ cursor: mode === 'pick' ? 'pointer' : 'default' }}>
              <circle cx={x} cy={y} r={cur ? 25 : 21} fill={fill} stroke={C.ink} strokeWidth={n.id === start || n.id === goal ? 4 : 2.5} style={{ transition: `fill ${T()}, r ${T(250)}` }} />
              <text x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="900">{n.label || n.id}</text>
              {mode === 'watch' && algo === 'dijkstra' && step.dist[n.id] !== undefined && <text x={x} y={y - 28} textAnchor="middle" fontSize="11" fontWeight="900" fill={C.blue} fontFamily="ui-monospace,monospace">d={fmt(step.dist[n.id])}</text>}
            </g>); })}
      </svg>
      <Controls>
        {mode === 'watch' ? <>
          <Btn onClick={() => setK((x) => Math.max(0, x - 1))} disabled={k === 0}>◀ Back</Btn>
          <Btn onClick={() => setK((x) => Math.min(R.steps.length - 1, x + 1))} disabled={done}>Step ▶</Btn>
          <Btn onClick={() => setPlay((p) => !p)} active={play}>{play ? 'Pause' : 'Play'}</Btn><Btn onClick={() => { setPlay(false); setK(0); }}>Reset</Btn>
          <span className="ml-auto font-mono text-xs font-black">visited {step.seen.length}/{nodes.length}{done && R.path.length ? ` · path ${R.path.join('→')}` : ''}</span>
        </> : <><Btn onClick={() => setMine([start])}>Reset</Btn><span className="ml-auto font-mono text-xs font-black">path {mine.join('→')} · cost {fmt(myCost)}</span></>}
      </Controls>
    </Stage>);
}
