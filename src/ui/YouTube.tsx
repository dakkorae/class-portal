import { cx } from './kit';

// 유튜브 주소에서 영상 ID 꺼내기 (watch?v=, youtu.be/, shorts/, embed/, live/ 모두)
export function youtubeId(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v);
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    let id = '';
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
      else {
        const m = u.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/);
        if (m) id = m[2];
      }
    }
    return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// 시작 시각 (t=90, t=1m30s)
function startOf(raw: string) {
  try {
    const t = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw).searchParams.get('t') || '';
    const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    if (!m) return 0;
    return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  } catch {
    return 0;
  }
}

// 영상 넣기 (개인정보 보호 모드 youtube-nocookie)
export function YouTubeEmbed({ url, className }: { url: string; className?: string }) {
  const id = youtubeId(url);
  if (!id) return null;
  const start = startOf(url);
  return (
    <div className={cx('relative w-full aspect-video overflow-hidden rounded-xl bg-black', className)}>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0${start ? `&start=${start}` : ''}`}
        title="유튜브 영상"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="absolute inset-0 w-full h-full border-0"
      />
    </div>
  );
}
