import { useEffect, useState } from 'react';
import { Check, Heart, MessageCircle, Pencil, Send, Trash2, UserX, X } from 'lucide-react';
import { Api } from '../lib/api';
import { errorMessage } from '../lib/cloud';
import { Comment } from '../lib/types';
import { cx, toast } from './kit';

// 공지 댓글 목록 + 쓰기·고치기·좋아요 (교사·학생 같이 씀)
// me: 'teacher' 또는 학생 번호(s3). nameOf: 글쓴이 표시
export function useComments(api: Api, cid: string, tid: string) {
  const [list, setList] = useState<Comment[]>([]);
  useEffect(() => api.watchComments(cid, tid, setList, () => setList([])), [api, cid, tid]);
  return list;
}

const numOf = (sid: string) => sid.slice(1) + '번';
// 학생 화면에서의 글쓴이: 쓸 때 저장한 이름 (예전 댓글은 번호만)
export const studentNameOf = (c: Comment) => (c.name ? `${numOf(c.sid)} ${c.name}` : numOf(c.sid));

export function CommentThread({
  api,
  cid,
  tid,
  me,
  myName = '',
  nameOf,
  canWrite,
  canDeleteAll,
  roster,
  className
}: {
  api: Api;
  cid: string;
  tid: string;
  me: string;
  myName?: string;
  nameOf: (c: Comment) => string;
  canWrite: boolean;
  canDeleteAll?: boolean;
  roster?: { sid: string; number: number; name: string }[]; // 교사 화면: 댓글 안 쓴 학생 찾기용
  className?: string;
}) {
  const list = useComments(api, cid, tid);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [showMissing, setShowMissing] = useState(false);
  const shown = open ? list : list.slice(-3);
  const fail = (e: unknown) => toast(errorMessage(e));

  const send = async () => {
    const v = text.trim();
    if (!v || busy) return;
    setBusy(true);
    try {
      await api.addComment(cid, tid, me, v, me === 'teacher' ? '' : myName);
      setText('');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  const saveEdit = async (c: Comment) => {
    const v = editText.trim();
    if (!v) return;
    if (v !== c.text) await api.editComment(cid, tid, c.id, v).catch(fail);
    setEditing(null);
  };
  const remove = async (c: Comment) => {
    if (!confirm('이 댓글을 지울까요?')) return;
    await api.deleteComment(cid, tid, c.id).catch(fail);
  };
  const like = (c: Comment) => api.likeComment(cid, tid, c.id, me, !c.likes.includes(me)).catch(fail);

  const wrote = new Set(list.map((c) => c.sid));
  const missing = roster ? roster.filter((s) => !wrote.has(s.sid)).sort((a, b) => a.number - b.number) : [];

  if (!canWrite && !list.length && !roster) return null;
  return (
    <div className={cx('border-t border-line pt-3', className)}>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <p className="text-sm font-bold text-ink-2 flex items-center gap-1.5">
          <MessageCircle size={16} /> 댓글 {list.length > 0 && <span className="tabular-nums">{list.length}</span>}
          {!canWrite && <span className="text-xs font-semibold text-ink-3">(댓글 닫힘)</span>}
        </p>
        {roster && roster.length > 0 && (
          <button
            type="button"
            onClick={() => setShowMissing((v) => !v)}
            aria-expanded={showMissing}
            className={cx('ml-auto h-8 px-3 rounded-full border text-xs font-bold flex items-center gap-1 cursor-pointer transition', showMissing ? 'bg-brand-soft border-brand text-brand-strong' : 'border-line-strong text-ink-2 hover:border-brand')}
          >
            <UserX size={14} /> 댓글 안 쓴 학생 {missing.length}명
          </button>
        )}
      </div>
      {showMissing && roster && (
        <div className="mb-2.5 rounded-xl border border-dashed border-line-strong p-2.5">
          {missing.length ? (
            <div className="flex flex-wrap gap-1.5">
              {missing.map((s) => (
                <span key={s.sid} className="pii text-xs font-semibold rounded-full bg-surface-2 px-2.5 py-1">
                  {s.number}번 {s.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm font-semibold text-ok">모든 학생이 댓글을 썼어요! 🎉</p>
          )}
        </div>
      )}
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
            const liked = c.likes.includes(me);
            return (
              <li key={c.id} className={cx('flex items-start gap-2 rounded-xl px-3 py-2 text-[15px]', teacher ? 'bg-brand-soft' : mine ? 'bg-ok-soft/60' : 'bg-surface-2')}>
                <span className={cx('text-xs font-extrabold shrink-0 mt-0.5 pii', teacher ? 'text-brand-strong' : 'text-ink-2')}>{teacher ? '선생님' : mine && me !== 'teacher' ? '나' : nameOf(c)}</span>
                {editing === c.id ? (
                  <form
                    className="flex-1 min-w-0 flex gap-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveEdit(c);
                    }}
                  >
                    <input value={editText} onChange={(e) => setEditText(e.target.value)} maxLength={300} autoFocus aria-label="댓글 고치기" className="flex-1 min-w-0 h-8 px-2 rounded-lg border-2 border-brand bg-surface text-[15px] outline-none" />
                    <button type="submit" disabled={!editText.trim()} aria-label="고친 댓글 저장" title="저장" className="w-8 h-8 rounded-lg bg-brand text-on-brand flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40">
                      <Check size={15} />
                    </button>
                    <button type="button" onClick={() => setEditing(null)} aria-label="고치기 취소" title="취소" className="w-8 h-8 rounded-lg text-ink-3 hover:bg-surface flex items-center justify-center shrink-0 cursor-pointer">
                      <X size={15} />
                    </button>
                  </form>
                ) : (
                  <span className="flex-1 min-w-0 break-words whitespace-pre-wrap text-ink">
                    {c.text}
                    {c.editedAt > 0 && <span className="ml-1 text-[11px] text-ink-3">(고침)</span>}
                  </span>
                )}
                {editing !== c.id && (
                  <div className="flex items-center gap-0.5 shrink-0 -my-1 -mr-1">
                    <button
                      type="button"
                      onClick={() => like(c)}
                      aria-pressed={liked}
                      aria-label={liked ? '좋아요 취소' : '좋아요'}
                      title={liked ? '좋아요 취소' : '좋아요'}
                      className={cx('h-7 min-w-7 px-1.5 rounded-lg flex items-center justify-center gap-0.5 text-xs font-bold tabular-nums cursor-pointer hover:bg-surface transition', liked ? 'text-[#e5484d]' : 'text-ink-3')}
                    >
                      <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
                      {c.likes.length > 0 && c.likes.length}
                    </button>
                    {mine && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(c.id);
                          setEditText(c.text);
                        }}
                        aria-label="댓글 고치기"
                        title="고치기"
                        className="w-7 h-7 rounded-lg text-ink-3 hover:text-brand-strong hover:bg-surface flex items-center justify-center cursor-pointer"
                      >
                        <Pencil size={13} />
                      </button>
                    )}
                    {(mine || canDeleteAll) && (
                      <button type="button" onClick={() => remove(c)} aria-label="댓글 지우기" title="지우기" className="w-7 h-7 rounded-lg text-ink-3 hover:text-bad hover:bg-surface flex items-center justify-center cursor-pointer">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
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
