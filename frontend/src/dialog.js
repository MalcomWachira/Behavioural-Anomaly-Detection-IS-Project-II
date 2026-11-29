import { reactive } from 'vue'
// Promise-based replacement for window.prompt / confirm.  const r = await ask({...});  r === null when cancelled.
export const dlg = reactive({ open: false, title: '', message: '', fields: [], confirmText: 'Confirm', danger: false, values: {}, _resolve: null })
export function ask({ title, message = '', fields = [], confirmText = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    Object.assign(dlg, { open: true, title, message, fields, confirmText, danger, _resolve: resolve,
      values: Object.fromEntries(fields.map((f) => [f.key, f.value ?? ''])) })
  })
}
export function close(result) { dlg.open = false; dlg._resolve?.(result); dlg._resolve = null }

export const toast = reactive({ show: false, msg: '' })
let timer
export function notify(msg) { toast.msg = msg; toast.show = true; clearTimeout(timer); timer = setTimeout(() => (toast.show = false), 3000) }
