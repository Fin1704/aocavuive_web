const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const Module = require('node:module')
const { JSDOM } = require('jsdom')
const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true })
for (const key of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent']) global[key] = dom.window[key]
global.IS_REACT_ACT_ENVIRONMENT = true
const React = require('react')
const { act } = React
const { createRoot } = require('react-dom/client')
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename)
require.extensions['.ts'] = require.extensions['.tsx']
const { blogDate, relativeBlogDate } = require('../src/utils/blogDate.ts')
const BlogImage = require('../src/components/shared/BlogImage/index.tsx').default
let documents = []
const originalLoad = Module._load
Module._load = function(name, ...args) {
 if (name === 'firebase/firestore') return { collection: () => null, getDocs: async () => ({ docs: documents }) }
 if (name === '@/config/firebase') return { db: {} }
 if (name === '@/components/shared/BlogImage') return BlogImage
 if (name === '@/components/ui/skeleton') return { Skeleton: () => null }
 if (name === '@/constants/style') return { style: {} }
 if (name === 'next/link') return ({ children, href, ...props }) => React.createElement('a', { href, ...props }, children)
 if (name === 'motion/react') return { useReducedMotion: () => false, motion: { div: ({ children, initial, animate, transition, ...props }) => React.createElement('div', props, children) } }
 return originalLoad.call(this, name, ...args)
}
const Banner = require('../src/components/Hero/Banner/index.tsx').default
Module._load = originalLoad

test('blog dates accept legacy milliseconds and Firestore timestamps; invalid data has readable fallback', () => {
 const ms = Date.UTC(2026, 0, 2)
 for (const input of [ms, new Date(ms), new Date(ms).toISOString(), { seconds: ms / 1000 }, { toDate: () => new Date(ms) }]) assert.equal(blogDate(input).getTime(), ms)
 for (const input of [null, undefined, '', 'broken', {}]) { assert.equal(blogDate(input), null); assert.equal(relativeBlogDate(input), 'Chưa có ngày đăng') }
})

test('banner advances after async data arrives, preserves signed image URLs, and falls back on image error', async () => {
 documents = [0, 1].map(i => ({ id: `id-${i}`, data: () => ({ title: `Title ${i}`, slug: `post-${i}`, thumbnailURL: `https://example.com/image${i}?alt=media&token=signed`, description: 'Description' }) }))
 const realInterval = global.setInterval, realClear = global.clearInterval
 let tick
 global.setInterval = callback => { tick = callback; return 123 }
 global.clearInterval = () => { tick = undefined }
 const root = createRoot(document.getElementById('root'))
 try {
  await act(async () => root.render(React.createElement(Banner)))
  assert.equal(document.querySelector('h2').textContent, 'Title 0')
  assert.equal(document.querySelector('img').getAttribute('src'), 'https://example.com/image0?alt=media&token=signed')
  assert.equal(typeof tick, 'function')
  await act(async () => tick())
  assert.equal(document.querySelector('h2').textContent, 'Title 1')
  await act(async () => document.querySelector('img').dispatchEvent(new Event('error')))
  assert.equal(document.querySelector('img').getAttribute('src'), '/ocean-intro/reef-landscape-clear.webp')
  await act(async () => document.querySelector('button').click())
  assert.equal(document.querySelector('h2').textContent, 'Title 0')
 } finally {
  await act(async () => root.unmount())
  global.setInterval = realInterval; global.clearInterval = realClear
 }
})

test('empty banner collection does not crash', async () => {
 documents = []
 const root = createRoot(document.getElementById('root'))
 await act(async () => root.render(React.createElement(Banner)))
 assert.equal(document.querySelector('section'), null)
 await act(async () => root.unmount())
})
