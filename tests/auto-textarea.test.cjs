const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const { JSDOM } = require('jsdom')
const dom = new JSDOM('<div id="root"></div>')
for (const key of ['window', 'document', 'HTMLElement', 'Node']) global[key] = dom.window[key]
global.IS_REACT_ACT_ENVIRONMENT = true
let disconnected = 0
global.ResizeObserver = class { observe() {} disconnect() { disconnected++ } }
Object.defineProperty(dom.window.HTMLTextAreaElement.prototype, 'scrollHeight', { get() { return this.value.length > 50 ? 500 : 100 } })
require.extensions['.css'] = () => {}
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename)
const React = require('react')
const { act } = React
const { createRoot } = require('react-dom/client')
const Editor = require('../src/components/AutoTextarea/index.tsx').default

test('editor resizes loaded and updated content, highlights source safely, and cleans up observers', async () => {
 const root = createRoot(document.getElementById('root'))
 const render = value => root.render(React.createElement(Editor, { markdown: true, value, onChange() {} }))
 await act(async () => render('# Title'))
 assert.equal(document.querySelector('textarea').style.height, '100px')
 assert.equal(document.querySelector('pre span').textContent, '# Title')
 const source = '# Title\n<img src=x onerror="alert(1)">\n**Strong**\n' + 'Long text '.repeat(20)
 await act(async () => render(source))
 assert.equal(document.querySelector('textarea').style.height, '500px')
 assert.equal(document.querySelector('pre').textContent, source + '\n')
 assert.equal(document.querySelector('img'), null)
 await act(async () => render('short'))
 assert.equal(document.querySelector('textarea').style.height, '100px')
 await act(async () => root.unmount())
 assert.ok(disconnected >= 3)
})
