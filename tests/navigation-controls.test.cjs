const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const Module = require('node:module')
const { JSDOM } = require('jsdom')
const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true })
for (const key of ['window', 'document', 'HTMLElement', 'Element', 'Node', 'NodeFilter', 'Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'MutationObserver', 'HTMLInputElement']) global[key] = dom.window[key]
global.getComputedStyle = dom.window.getComputedStyle
global.requestAnimationFrame = callback => setTimeout(callback, 0)
global.cancelAnimationFrame = clearTimeout
global.IS_REACT_ACT_ENVIRONMENT = true
const React = require('react')
const { act } = React
const { createRoot } = require('react-dom/client')
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename)
require.extensions['.ts'] = require.extensions['.tsx']
let pathname = '/admin/blogs/example', logouts = 0
const originalLoad = Module._load
Module._load = function(name, ...args) {
 if (name === 'next/navigation') return { usePathname: () => pathname }
 if (name === 'next/link') return React.forwardRef(({ href, children, ...props }, ref) => React.createElement('a', { href, ref, ...props }, children))
 if (name === 'next/image') return props => React.createElement('img', props)
 if (name === '@/hooks/useAuth') return { useAuth: () => ({ mounted: true, isLoggedIn: true, user: { username: 'Tester', account: null }, logout: () => logouts++ }) }
 if (name === '@/components/shared/UserAvatar') return () => React.createElement('span', null, 'T')
 if (name === '@/components/shared/CurrencyBalances') return () => null
 if (name === '@/components/ui/button') return { Button: props => React.createElement('button', props) }
 if (name === '@/constants/style') return { style: {} }
 if (name === '@/components/ui/dropdown-menu') return originalLoad.call(this, require('node:path').resolve(__dirname, '../src/components/ui/dropdown-menu.tsx'), ...args)
 if (name === '@/lib/utils') return originalLoad.call(this, require('node:path').resolve(__dirname, '../src/lib/utils.ts'), ...args)
 return originalLoad.call(this, name, ...args)
}
const Header = require('../src/layouts/components/Header/index.tsx').default
const ActiveLink = require('../src/layouts/components/Sidebar/ActiveLink/index.tsx').default
Module._load = originalLoad

test('sidebar uses filled icon and primary only for the active route, including nested pages', async () => {
 const root = createRoot(document.getElementById('root'))
 const render = () => root.render(React.createElement(ActiveLink, { href: '/admin/blogs', label: 'Blogs', icon: React.createElement('span', null, 'outline'), activeIcon: React.createElement('span', null, 'filled') }))
 await act(async () => render())
 let link = document.querySelector('a')
 assert.equal(link.getAttribute('aria-current'), 'page')
 assert.ok(link.classList.contains('text-primary'))
 assert.ok(link.textContent.includes('filled'))
 pathname = '/settings'
 await act(async () => render())
 link = document.querySelector('a')
 assert.equal(link.getAttribute('aria-current'), null)
 assert.ok(link.textContent.includes('outline'))
 await act(async () => root.unmount())
})

test('account dropdown opens with keyboard, supports settings/logout, and restores focus on Escape', async () => {
 const root = createRoot(document.getElementById('root'))
 await act(async () => root.render(React.createElement(Header)))
 const trigger = document.querySelector('[aria-label="Menu tài khoản"]')
 assert.equal(trigger.tagName, 'BUTTON')
 trigger.focus()
 const key = value => new KeyboardEvent('keydown', { key: value, bubbles: true })
 await act(async () => { trigger.dispatchEvent(key('ArrowDown')); await new Promise(resolve => setTimeout(resolve, 10)) })
 assert.equal(trigger.getAttribute('aria-expanded'), 'true')
 const menu = document.querySelector('[role="menu"]')
 assert.ok(menu)
 assert.equal(menu.querySelector('a').getAttribute('href'), '/settings')
 assert.equal(menu.dataset.state, 'open')
 assert.ok(menu.className.includes('animate-in'))
 await act(async () => { menu.dispatchEvent(key('Escape')); await new Promise(resolve => setTimeout(resolve, 10)) })
 assert.equal(trigger.getAttribute('aria-expanded'), 'false')
 assert.equal(document.activeElement, trigger)
 await act(async () => { trigger.dispatchEvent(key('ArrowDown')); await new Promise(resolve => setTimeout(resolve, 10)) })
 const logout = [...document.querySelectorAll('[role="menuitem"]')].find(item => item.textContent.includes('Đăng xuất'))
 await act(async () => logout.click())
 assert.equal(logouts, 1)
 await act(async () => root.unmount())
})
