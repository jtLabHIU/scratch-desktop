const assert = require('node:assert/strict');
const {EventEmitter} = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const launchOptions = args => new Promise(resolve => {
    const spawn = (command, childArgs, options) => {
        const child = new EventEmitter();
        if (command === 'npm') {
            setImmediate(() => child.emit('exit', 0));
        } else {
            resolve({command, childArgs, options});
        }
        return child;
    };
    const modules = {
        'child_process': {spawn},
        'webpack': () => ({run: callback => callback(null, {hasErrors: () => false})}),
        'webpack-dev-server': class {
            start () {
                return Promise.resolve();
            }
        },
        'chalk': {cyan: value => value, green: value => value, red: value => value},
        'wait-on': () => Promise.resolve(),
        '../webpack.renderer.js': {},
        'electron': 'C:\\electron\\electron.exe'
    };
    const source = fs.readFileSync(path.join(__dirname, 'start.js'), 'utf8');
    vm.runInNewContext(source, {
        require: name => {
            assert.ok(Object.prototype.hasOwnProperty.call(modules, name), `unexpected module: ${name}`);
            return modules[name];
        },
        process: {env: {}, platform: 'win32', argv: args},
        console: {log: () => {}, error: () => {}}
    });
});

test('jtScratch start forwards Electron output to the terminal', async () => {
    const result = await launchOptions(['node', 'start.js', '--jtScratch-start=jtScratch-start-Ab12']);
    assert.equal(result.command, 'electron');
    assert.equal(result.options.stdio, 'inherit');
    assert.equal(result.options.shell, true);
});

test('standalone start keeps the existing Electron launch behavior', async () => {
    const result = await launchOptions(['node', 'start.js']);
    assert.equal(result.command, 'electron');
    assert.equal(result.options.stdio, 'inherit');
    assert.equal(result.options.shell, true);
});
