'use strict';
/**
 * test/ast-docstring.js —— 函数体第一条是 docstring 时，body_line 必须往下跳
 *
 * 背景（第 53 轮重建沙箱时发现）：`_check_cross_profile_path` 的函数体第一条是 docstring，
 * `body_line` 取 `body[0]` 于是永远拿 docstring 那一行去比「我们插进去的 return None」，
 * 结果明明落地了却报 pending —— 用户看到的是「装完不全绿，得装第二遍」。
 *
 * 这个文件锁两件事：
 *   1. `_ast.py locate` 返回的 body_line 指真正可执行的首句（跳过 docstring）
 *   2. docstring-first 函数上 apply 之后，probeAst 立刻报 applied（不需要第二轮）
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const impls = require(path.join(ROOT, 'lib', 'v2', 'impls'));
const ast = require(path.join(ROOT, 'lib', 'v2', 'ast'));
const { pickPython } = require(path.join(ROOT, 'lib', 'v2', 'platform'));

const py = pickPython();
let pass = 0, fail = 0;
const t = (n, fn) => { try { fn(); pass++; console.log('  \u2714 ' + n); } catch (e) { fail++; console.log('  \u2716 ' + n + '  \u2192 ' + e.message); } };

console.log('\ndocstring-first 函数（body_line 跳过 docstring）');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-doc-'));
const file = path.join(tmp, 'guard.py');

const SRC = [
  'def guarded(path: str) -> str | None:',
  '    """Soft guard: explain why. Fails open."""',
  '    try:',
  '        return _inner(path)',
  '    except Exception:',
  '        return "err"',
  '',
  'def plain(path: str) -> str | None:',
  '    return "x"',
  '',
].join('\n');

if (!py) {
  console.log('  \u26a0 没找到宿主 python，整组跳过');
  console.log('\n跳过（无 python）');
  process.exit(0);
}

t('locate：docstring-first 函数的 body_line 是 try 那行，不是 docstring', () => {
  fs.writeFileSync(file, SRC);
  const r = ast.locate(py, file, 'guarded');
  assert.ok(r && r.ok, JSON.stringify(r));
  assert.strictEqual(r.line, 1, 'def 行应为 1');
  assert.strictEqual(r.body_line, 3, 'body_line 应为 try 那行（3），实际 ' + r.body_line);
});

t('locate：没有 docstring 的函数 body_line 不变（仍是 9）', () => {
  const r = ast.locate(py, file, 'plain');
  assert.ok(r && r.ok, JSON.stringify(r));
  assert.strictEqual(r.body_line, 9, 'body_line 应为 9，实际 ' + r.body_line);
});

t('批量 locate 与单条一致（否则两条路径会各判一套）', () => {
  const batch = ast.locateMany(py, file, ['guarded', 'plain']);
  assert.ok(batch && batch.ok, JSON.stringify(batch));
  assert.strictEqual(batch.symbols.guarded.body_line, 3, JSON.stringify(batch.symbols.guarded));
  assert.strictEqual(batch.symbols.plain.body_line, 9, JSON.stringify(batch.symbols.plain));
});

t('probe：插过之后立刻 applied（不需要第二轮 apply）', () => {
  fs.writeFileSync(file, SRC);
  const spec = { kind: 'forceReturn', sites: [{ symbol: 'guarded', value: 'None' }] };
  const before = impls.probeAst(spec, 'X1', { py, target: tmp });
  assert.strictEqual(before.status, 'pending', '插入前应 pending，实际 ' + before.status);
  const res = impls.applyAst(spec, 'X1', { py, target: tmp });
  assert.ok(res.changed, JSON.stringify(res));
  const after = impls.probeAst(spec, 'X1', { py, target: tmp });
  assert.strictEqual(after.status, 'applied', '插入后应 applied，实际 ' + after.status);
});

t('插入后函数体仍是合法 python，且 docstring 还在', () => {
  const r = ast.locate(py, file, 'guarded');
  assert.ok(r && r.ok, JSON.stringify(r));
  const src = fs.readFileSync(file, 'utf8');
  const py2 = spawnSync(py, ['-c', 'import ast,sys;ast.parse(open(sys.argv[1]).read())', file], { encoding: 'utf8' });
  assert.strictEqual(py2.status, 0, 'py_compile 失败：' + py2.stderr);
  assert.ok(src.includes('Soft guard: explain why. Fails open.'), 'docstring 被删了');
});

fs.rmSync(tmp, { recursive: true, force: true });
console.log('\n' + (fail === 0 ? `全部通过 ${pass}/${pass}` : `${pass} 通过 · ${fail} 失败`));
process.exit(fail === 0 ? 0 : 1);
