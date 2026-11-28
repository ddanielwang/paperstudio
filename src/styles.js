export const CSS = `
.pst-root, .pst-root * { box-sizing: border-box; }
.pst-root { font: inherit; color: var(--dsw-alias-label-primary); }
.pst-backdrop {
  position: fixed; inset: 0; z-index: 1200; display: flex; align-items: center; justify-content: center;
  padding: 20px; pointer-events: auto;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 64%, transparent);
  backdrop-filter: blur(10px) saturate(1.05);
  animation: pst-fade .16s ease-out;
}
.pst-shell {
  width: min(1400px, 97vw); height: min(920px, calc(100vh - 40px)); max-height: calc(100vh - 40px);
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 18px;
  box-shadow: 0 30px 96px color-mix(in srgb, var(--dsw-alias-label-primary) 18%, var(--dsw-alias-bg-base) 82%);
  animation: pst-rise .2s cubic-bezier(.2,.8,.2,1);
}
.pst-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 18px;
  padding: 16px 20px 14px; border-bottom: 1px solid var(--dsw-alias-border-l1);
  background:
    radial-gradient(120% 190% at 0% 0%, color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent), transparent 58%),
    var(--dsw-alias-bg-layer-1);
}
.pst-brand { display: flex; gap: 12px; align-items: flex-start; min-width: 0; }
.pst-mark {
  width: 40px; height: 40px; flex: none; border-radius: 12px; display: grid; place-items: center;
  color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-2));
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, var(--dsw-alias-border-l1));
}
.pst-mark svg { width: 22px; height: 22px; }
.pst-title { margin: 0; font-size: 16px; font-weight: 660; line-height: 1.3; letter-spacing: .01em; }
.pst-title small { margin-left: 8px; font-size: 11.5px; font-weight: 500; color: var(--dsw-alias-label-secondary); letter-spacing: .02em; }
.pst-sub { margin: 4px 0 0; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.pst-head-right { display: flex; align-items: center; gap: 8px; flex: none; padding-top: 3px; }
.pst-chip {
  display: inline-flex; align-items: center; gap: 5px; max-width: 260px;
  padding: 4px 9px; border-radius: 999px; font-size: 11px; line-height: 1.35;
  color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.pst-chip strong { color: var(--dsw-alias-label-primary); font-weight: 620; }
.pst-close {
  width: 32px; height: 32px; flex: none; display: grid; place-items: center; cursor: pointer;
  color: var(--dsw-alias-label-secondary); background: transparent;
  border: 1px solid transparent; border-radius: 9px;
}
.pst-close:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); }

.pst-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(340px, 43%) minmax(0, 57%); }
.pst-left {
  min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 12px; padding: 14px;
  border-right: 1px solid var(--dsw-alias-border-l1);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 34%, var(--dsw-alias-bg-layer-1));
  overscroll-behavior: contain;
}
.pst-right { min-height: 0; display: flex; flex-direction: column; }

.pst-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 13px; }
.pst-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; }
.pst-card.is-open > .pst-card-head { border-bottom: 1px solid var(--dsw-alias-border-l1); }
.pst-card-label { display: flex; align-items: baseline; gap: 7px; min-width: 0; font-size: 12px; font-weight: 640; }
.pst-card-label small { font-size: 10.5px; font-weight: 500; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pst-card-body { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.pst-card-foot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.pst-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 30px; padding: 0 11px; border-radius: 8px; cursor: pointer;
  font: inherit; font-size: 11.5px; font-weight: 560; letter-spacing: .01em; white-space: nowrap;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l2);
  transition: background .14s ease, border-color .14s ease, transform .12s ease, opacity .14s ease;
}
.pst-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.pst-btn:active:not(:disabled) { transform: translateY(1px); }
.pst-btn:disabled { opacity: .45; cursor: not-allowed; }
.pst-btn-primary {
  color: var(--dsw-alias-bg-layer-1); background: var(--dsw-alias-brand-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 76%, var(--dsw-alias-border-l2));
}
.pst-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-label-primary)); }
.pst-btn-ghost { background: transparent; border-color: transparent; color: var(--dsw-alias-label-secondary); }
.pst-btn-ghost:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); }
.pst-btn-sm { min-height: 25px; padding: 0 8px; font-size: 10.5px; border-radius: 7px; }
.pst-btn-icon { min-height: 27px; width: 27px; padding: 0; border-radius: 7px; }
.pst-btn-danger:hover:not(:disabled) { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); }
.pst-btn svg { flex: none; }
.pst-spacer { flex: 1; }
.pst-hint { font-size: 10.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.pst-count { font-size: 10.5px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }

.pst-textarea, .pst-input, .pst-select {
  width: 100%; border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; outline: 0;
  padding: 9px 10px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2);
  font: inherit; font-size: 12px; line-height: 1.6;
}
.pst-textarea { resize: vertical; min-height: 64px; }
.pst-textarea.is-code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.65; }
.pst-textarea:focus, .pst-input:focus, .pst-select:focus {
  border-color: var(--dsw-alias-brand-primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 20%, transparent);
}
.pst-textarea::placeholder, .pst-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .82; }
.pst-input { min-height: 32px; }
.pst-select { min-height: 32px; appearance: auto; }

.pst-stat-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pst-stat {
  display: inline-flex; align-items: center; gap: 4px; padding: 2.5px 7px; border-radius: 6px;
  font-size: 10.5px; color: var(--dsw-alias-label-secondary);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 62%, transparent);
  border: 1px solid var(--dsw-alias-border-l1); white-space: nowrap;
}
.pst-stat b { color: var(--dsw-alias-label-primary); font-weight: 620; }
.pst-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); flex: none; }
.pst-dot.ok { background: var(--dsw-alias-state-success-primary); }
.pst-dot.warn { background: var(--dsw-alias-state-warn-primary); }
.pst-dot.busy { background: var(--dsw-alias-brand-primary); animation: pst-pulse 1.1s ease-in-out infinite; }

.pst-paper-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.pst-anchor { display: flex; flex-direction: column; gap: 9px; padding: 10px; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-2)); border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, var(--dsw-alias-border-l1)); }
.pst-anchor-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pst-anchor-title { display: flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 650; }
.pst-anchor-title svg { color: var(--dsw-alias-brand-primary); }
.pst-lock { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; color: var(--dsw-alias-label-secondary); padding: 2px 6px; border-radius: 5px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); }
.pst-anchor-section { display: grid; gap: 3px; }
.pst-anchor-label { font-size: 10px; font-weight: 650; letter-spacing: .04em; color: var(--dsw-alias-label-secondary); text-transform: uppercase; }
.pst-anchor p { margin: 0; font-size: 11.5px; line-height: 1.62; }
.pst-anchor ol, .pst-anchor ul { margin: 0; padding-left: 18px; font-size: 11.5px; line-height: 1.62; }
.pst-anchor li { margin: 1px 0; }
.pst-term-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.pst-term-chip { font-size: 10.5px; padding: 2px 7px; border-radius: 999px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); }
.pst-anchor-empty { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 10px; border: 1px dashed var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 40%, transparent); }
.pst-anchor-empty strong { font-size: 11.5px; }
.pst-anchor-empty p { margin: 0; font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }

.pst-actions-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.pst-action {
  display: flex; align-items: flex-start; gap: 8px; padding: 8px 9px; cursor: pointer; text-align: left;
  font: inherit; border-radius: 9px; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1);
  transition: border-color .14s ease, background .14s ease, transform .12s ease;
}
.pst-action:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.pst-action:active:not(:disabled) { transform: translateY(1px); }
.pst-action:disabled { opacity: .45; cursor: not-allowed; }
.pst-action.is-wide { grid-column: 1 / -1; }
.pst-action-icon {
  width: 22px; height: 22px; flex: none; display: grid; place-items: center; border-radius: 6px;
  color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent);
}
.pst-action-body { min-width: 0; display: grid; gap: 1px; }
.pst-action strong { font-size: 11.5px; font-weight: 620; }
.pst-action span { font-size: 10px; line-height: 1.4; color: var(--dsw-alias-label-secondary); }

.pst-ask { display: flex; flex-direction: column; gap: 8px; }
.pst-ask-row { display: flex; align-items: flex-end; gap: 7px; }
.pst-ask-row .pst-textarea { flex: 1; min-height: 56px; }
.pst-seg { display: inline-flex; padding: 2px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); }
.pst-seg button {
  border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 10.5px;
  padding: 4px 8px; border-radius: 6px; cursor: pointer;
}
.pst-seg button.is-active { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); }

.pst-preview { border-top: 1px dashed var(--dsw-alias-border-l1); padding-top: 9px; display: grid; gap: 5px; }
.pst-preview-label { display: flex; align-items: center; justify-content: space-between; font-size: 10px; font-weight: 650; letter-spacing: .04em; color: var(--dsw-alias-label-secondary); text-transform: uppercase; }
.pst-preview-body { max-height: 190px; overflow: auto; font-size: 11.8px; line-height: 1.68; padding: 8px 9px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 55%, transparent); border: 1px solid var(--dsw-alias-border-l1); }

.pst-tabs { display: flex; align-items: center; gap: 4px; padding: 9px 14px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; }
.pst-tab {
  display: inline-flex; align-items: center; gap: 6px; padding: 7px 10px 8px; cursor: pointer;
  font: inherit; font-size: 11.5px; font-weight: 580; color: var(--dsw-alias-label-secondary);
  background: transparent; border: 0; border-bottom: 2px solid transparent; border-radius: 7px 7px 0 0;
}
.pst-tab:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 60%, transparent); }
.pst-tab.is-active { color: var(--dsw-alias-label-primary); border-bottom-color: var(--dsw-alias-brand-primary); }
.pst-tab small { font-size: 10px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.pst-tab-badge { min-width: 17px; height: 16px; padding: 0 5px; display: inline-grid; place-items: center; font-size: 9.5px; font-weight: 650; border-radius: 999px; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.pst-tab-spacer { flex: 1; }

.pst-tabpanel { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.pst-scroll { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; scrollbar-gutter: stable; padding: 13px 14px 22px; display: flex; flex-direction: column; gap: 11px; }

.pst-notice { display: flex; gap: 8px; align-items: flex-start; padding: 8px 10px; border-radius: 9px; font-size: 11.2px; line-height: 1.55; }
.pst-notice-error { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 26%, transparent); }
.pst-notice-info { color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 20%, transparent); }
.pst-notice-success { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 24%, transparent); }
.pst-notice strong { font-weight: 650; }
.pst-notice-body { flex: 1; min-width: 0; }

.pst-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9px; padding: 36px 24px; text-align: center; color: var(--dsw-alias-label-secondary); min-height: 210px; }
.pst-empty-mark { width: 52px; height: 52px; border-radius: 15px; display: grid; place-items: center; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent); }
.pst-empty strong { color: var(--dsw-alias-label-primary); font-size: 12.5px; }
.pst-empty p { margin: 0; max-width: 400px; font-size: 11.2px; line-height: 1.6; }
.pst-empty-steps { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; }
.pst-step-chip { font-size: 10px; padding: 3px 8px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }

.pst-skeleton { display: grid; gap: 8px; padding: 13px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.pst-skeleton-line { height: 10px; border-radius: 5px; background: linear-gradient(90deg, var(--dsw-alias-bg-layer-2), color-mix(in srgb, var(--dsw-alias-bg-layer-2) 45%, transparent), var(--dsw-alias-bg-layer-2)); background-size: 220% 100%; animation: pst-shimmer 1.25s ease-in-out infinite; }

.pst-evidence { border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-1)), var(--dsw-alias-bg-layer-1)); overflow: hidden; }
.pst-evidence-head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.pst-evidence-head strong { font-size: 11.8px; font-weight: 650; }
.pst-evidence-head small { font-size: 10.5px; color: var(--dsw-alias-label-secondary); }
.pst-evidence-body { padding: 11px 12px; display: flex; flex-direction: column; gap: 9px; }
.pst-evidence-example { align-self: flex-start; }

.pst-card-list { display: flex; flex-direction: column; gap: 11px; }
.pst-result { border: 1px solid var(--dsw-alias-border-l1); border-radius: 13px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.pst-result-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 34%, transparent); }
.pst-result-title { display: flex; align-items: baseline; gap: 7px; flex-wrap: wrap; min-width: 0; }
.pst-result-title strong { font-size: 12.5px; font-weight: 650; }
.pst-result-sub { font-size: 10.5px; color: var(--dsw-alias-label-secondary); }
.pst-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 999px; font-size: 9.8px; font-weight: 620; letter-spacing: .02em; white-space: nowrap; }
.pst-badge-brand { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); }
.pst-badge-neutral { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); }
.pst-badge-success { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 26%, transparent); }
.pst-badge-warn { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 26%, transparent); }
.pst-badge-error { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 24%, transparent); }
.pst-result-actions { display: flex; align-items: center; gap: 4px; flex: none; }
.pst-result-body { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.pst-result-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border-top: 1px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 30%, transparent); }

.pst-md { font-size: 12px; line-height: 1.72; overflow-wrap: anywhere; }
.pst-md h1, .pst-md h2, .pst-md h3, .pst-md h4 { margin: 9px 0 4px; font-weight: 660; line-height: 1.4; }
.pst-md h1 { font-size: 14px; }
.pst-md h2 { font-size: 13px; }
.pst-md h3 { font-size: 12.5px; }
.pst-md h4 { font-size: 11.8px; }
.pst-md p { margin: 0 0 6px; }
.pst-md p:last-child { margin-bottom: 0; }
.pst-md ul, .pst-md ol { margin: 2px 0 7px; padding-left: 19px; }
.pst-md li { margin: 1.5px 0; }
.pst-md strong { font-weight: 680; }
.pst-md em { font-style: italic; }
.pst-md blockquote { margin: 6px 0; padding: 6px 10px; border-left: 3px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, transparent); border-radius: 0 7px 7px 0; font-size: 11.5px; }
.pst-md code, .pst-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .9em;
  padding: 1px 4px; border-radius: 4px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1);
}
.pst-md pre { margin: 6px 0; padding: 9px 10px; border-radius: 8px; overflow: auto; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); }
.pst-md pre code { padding: 0; border: 0; background: transparent; }
.pst-md table { width: 100%; border-collapse: collapse; margin: 6px 0; font-size: 11.2px; }
.pst-md th, .pst-md td { text-align: left; padding: 5px 7px; border-bottom: 1px solid var(--dsw-alias-border-l1); vertical-align: top; }
.pst-md th { font-weight: 650; color: var(--dsw-alias-label-secondary); border-bottom-color: var(--dsw-alias-border-l2); }

.pst-math { display: inline-flex; align-items: baseline; vertical-align: baseline; max-width: 100%; overflow-x: auto; overflow-y: hidden; }
.pst-math .katex { font-size: 1.05em; }
.pst-display { display: block; width: 100%; margin: 7px 0; padding: 8px 10px; border-radius: 8px; overflow-x: auto; text-align: center; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 58%, transparent); border: 1px solid var(--dsw-alias-border-l1); }
.pst-display .katex { font-size: 1.07em; }
.pst-math-error { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .9em; color: var(--dsw-alias-state-warn-primary); }
.pst-quote-en {
  margin: 0; padding: 8px 10px 8px 12px; border-left: 3px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, var(--dsw-alias-border-l1));
  border-radius: 0 7px 7px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 11.8px; line-height: 1.68;
  color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-layer-2));
}
.pst-quote-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 5px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.pst-bilingual { display: grid; gap: 8px; }
.pst-lang { display: grid; gap: 3px; padding: 8px 10px; border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 46%, transparent); border: 1px solid var(--dsw-alias-border-l1); }
.pst-lang-tag { font-size: 9.5px; font-weight: 680; letter-spacing: .07em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
.pst-lang-zh { border-left: 3px solid var(--dsw-alias-brand-primary); }
.pst-lang-en { border-left: 3px solid var(--dsw-alias-state-idle-primary); }
.pst-lang-zh .pst-lang-tag { color: var(--dsw-alias-brand-primary); }
.pst-kv { display: grid; gap: 2px; }
.pst-kv-label { font-size: 9.8px; font-weight: 660; letter-spacing: .05em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
.pst-term-table { width: 100%; border-collapse: collapse; font-size: 11.4px; }
.pst-term-table th { text-align: left; padding: 6px 8px; font-size: 9.8px; font-weight: 660; letter-spacing: .03em; color: var(--dsw-alias-label-secondary); border-bottom: 1px solid var(--dsw-alias-border-l2); white-space: nowrap; }
.pst-term-table td { padding: 7px 8px; vertical-align: top; border-bottom: 1px solid var(--dsw-alias-border-l1); line-height: 1.55; }
.pst-term-table tr:last-child td { border-bottom: 0; }
.pst-term-en { font-weight: 620; overflow-wrap: anywhere; }
.pst-term-note { margin-top: 2px; font-size: 10px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }

.pst-quiz { display: flex; flex-direction: column; gap: 10px; }
.pst-question { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 10px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 34%, transparent); }
.pst-question-head { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.pst-question-num { width: 19px; height: 19px; flex: none; display: grid; place-items: center; border-radius: 6px; font-size: 10px; font-weight: 700; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.pst-question-kind { font-size: 9.8px; font-weight: 620; color: var(--dsw-alias-label-secondary); padding: 1.5px 6px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
.pst-question-text { font-size: 11.8px; line-height: 1.65; margin-bottom: 7px; }
.pst-options { display: flex; flex-direction: column; gap: 5px; }
.pst-option {
  display: flex; gap: 7px; align-items: flex-start; text-align: left; cursor: pointer;
  padding: 6px 8px; border-radius: 8px; font: inherit; font-size: 11.4px; line-height: 1.55;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1);
}
.pst-option:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); }
.pst-option:disabled { cursor: default; }
.pst-option.is-picked { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.pst-option.is-correct { border-color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 9%, var(--dsw-alias-bg-layer-1)); }
.pst-option.is-wrong { border-color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.pst-option-key { width: 17px; height: 17px; flex: none; display: grid; place-items: center; border-radius: 5px; font-size: 9.5px; font-weight: 700; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); }
.pst-option.is-picked .pst-option-key, .pst-option.is-correct .pst-option-key { color: var(--dsw-alias-label-primary); }
.pst-explanation { margin-top: 7px; padding: 8px 9px; border-radius: 8px; font-size: 11.3px; line-height: 1.66; background: var(--dsw-alias-bg-layer-1); border: 1px dashed var(--dsw-alias-border-l2); }
.pst-explanation strong { font-weight: 650; }
.pst-reveal-row { display: flex; align-items: center; gap: 6px; margin-top: 7px; flex-wrap: wrap; }

.pst-toolbar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pst-toolbar .pst-input { flex: 1 1 140px; min-width: 110px; }
.pst-table-wrap { overflow: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: var(--dsw-alias-bg-layer-1); }
.pst-glossary { width: 100%; border-collapse: collapse; font-size: 11.4px; min-width: 640px; }
.pst-glossary th { position: sticky; top: 0; z-index: 1; text-align: left; padding: 8px 9px; font-size: 9.8px; font-weight: 660; letter-spacing: .03em; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); border-bottom: 1px solid var(--dsw-alias-border-l2); white-space: nowrap; }
.pst-glossary td { padding: 8px 9px; vertical-align: top; border-bottom: 1px solid var(--dsw-alias-border-l1); line-height: 1.55; }
.pst-glossary tr:last-child td { border-bottom: 0; }
.pst-glossary tbody tr:hover { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 34%, transparent); }
.pst-glossary .pst-col-term { min-width: 150px; }
.pst-glossary .pst-col-actions { width: 62px; text-align: right; white-space: nowrap; }
.pst-symbol-cell { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.pst-source-tag { font-size: 8.8px; font-weight: 650; letter-spacing: .03em; padding: 1px 5px; border-radius: 999px; color: var(--dsw-alias-label-secondary); border: 1px solid var(--dsw-alias-border-l1); }
.pst-source-tag.manual { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, transparent); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); }
.pst-form-panel { border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, var(--dsw-alias-border-l1)); border-radius: 11px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-layer-1)); padding: 11px; display: flex; flex-direction: column; gap: 8px; }
.pst-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.pst-field { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.pst-field > span { font-size: 10px; font-weight: 620; color: var(--dsw-alias-label-secondary); }
.pst-field.is-wide { grid-column: 1 / -1; }

.pst-notes { display: flex; flex-direction: column; gap: 10px; }
.pst-note { border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.pst-note-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 9px; padding: 10px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 30%, transparent); }
.pst-note-title { font-size: 12.2px; font-weight: 650; line-height: 1.45; overflow-wrap: anywhere; }
.pst-note-meta { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-top: 3px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.pst-note-body { padding: 11px 12px; }
.pst-note-actions { display: flex; align-items: center; gap: 3px; flex: none; }
.pst-tag { display: inline-flex; align-items: center; gap: 3px; font-size: 9.8px; padding: 1px 6px; border-radius: 999px; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent); }
.pst-tag-filter { display: flex; flex-wrap: wrap; gap: 5px; }
.pst-tag-filter button { font: inherit; font-size: 10px; padding: 3px 8px; border-radius: 999px; cursor: pointer; color: var(--dsw-alias-label-secondary); background: transparent; border: 1px solid var(--dsw-alias-border-l1); }
.pst-tag-filter button.is-active { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }

.pst-overlay {
  position: fixed; inset: 0; z-index: 1300; display: flex; align-items: center; justify-content: center; padding: 22px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent); backdrop-filter: blur(6px);
  animation: pst-fade .14s ease-out;
}
.pst-dialog { width: min(760px, 96vw); max-height: calc(100vh - 60px); display: flex; flex-direction: column; overflow: hidden; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 15px; box-shadow: 0 24px 70px color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent); }
.pst-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 14px 16px 11px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.pst-dialog-head h3 { margin: 0; font-size: 13.5px; font-weight: 650; }
.pst-dialog-head p { margin: 3px 0 0; font-size: 10.8px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.pst-dialog-body { overflow: auto; padding: 13px 16px; display: flex; flex-direction: column; gap: 9px; }
.pst-dialog-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px 16px; border-top: 1px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 34%, transparent); }
.pst-dialog-foot .pst-right-actions { display: flex; align-items: center; gap: 6px; }

.pst-dock { display: flex; justify-content: flex-end; padding: 2px 2px 0; }
.pst-launch {
  display: inline-flex; align-items: center; gap: 7px; max-width: 100%; cursor: pointer; font: inherit; font-size: 11px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: var(--dsw-alias-label-secondary); background: transparent; border: 1px solid transparent; border-radius: 8px; padding: 3px 7px;
}
.pst-launch:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); }
.pst-launch-mark { width: 17px; height: 17px; flex: none; display: grid; place-items: center; border-radius: 5px; font-size: 9px; font-weight: 750; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.pst-command-row { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 10px; margin: 2px 0; border-radius: 9px; font: inherit; text-align: left; cursor: pointer; font-size: 12px; color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent); border: 1px solid var(--dsw-alias-border-l1); }
.pst-command-row:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.pst-command-row strong { color: var(--dsw-alias-label-primary); font-weight: 600; }
.pst-command-mark { width: 18px; height: 18px; border-radius: 5px; display: grid; place-items: center; font-size: 9px; font-weight: 750; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.pst-command-ok { color: var(--dsw-alias-state-success-primary); }
.pst-command-err { color: var(--dsw-alias-state-error-primary); }
.pst-command-error { min-width: 0; max-width: 42%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.pst-spin { width: 13px; height: 13px; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; animation: pst-spin .7s linear infinite; flex: none; }
.pst-kbd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.pst-focusable:focus-visible, .pst-btn:focus-visible, .pst-action:focus-visible, .pst-option:focus-visible, .pst-tab:focus-visible, .pst-close:focus-visible, .pst-launch:focus-visible, .pst-input:focus-visible, .pst-textarea:focus-visible, .pst-select:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }

@keyframes pst-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes pst-rise { from { opacity: 0; transform: translateY(8px) scale(.996) } to { opacity: 1; transform: none } }
@keyframes pst-spin { to { transform: rotate(360deg) } }
@keyframes pst-shimmer { 0% { background-position: 120% 0 } 100% { background-position: -120% 0 } }
@keyframes pst-pulse { 0%, 100% { opacity: 1 } 50% { opacity: .35 } }

@media (max-width: 1000px) {
  .pst-backdrop { padding: 0; }
  .pst-shell { width: 100vw; height: 100dvh; max-height: none; border-radius: 0; border: 0; }
  .pst-body { grid-template-columns: 1fr; grid-template-rows: minmax(0, 44dvh) minmax(0, 1fr); }
  .pst-left { border-right: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
  .pst-sub { display: none; }
  .pst-head { padding: 11px 13px 10px; }
  .pst-head-right .pst-chip { display: none; }
  .pst-form-grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .pst-actions-grid { grid-template-columns: 1fr; }
  .pst-tabs { padding: 7px 9px 0; overflow-x: auto; }
  .pst-tab { white-space: nowrap; }
}
`
