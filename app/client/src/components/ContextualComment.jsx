import React, { useEffect, useState } from 'react';
import { Info, MessageSquare, MessageSquarePlus, Quote, Send, X } from 'lucide-react';

/** Clean subtle hover tooltip — keeps screens uncluttered */
export function InfoTip({ text }) {
  if (!text) return null;
  return (
    <span className="relative group inline-flex items-center align-middle ml-1.5">
      <Info className="w-3.5 h-3.5 text-slate-400 hover:text-sky-600 cursor-help transition-colors" />
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 rounded-xl bg-slate-800/95 text-white text-[11.5px] leading-relaxed px-3 py-2 shadow-lg z-50 font-normal text-left">
        {text}
      </span>
    </span>
  );
}

/** Small unobtrusive comment button attachable to key items */
export function CommentPin({ location, moduleId, quote = '', count = 0, onOpenComment }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenComment?.({ location, moduleId, quote });
      }}
      title={`Góp ý tại: ${location}`}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
        count > 0
          ? 'bg-sky-50 text-sky-700 hover:bg-sky-100'
          : 'text-slate-400 hover:text-sky-600 hover:bg-slate-100/80'
      }`}
    >
      {count > 0 ? <MessageSquare className="w-3.5 h-3.5" /> : <MessageSquarePlus className="w-3.5 h-3.5" />}
      {count > 0 && <span>{count}</span>}
    </button>
  );
}

/**
 * Claude/Codex/Antigravity-style Selection & Right-Click Comment Menu.
 * Attach inside the active project workspace container; listens to text selection
 * and right-click (`contextmenu`) anywhere inside `[data-project-workspace="true"]`.
 */
export function SelectionCommentMenu({ activeModuleLabel, activeModuleId, onTriggerComment }) {
  const [menu, setMenu] = useState(null); // { x, y, quote, location }

  useEffect(() => {
    const extractLocationAndQuote = (targetEl, selectedText) => {
      const zoneEl = targetEl?.closest?.('[data-comment-zone]');
      const zoneName = zoneEl?.getAttribute('data-comment-zone');
      const location = zoneName
        ? `${activeModuleLabel} › ${zoneName}`
        : activeModuleLabel || 'Dự án';

      let quote = (selectedText || '').trim().replace(/\s+/g, ' ');
      if (!quote && targetEl) {
        const blockEl = targetEl.closest?.('tr, li, p, h3, h4, [data-comment-zone]');
        const fallback = (blockEl?.innerText || '').trim().replace(/\s+/g, ' ');
        quote = fallback.slice(0, 140);
      } else if (quote.length > 180) {
        quote = quote.slice(0, 177) + '…';
      }
      return { location, quote };
    };

    const handleContextMenu = (e) => {
      const ws = e.target?.closest?.('[data-project-workspace="true"]');
      if (!ws) return;
      // Don't hijack right-click inside inputs/textareas
      if (e.target.closest('input, textarea, select')) return;
      e.preventDefault();
      const sel = window.getSelection()?.toString() || '';
      const { location, quote } = extractLocationAndQuote(e.target, sel);
      const x = Math.min(e.clientX, window.innerWidth - 260);
      const y = Math.min(e.clientY, window.innerHeight - 90);
      setMenu({ x, y, quote, location });
    };

    const handleMouseUp = (e) => {
      // Ignore clicks inside our own floating menu
      if (e.target?.closest?.('[data-selection-comment-menu="true"]')) return;
      const ws = e.target?.closest?.('[data-project-workspace="true"]');
      if (!ws || e.target.closest('input, textarea, select, button')) {
        setMenu(null);
        return;
      }
      const sel = window.getSelection();
      const text = sel?.toString()?.trim() || '';
      if (text.length >= 3 && sel.rangeCount > 0) {
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        const { location, quote } = extractLocationAndQuote(e.target, text);
        const x = Math.max(16, Math.min(rect.left + rect.width / 2 - 90, window.innerWidth - 240));
        const y = Math.max(12, rect.top - 46);
        setMenu({ x, y, quote, location });
      } else {
        setMenu(null);
      }
    };

    const handleDismiss = (e) => {
      if (e.target?.closest?.('[data-selection-comment-menu="true"]')) return;
      setMenu(null);
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousedown', handleDismiss);
    window.addEventListener('scroll', handleDismiss, true);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousedown', handleDismiss);
      window.removeEventListener('scroll', handleDismiss, true);
    };
  }, [activeModuleLabel, activeModuleId]);

  if (!menu) return null;

  return (
    <div
      data-selection-comment-menu="true"
      style={{ top: menu.y, left: menu.x }}
      className="fixed z-[120] rounded-xl bg-white border border-slate-200/80 shadow-lg p-1.5 flex items-center gap-1.5 animate-in fade-in duration-100"
    >
      <button
        type="button"
        onClick={() => {
          const payload = {
            location: menu.location,
            moduleId: activeModuleId,
            quote: menu.quote,
          };
          setMenu(null);
          window.getSelection()?.removeAllRanges?.();
          onTriggerComment?.(payload);
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
      >
        <MessageSquarePlus className="w-3.5 h-3.5" />
        <span>Thêm góp ý cho đoạn này</span>
      </button>
    </div>
  );
}

/** Floating modal to leave a contextual comment tagged with exact location & quoted text */
export function CommentModal({ target, comments = [], currentUser, onClose, onSubmit }) {
  const [text, setText] = useState('');
  const [tag, setTag] = useState('Góp ý');

  if (!target) return null;

  const matching = comments.filter((c) => c.location === target.location);

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSubmit({
      location: target.location,
      moduleId: target.moduleId,
      quote: target.quote || '',
      tag,
      text: text.trim(),
    });
    setText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200/80 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-[#FAFBFD]">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-sky-600">Góp ý theo vị trí</div>
            <div className="text-sm font-semibold text-slate-800 mt-0.5 truncate">{target.location}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {target.quote && (
          <div className="mx-5 mt-4 rounded-xl bg-[#F4F8FC] px-3.5 py-2.5 text-xs text-slate-600 flex items-start gap-2">
            <Quote className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
            <span className="italic line-clamp-3">"{target.quote}"</span>
          </div>
        )}

        <div className="p-5 max-h-56 overflow-y-auto space-y-2.5">
          {matching.length === 0 ? (
            <div className="text-xs text-slate-400 text-center py-4">
              Chưa có góp ý nào tại vị trí này.
            </div>
          ) : (
            matching.map((c, idx) => (
              <div key={c.id || idx} className="rounded-xl bg-[#FAFBFD] border border-slate-100 p-3">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-700">{c.author}</span>
                  <span className="text-slate-400">{c.time}</span>
                </div>
                {c.quote && (
                  <div className="text-[11px] italic text-slate-400 mb-1 line-clamp-1">"{c.quote}"</div>
                )}
                <p className="text-xs text-slate-600 leading-relaxed">{c.text}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-white space-y-2.5">
          <div className="flex items-center gap-2">
            {['Góp ý', 'Quyết định', 'Cần sửa'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTag(t)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                  tag === t
                    ? 'bg-sky-100 text-sky-700'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200/70'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Viết ý kiến với tư cách ${currentUser?.name || 'Bạn'}...`}
              className="flex-1 rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-sky-300 focus:bg-white"
              autoFocus
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Gửi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
