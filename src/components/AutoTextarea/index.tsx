'use client'

import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react'
import './editor.css'

// Render tokens as React text nodes so embedded HTML remains editable source.
function highlight(source: string) {
 const tokens = /(```[\s\S]*?(?:```|(?![\s\S]))|~~~[\s\S]*?(?:~~~|(?![\s\S]))|`[^`\n]+`|<[^>\n]+>|!?\[[^\]\n]*\]\([^\n)]*\)|^#{1,6} .+$|\*\*[^\n]+?\*\*|__[^\n]+?__|\*[^*\n]+\*|_[^_\n]+_|~~[^\n]+?~~|^\s*(?:> |[-+*] |\d+\. ))/gm
 const result = []; let end = 0
 for (const match of source.matchAll(tokens)) {
  const start = match.index!
  result.push(source.slice(end, start))
  const token = match[0]
  const color = /^(`|~{3})/.test(token) ? 'text-emerald-300' : token.startsWith('<') ? 'text-rose-300' : /^!?\[/.test(token) ? 'text-sky-300' : /^#/.test(token) ? 'text-orange-300' : 'text-violet-300'
  result.push(<span key={start} className={color}>{token}</span>)
  end = start + token.length
 }
 result.push(source.slice(end))
 return result
}

export default function AutoTextarea({ markdown = false, className = '', value, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { markdown?: boolean }) {
 const ref = useRef<HTMLTextAreaElement>(null)
 useLayoutEffect(() => {
  const node = ref.current
  if (!node) return
  const resize = () => { node.style.height = 'auto'; node.style.height = `${node.scrollHeight}px` }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(node.parentElement!)
  return () => observer.disconnect()
 }, [value])
 if (!markdown) return <textarea {...props} ref={ref} value={value} className={`auto-textarea ${className}`} />
 return <div className='markdown-editor rounded-lg border border-white/15 focus-within:border-orange-300/70'>
  <pre aria-hidden='true' className='markdown-editor-highlight'>{highlight(String(value ?? ''))}{'\n'}</pre>
  <textarea {...props} ref={ref} value={value} spellCheck={false} className='auto-textarea markdown-editor-input' />
 </div>
}
