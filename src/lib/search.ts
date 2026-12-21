import 'server-only';
import { readConfig, searchKey, type SearchId } from './config';

export type Hit = { title: string; url: string; snippet: string };

export async function webSearch(query: string, id?: SearchId): Promise<Hit[]> {
  const cfg = readConfig();
  const which = id || cfg.search.provider;
  const key = searchKey(cfg, which);
  if (which === 'none' || !key) throw new Error('No search provider connected');
  const q = query.slice(0, 300);
  if (which === 'tavily') {
    const r = await fetch('https://api.tavily.com/search', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify({ query: q, max_results: 5 }) });
    if (!r.ok) throw new Error(`Tavily ${r.status}`);
    const j = await r.json();
    return (j.results || []).map((x: { title: string; url: string; content: string }) => ({ title: x.title, url: x.url, snippet: String(x.content || '').slice(0, 400) }));
  }
  if (which === 'brave') {
    const r = await fetch(`https://api.search.brave.com/res/v1/web/search?count=5&q=${encodeURIComponent(q)}`, { headers: { accept: 'application/json', 'x-subscription-token': key } });
    if (!r.ok) throw new Error(`Brave ${r.status}`);
    const j = await r.json();
    return (j.web?.results || []).map((x: { title: string; url: string; description: string }) => ({ title: x.title, url: x.url, snippet: String(x.description || '').replace(/<[^>]+>/g, '').slice(0, 400) }));
  }
  const r = await fetch('https://api.exa.ai/search', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key }, body: JSON.stringify({ query: q, numResults: 5, contents: { text: { maxCharacters: 400 } } }) });
  if (!r.ok) throw new Error(`Exa ${r.status}`);
  const j = await r.json();
  return (j.results || []).map((x: { title: string; url: string; text: string }) => ({ title: x.title, url: x.url, snippet: String(x.text || '').slice(0, 400) }));
}
