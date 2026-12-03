const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const Module = require('node:module')
const { JSDOM } = require('jsdom')
const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' })
for (const key of ['window', 'document', 'HTMLElement']) global[key] = dom.window[key]
global.IS_REACT_ACT_ENVIRONMENT = true
const React = require('react')
const { act } = React
const { createRoot } = require('react-dom/client')
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename)
let pathname = '/', mounts = 0, unmounts = 0
function Sidebar() {
 React.useEffect(() => { mounts++; return () => unmounts++ }, [])
 return React.createElement('aside', null, 'Navigation')
}
const originalLoad = Module._load
Module._load = function(name, ...args) {
 if (name === 'next/navigation') return { usePathname: () => pathname }
 if (name === 'next/link') return ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children)
 if (name === '../components/Sidebar') return Sidebar
 if (['../components/Header', '@/components/shared/UserActivity', '@/components/shared/CurrencyIcon'].includes(name)) return () => null
 if (name === '@/components/OceanIntro') return () => React.createElement('div', { 'data-intro': true })
 return originalLoad.call(this, name, ...args)
}
const Layout = require('../src/layouts/Default/index.tsx').default
Module._load = originalLoad

test('home, dashboard and settings navigation preserves sidebar and scroll container', async () => {
 const root = createRoot(document.getElementById('root'))
 const render = async route => { pathname = route; await act(async () => root.render(React.createElement(Layout, null, React.createElement('p', null, route)))) }
 await render('/')
 const sidebar = document.querySelector('aside')
 const scrollContainer = document.querySelector('main').parentElement
 scrollContainer.scrollTop = 120
 for (const route of ['/dashboard', '/settings', '/']) {
  await render(route)
  assert.equal(document.querySelector('aside'), sidebar)
  assert.equal(document.querySelector('main').parentElement, scrollContainer)
  assert.equal(scrollContainer.scrollTop, 120)
  assert.equal(document.querySelector('main p').textContent, route)
 }
 assert.equal(mounts, 1)
 assert.equal(unmounts, 0)
 await act(async () => root.unmount())
})
