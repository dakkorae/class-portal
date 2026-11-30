import { useEffect, useState } from 'react';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import { Api } from '../lib/api';
import { errorMessage } from '../lib/cloud';
import { Comment } from '../lib/types';
import { cx, toast } from './kit';

// 공지 댓글 목록 + 쓰기 (교사·학생 같이 씀)
// me: 'teacher' 또는 학생 번호(s3). nameOf: 글쓴이 표시 (학생 화면은 다른 친구를 번호로만)
export function useComments(api: Api, cid: string, tid: string) {
  const [list, setList] = useState<Comment[]>([]);
  useEffect(() => api.watchComments(cid, tid, setList, () => setList([])), [api, cid, tid]);
  return list;
}

export function CommentThread({
  api,
  cid,
  tid,
  me,
  nameOf,
  canWrite,
  canDeleteAll,
  className
}: {
  api: Api;
  cid: string;
  tid: string;
  me: string;
  nameOf: (sid: string) => string;
  canWrite: boolean;
  canDeleteAll?: boolean;
  className?: string;
}) {
  const list = useComments(api, cid, tid);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const shown = open ? list : list.slice(-3);

  const send = async () => {
    const v = text.trim();
    if (!v || busy) return;
    setBusy(true);
    try {
      await api.addComment(cid, tid, me, v);
      setText('');
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (c: Comment) => {
    if (!confirm('이 댓글을 지울까요?')) return;
    await api.deleteComment(cid, tid, c.id).catch((e) => toast(errorMessage(e)));
  };

  if (!canWrite && !list.length) return null;
  return (
    <div className={cx('border-t border-line pt-3', className)}>
      <p className="text-sm font-bold text-ink-2 flex items-center gap-1.5 mb-2">
        <MessageCircle size={16} /> 댓글 {list.length > 0 && <span className="tabular-nums">{list.length}</span>}
        {!canWrite && <span className="text-xs font-semibold text-ink-3">(댓글 닫힘)</span>}
      </p>
      {list.length > 3 && !open && (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-bold text-brand-strong mb-2 cursor-pointer hover:underline">
          지난 댓글 {list.length - 3}개 더 보기
        </button>
      )}
      {shown.length > 0 && (
        <ul className="space-y-1.5 mb-2.5">
          {shown.map((c) => {
            const mine = c.sid === me;
            const teacher = c.sid === 'teacher';
            return (
              <li key={c.id} className={cx('group flex items-start gap-2 rounded-xl px-3 py-2 text-[15px]', teacher ? 'bg-brand-soft' : mine ? 'bg-ok-soft/60' : 'bg-surface-2')}>
                <span className={cx('text-xs font-extrabold shrink-0 mt-0.5 pii', teacher ? 'text-brand-strong' : 'text-ink-2')}>{teacher ? '선생님' : mine && me !== 'teacher' ? '나' : nameOf(c.sid)}</span>
                <span className="flex-1 min-w-0 break-words whitespace-pre-wrap text-ink">{c.text}</span>
                {(mine || canDeleteAll) && (
                  <button type="button" onClick={() => remove(c)} aria-label="댓글 지우기" title="지우기" className="w-7 h-7 -my-1 -mr-1 rounded-lg text-ink-3 hover:text-bad hover:bg-surface flex items-center justify-center shrink-0 cursor-pointer">
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {canWrite && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            placeholder={me === 'teacher' ? '선생님 댓글 쓰기' : '댓글 쓰기 (친구를 배려하는 말로)'}
            aria-label="댓글"
            className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border-2 border-line bg-surface text-[15px] outline-none focus:border-brand"
          />
          <button type="submit" disabled={!text.trim() || busy} aria-label="댓글 올리기" className="h-11 w-11 rounded-xl bg-brand text-on-brand flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40">
            <Send size={17} />
          </button>
        </form>
      )}
    </div>
  );
}
