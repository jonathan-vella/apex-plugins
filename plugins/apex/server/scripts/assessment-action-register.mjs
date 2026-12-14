#!/usr/bin/env node
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ajv/dist/compile/codegen/code.js
var require_code = __commonJS({
  "node_modules/ajv/dist/compile/codegen/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.regexpCode = exports.getEsmExportName = exports.getProperty = exports.safeStringify = exports.stringify = exports.strConcat = exports.addCodeArg = exports.str = exports._ = exports.nil = exports._Code = exports.Name = exports.IDENTIFIER = exports._CodeOrName = void 0;
    var _CodeOrName = class {
    };
    exports._CodeOrName = _CodeOrName;
    exports.IDENTIFIER = /^[a-z$_][a-z$_0-9]*$/i;
    var Name = class extends _CodeOrName {
      constructor(s) {
        super();
        if (!exports.IDENTIFIER.test(s))
          throw new Error("CodeGen: name must be a valid identifier");
        this.str = s;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        return false;
      }
      get names() {
        return { [this.str]: 1 };
      }
    };
    exports.Name = Name;
    var _Code = class extends _CodeOrName {
      constructor(code) {
        super();
        this._items = typeof code === "string" ? [code] : code;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        if (this._items.length > 1)
          return false;
        const item = this._items[0];
        return item === "" || item === '""';
      }
      get str() {
        var _a;
        return (_a = this._str) !== null && _a !== void 0 ? _a : this._str = this._items.reduce((s, c) => `${s}${c}`, "");
      }
      get names() {
        var _a;
        return (_a = this._names) !== null && _a !== void 0 ? _a : this._names = this._items.reduce((names, c) => {
          if (c instanceof Name)
            names[c.str] = (names[c.str] || 0) + 1;
          return names;
        }, {});
      }
    };
    exports._Code = _Code;
    exports.nil = new _Code("");
    function _(strs, ...args) {
      const code = [strs[0]];
      let i = 0;
      while (i < args.length) {
        addCodeArg(code, args[i]);
        code.push(strs[++i]);
      }
      return new _Code(code);
    }
    exports._ = _;
    var plus = new _Code("+");
    function str(strs, ...args) {
      const expr = [safeStringify(strs[0])];
      let i = 0;
      while (i < args.length) {
        expr.push(plus);
        addCodeArg(expr, args[i]);
        expr.push(plus, safeStringify(strs[++i]));
      }
      optimize(expr);
      return new _Code(expr);
    }
    exports.str = str;
    function addCodeArg(code, arg) {
      if (arg instanceof _Code)
        code.push(...arg._items);
      else if (arg instanceof Name)
        code.push(arg);
      else
        code.push(interpolate(arg));
    }
    exports.addCodeArg = addCodeArg;
    function optimize(expr) {
      let i = 1;
      while (i < expr.length - 1) {
        if (expr[i] === plus) {
          const res = mergeExprItems(expr[i - 1], expr[i + 1]);
          if (res !== void 0) {
            expr.splice(i - 1, 3, res);
            continue;
          }
          expr[i++] = "+";
        }
        i++;
      }
    }
    function mergeExprItems(a, b) {
      if (b === '""')
        return a;
      if (a === '""')
        return b;
      if (typeof a == "string") {
        if (b instanceof Name || a[a.length - 1] !== '"')
          return;
        if (typeof b != "string")
          return `${a.slice(0, -1)}${b}"`;
        if (b[0] === '"')
          return a.slice(0, -1) + b.slice(1);
        return;
      }
      if (typeof b == "string" && b[0] === '"' && !(a instanceof Name))
        return `"${a}${b.slice(1)}`;
      return;
    }
    function strConcat(c1, c2) {
      return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str`${c1}${c2}`;
    }
    exports.strConcat = strConcat;
    function interpolate(x) {
      return typeof x == "number" || typeof x == "boolean" || x === null ? x : safeStringify(Array.isArray(x) ? x.join(",") : x);
    }
    function stringify(x) {
      return new _Code(safeStringify(x));
    }
    exports.stringify = stringify;
    function safeStringify(x) {
      return JSON.stringify(x).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    }
    exports.safeStringify = safeStringify;
    function getProperty(key) {
      return typeof key == "string" && exports.IDENTIFIER.test(key) ? new _Code(`.${key}`) : _`[${key}]`;
    }
    exports.getProperty = getProperty;
    function getEsmExportName(key) {
      if (typeof key == "string" && exports.IDENTIFIER.test(key)) {
        return new _Code(`${key}`);
      }
      throw new Error(`CodeGen: invalid export name: ${key}, use explicit $id name mapping`);
    }
    exports.getEsmExportName = getEsmExportName;
    function regexpCode(rx) {
      return new _Code(rx.toString());
    }
    exports.regexpCode = regexpCode;
  }
});

// node_modules/ajv/dist/compile/codegen/scope.js
var require_scope = __commonJS({
  "node_modules/ajv/dist/compile/codegen/scope.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ValueScope = exports.ValueScopeName = exports.Scope = exports.varKinds = exports.UsedValueState = void 0;
    var code_1 = require_code();
    var ValueError = class extends Error {
      constructor(name) {
        super(`CodeGen: "code" for ${name} not defined`);
        this.value = name.value;
      }
    };
    var UsedValueState;
    (function(UsedValueState2) {
      UsedValueState2[UsedValueState2["Started"] = 0] = "Started";
      UsedValueState2[UsedValueState2["Completed"] = 1] = "Completed";
    })(UsedValueState || (exports.UsedValueState = UsedValueState = {}));
    exports.varKinds = {
      const: new code_1.Name("const"),
      let: new code_1.Name("let"),
      var: new code_1.Name("var")
    };
    var Scope = class {
      constructor({ prefixes, parent } = {}) {
        this._names = {};
        this._prefixes = prefixes;
        this._parent = parent;
      }
      toName(nameOrPrefix) {
        return nameOrPrefix instanceof code_1.Name ? nameOrPrefix : this.name(nameOrPrefix);
      }
      name(prefix) {
        return new code_1.Name(this._newName(prefix));
      }
      _newName(prefix) {
        const ng = this._names[prefix] || this._nameGroup(prefix);
        return `${prefix}${ng.index++}`;
      }
      _nameGroup(prefix) {
        var _a, _b;
        if (((_b = (_a = this._parent) === null || _a === void 0 ? void 0 : _a._prefixes) === null || _b === void 0 ? void 0 : _b.has(prefix)) || this._prefixes && !this._prefixes.has(prefix)) {
          throw new Error(`CodeGen: prefix "${prefix}" is not allowed in this scope`);
        }
        return this._names[prefix] = { prefix, index: 0 };
      }
    };
    exports.Scope = Scope;
    var ValueScopeName = class extends code_1.Name {
      constructor(prefix, nameStr) {
        super(nameStr);
        this.prefix = prefix;
      }
      setValue(value, { property, itemIndex }) {
        this.value = value;
        this.scopePath = (0, code_1._)`.${new code_1.Name(property)}[${itemIndex}]`;
      }
    };
    exports.ValueScopeName = ValueScopeName;
    var line = (0, code_1._)`\n`;
    var ValueScope = class extends Scope {
      constructor(opts) {
        super(opts);
        this._values = {};
        this._scope = opts.scope;
        this.opts = { ...opts, _n: opts.lines ? line : code_1.nil };
      }
      get() {
        return this._scope;
      }
      name(prefix) {
        return new ValueScopeName(prefix, this._newName(prefix));
      }
      value(nameOrPrefix, value) {
        var _a;
        if (value.ref === void 0)
          throw new Error("CodeGen: ref must be passed in value");
        const name = this.toName(nameOrPrefix);
        const { prefix } = name;
        const valueKey = (_a = value.key) !== null && _a !== void 0 ? _a : value.ref;
        let vs = this._values[prefix];
        if (vs) {
          const _name = vs.get(valueKey);
          if (_name)
            return _name;
        } else {
          vs = this._values[prefix] = /* @__PURE__ */ new Map();
        }
        vs.set(valueKey, name);
        const s = this._scope[prefix] || (this._scope[prefix] = []);
        const itemIndex = s.length;
        s[itemIndex] = value.ref;
        name.setValue(value, { property: prefix, itemIndex });
        return name;
      }
      getValue(prefix, keyOrRef) {
        const vs = this._values[prefix];
        if (!vs)
          return;
        return vs.get(keyOrRef);
      }
      scopeRefs(scopeName, values = this._values) {
        return this._reduceValues(values, (name) => {
          if (name.scopePath === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return (0, code_1._)`${scopeName}${name.scopePath}`;
        });
      }
      scopeCode(values = this._values, usedValues, getCode) {
        return this._reduceValues(values, (name) => {
          if (name.value === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return name.value.code;
        }, usedValues, getCode);
      }
      _reduceValues(values, valueCode, usedValues = {}, getCode) {
        let code = code_1.nil;
        for (const prefix in values) {
          const vs = values[prefix];
          if (!vs)
            continue;
          const nameSet = usedValues[prefix] = usedValues[prefix] || /* @__PURE__ */ new Map();
          vs.forEach((name) => {
            if (nameSet.has(name))
              return;
            nameSet.set(name, UsedValueState.Started);
            let c = valueCode(name);
            if (c) {
              const def = this.opts.es5 ? exports.varKinds.var : exports.varKinds.const;
              code = (0, code_1._)`${code}${def} ${name} = ${c};${this.opts._n}`;
            } else if (c = getCode === null || getCode === void 0 ? void 0 : getCode(name)) {
              code = (0, code_1._)`${code}${c}${this.opts._n}`;
            } else {
              throw new ValueError(name);
            }
            nameSet.set(name, UsedValueState.Completed);
          });
        }
        return code;
      }
    };
    exports.ValueScope = ValueScope;
  }
});

// node_modules/ajv/dist/compile/codegen/index.js
var require_codegen = __commonJS({
  "node_modules/ajv/dist/compile/codegen/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.or = exports.and = exports.not = exports.CodeGen = exports.operators = exports.varKinds = exports.ValueScopeName = exports.ValueScope = exports.Scope = exports.Name = exports.regexpCode = exports.stringify = exports.getProperty = exports.nil = exports.strConcat = exports.str = exports._ = void 0;
    var code_1 = require_code();
    var scope_1 = require_scope();
    var code_2 = require_code();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return code_2._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return code_2.str;
    } });
    Object.defineProperty(exports, "strConcat", { enumerable: true, get: function() {
      return code_2.strConcat;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return code_2.nil;
    } });
    Object.defineProperty(exports, "getProperty", { enumerable: true, get: function() {
      return code_2.getProperty;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return code_2.stringify;
    } });
    Object.defineProperty(exports, "regexpCode", { enumerable: true, get: function() {
      return code_2.regexpCode;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return code_2.Name;
    } });
    var scope_2 = require_scope();
    Object.defineProperty(exports, "Scope", { enumerable: true, get: function() {
      return scope_2.Scope;
    } });
    Object.defineProperty(exports, "ValueScope", { enumerable: true, get: function() {
      return scope_2.ValueScope;
    } });
    Object.defineProperty(exports, "ValueScopeName", { enumerable: true, get: function() {
      return scope_2.ValueScopeName;
    } });
    Object.defineProperty(exports, "varKinds", { enumerable: true, get: function() {
      return scope_2.varKinds;
    } });
    exports.operators = {
      GT: new code_1._Code(">"),
      GTE: new code_1._Code(">="),
      LT: new code_1._Code("<"),
      LTE: new code_1._Code("<="),
      EQ: new code_1._Code("==="),
      NEQ: new code_1._Code("!=="),
      NOT: new code_1._Code("!"),
      OR: new code_1._Code("||"),
      AND: new code_1._Code("&&"),
      ADD: new code_1._Code("+")
    };
    var Node = class {
      optimizeNodes() {
        return this;
      }
      optimizeNames(_names, _constants) {
        return this;
      }
    };
    var Def = class extends Node {
      constructor(varKind, name, rhs) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.rhs = rhs;
      }
      render({ es5, _n }) {
        const varKind = es5 ? scope_1.varKinds.var : this.varKind;
        const rhs = this.rhs === void 0 ? "" : ` = ${this.rhs}`;
        return `${varKind} ${this.name}${rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (!names[this.name.str])
          return;
        if (this.rhs)
          this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        return this.rhs instanceof code_1._CodeOrName ? this.rhs.names : {};
      }
    };
    var Assign = class extends Node {
      constructor(lhs, rhs, sideEffects) {
        super();
        this.lhs = lhs;
        this.rhs = rhs;
        this.sideEffects = sideEffects;
      }
      render({ _n }) {
        return `${this.lhs} = ${this.rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (this.lhs instanceof code_1.Name && !names[this.lhs.str] && !this.sideEffects)
          return;
        this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        const names = this.lhs instanceof code_1.Name ? {} : { ...this.lhs.names };
        return addExprNames(names, this.rhs);
      }
    };
    var AssignOp = class extends Assign {
      constructor(lhs, op, rhs, sideEffects) {
        super(lhs, rhs, sideEffects);
        this.op = op;
      }
      render({ _n }) {
        return `${this.lhs} ${this.op}= ${this.rhs};` + _n;
      }
    };
    var Label = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        return `${this.label}:` + _n;
      }
    };
    var Break = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        const label = this.label ? ` ${this.label}` : "";
        return `break${label};` + _n;
      }
    };
    var Throw = class extends Node {
      constructor(error) {
        super();
        this.error = error;
      }
      render({ _n }) {
        return `throw ${this.error};` + _n;
      }
      get names() {
        return this.error.names;
      }
    };
    var AnyCode = class extends Node {
      constructor(code) {
        super();
        this.code = code;
      }
      render({ _n }) {
        return `${this.code};` + _n;
      }
      optimizeNodes() {
        return `${this.code}` ? this : void 0;
      }
      optimizeNames(names, constants) {
        this.code = optimizeExpr(this.code, names, constants);
        return this;
      }
      get names() {
        return this.code instanceof code_1._CodeOrName ? this.code.names : {};
      }
    };
    var ParentNode = class extends Node {
      constructor(nodes = []) {
        super();
        this.nodes = nodes;
      }
      render(opts) {
        return this.nodes.reduce((code, n) => code + n.render(opts), "");
      }
      optimizeNodes() {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i].optimizeNodes();
          if (Array.isArray(n))
            nodes.splice(i, 1, ...n);
          else if (n)
            nodes[i] = n;
          else
            nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      optimizeNames(names, constants) {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i];
          if (n.optimizeNames(names, constants))
            continue;
          subtractNames(names, n.names);
          nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      get names() {
        return this.nodes.reduce((names, n) => addNames(names, n.names), {});
      }
    };
    var BlockNode = class extends ParentNode {
      render(opts) {
        return "{" + opts._n + super.render(opts) + "}" + opts._n;
      }
    };
    var Root = class extends ParentNode {
    };
    var Else = class extends BlockNode {
    };
    Else.kind = "else";
    var If = class _If extends BlockNode {
      constructor(condition, nodes) {
        super(nodes);
        this.condition = condition;
      }
      render(opts) {
        let code = `if(${this.condition})` + super.render(opts);
        if (this.else)
          code += "else " + this.else.render(opts);
        return code;
      }
      optimizeNodes() {
        super.optimizeNodes();
        const cond = this.condition;
        if (cond === true)
          return this.nodes;
        let e = this.else;
        if (e) {
          const ns = e.optimizeNodes();
          e = this.else = Array.isArray(ns) ? new Else(ns) : ns;
        }
        if (e) {
          if (cond === false)
            return e instanceof _If ? e : e.nodes;
          if (this.nodes.length)
            return this;
          return new _If(not(cond), e instanceof _If ? [e] : e.nodes);
        }
        if (cond === false || !this.nodes.length)
          return void 0;
        return this;
      }
      optimizeNames(names, constants) {
        var _a;
        this.else = (_a = this.else) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        if (!(super.optimizeNames(names, constants) || this.else))
          return;
        this.condition = optimizeExpr(this.condition, names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        addExprNames(names, this.condition);
        if (this.else)
          addNames(names, this.else.names);
        return names;
      }
    };
    If.kind = "if";
    var For = class extends BlockNode {
    };
    For.kind = "for";
    var ForLoop = class extends For {
      constructor(iteration) {
        super();
        this.iteration = iteration;
      }
      render(opts) {
        return `for(${this.iteration})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iteration = optimizeExpr(this.iteration, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iteration.names);
      }
    };
    var ForRange = class extends For {
      constructor(varKind, name, from, to) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.from = from;
        this.to = to;
      }
      render(opts) {
        const varKind = opts.es5 ? scope_1.varKinds.var : this.varKind;
        const { name, from, to } = this;
        return `for(${varKind} ${name}=${from}; ${name}<${to}; ${name}++)` + super.render(opts);
      }
      get names() {
        const names = addExprNames(super.names, this.from);
        return addExprNames(names, this.to);
      }
    };
    var ForIter = class extends For {
      constructor(loop, varKind, name, iterable) {
        super();
        this.loop = loop;
        this.varKind = varKind;
        this.name = name;
        this.iterable = iterable;
      }
      render(opts) {
        return `for(${this.varKind} ${this.name} ${this.loop} ${this.iterable})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iterable = optimizeExpr(this.iterable, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iterable.names);
      }
    };
    var Func = class extends BlockNode {
      constructor(name, args, async) {
        super();
        this.name = name;
        this.args = args;
        this.async = async;
      }
      render(opts) {
        const _async = this.async ? "async " : "";
        return `${_async}function ${this.name}(${this.args})` + super.render(opts);
      }
    };
    Func.kind = "func";
    var Return = class extends ParentNode {
      render(opts) {
        return "return " + super.render(opts);
      }
    };
    Return.kind = "return";
    var Try = class extends BlockNode {
      render(opts) {
        let code = "try" + super.render(opts);
        if (this.catch)
          code += this.catch.render(opts);
        if (this.finally)
          code += this.finally.render(opts);
        return code;
      }
      optimizeNodes() {
        var _a, _b;
        super.optimizeNodes();
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNodes();
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNodes();
        return this;
      }
      optimizeNames(names, constants) {
        var _a, _b;
        super.optimizeNames(names, constants);
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNames(names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        if (this.catch)
          addNames(names, this.catch.names);
        if (this.finally)
          addNames(names, this.finally.names);
        return names;
      }
    };
    var Catch = class extends BlockNode {
      constructor(error) {
        super();
        this.error = error;
      }
      render(opts) {
        return `catch(${this.error})` + super.render(opts);
      }
    };
    Catch.kind = "catch";
    var Finally = class extends BlockNode {
      render(opts) {
        return "finally" + super.render(opts);
      }
    };
    Finally.kind = "finally";
    var CodeGen = class {
      constructor(extScope, opts = {}) {
        this._values = {};
        this._blockStarts = [];
        this._constants = {};
        this.opts = { ...opts, _n: opts.lines ? "\n" : "" };
        this._extScope = extScope;
        this._scope = new scope_1.Scope({ parent: extScope });
        this._nodes = [new Root()];
      }
      toString() {
        return this._root.render(this.opts);
      }
      // returns unique name in the internal scope
      name(prefix) {
        return this._scope.name(prefix);
      }
      // reserves unique name in the external scope
      scopeName(prefix) {
        return this._extScope.name(prefix);
      }
      // reserves unique name in the external scope and assigns value to it
      scopeValue(prefixOrName, value) {
        const name = this._extScope.value(prefixOrName, value);
        const vs = this._values[name.prefix] || (this._values[name.prefix] = /* @__PURE__ */ new Set());
        vs.add(name);
        return name;
      }
      getScopeValue(prefix, keyOrRef) {
        return this._extScope.getValue(prefix, keyOrRef);
      }
      // return code that assigns values in the external scope to the names that are used internally
      // (same names that were returned by gen.scopeName or gen.scopeValue)
      scopeRefs(scopeName) {
        return this._extScope.scopeRefs(scopeName, this._values);
      }
      scopeCode() {
        return this._extScope.scopeCode(this._values);
      }
      _def(varKind, nameOrPrefix, rhs, constant) {
        const name = this._scope.toName(nameOrPrefix);
        if (rhs !== void 0 && constant)
          this._constants[name.str] = rhs;
        this._leafNode(new Def(varKind, name, rhs));
        return name;
      }
      // `const` declaration (`var` in es5 mode)
      const(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.const, nameOrPrefix, rhs, _constant);
      }
      // `let` declaration with optional assignment (`var` in es5 mode)
      let(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.let, nameOrPrefix, rhs, _constant);
      }
      // `var` declaration with optional assignment
      var(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.var, nameOrPrefix, rhs, _constant);
      }
      // assignment code
      assign(lhs, rhs, sideEffects) {
        return this._leafNode(new Assign(lhs, rhs, sideEffects));
      }
      // `+=` code
      add(lhs, rhs) {
        return this._leafNode(new AssignOp(lhs, exports.operators.ADD, rhs));
      }
      // appends passed SafeExpr to code or executes Block
      code(c) {
        if (typeof c == "function")
          c();
        else if (c !== code_1.nil)
          this._leafNode(new AnyCode(c));
        return this;
      }
      // returns code for object literal for the passed argument list of key-value pairs
      object(...keyValues) {
        const code = ["{"];
        for (const [key, value] of keyValues) {
          if (code.length > 1)
            code.push(",");
          code.push(key);
          if (key !== value || this.opts.es5) {
            code.push(":");
            (0, code_1.addCodeArg)(code, value);
          }
        }
        code.push("}");
        return new code_1._Code(code);
      }
      // `if` clause (or statement if `thenBody` and, optionally, `elseBody` are passed)
      if(condition, thenBody, elseBody) {
        this._blockNode(new If(condition));
        if (thenBody && elseBody) {
          this.code(thenBody).else().code(elseBody).endIf();
        } else if (thenBody) {
          this.code(thenBody).endIf();
        } else if (elseBody) {
          throw new Error('CodeGen: "else" body without "then" body');
        }
        return this;
      }
      // `else if` clause - invalid without `if` or after `else` clauses
      elseIf(condition) {
        return this._elseNode(new If(condition));
      }
      // `else` clause - only valid after `if` or `else if` clauses
      else() {
        return this._elseNode(new Else());
      }
      // end `if` statement (needed if gen.if was used only with condition)
      endIf() {
        return this._endBlockNode(If, Else);
      }
      _for(node, forBody) {
        this._blockNode(node);
        if (forBody)
          this.code(forBody).endFor();
        return this;
      }
      // a generic `for` clause (or statement if `forBody` is passed)
      for(iteration, forBody) {
        return this._for(new ForLoop(iteration), forBody);
      }
      // `for` statement for a range of values
      forRange(nameOrPrefix, from, to, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.let) {
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForRange(varKind, name, from, to), () => forBody(name));
      }
      // `for-of` statement (in es5 mode replace with a normal for loop)
      forOf(nameOrPrefix, iterable, forBody, varKind = scope_1.varKinds.const) {
        const name = this._scope.toName(nameOrPrefix);
        if (this.opts.es5) {
          const arr = iterable instanceof code_1.Name ? iterable : this.var("_arr", iterable);
          return this.forRange("_i", 0, (0, code_1._)`${arr}.length`, (i) => {
            this.var(name, (0, code_1._)`${arr}[${i}]`);
            forBody(name);
          });
        }
        return this._for(new ForIter("of", varKind, name, iterable), () => forBody(name));
      }
      // `for-in` statement.
      // With option `ownProperties` replaced with a `for-of` loop for object keys
      forIn(nameOrPrefix, obj, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.const) {
        if (this.opts.ownProperties) {
          return this.forOf(nameOrPrefix, (0, code_1._)`Object.keys(${obj})`, forBody);
        }
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForIter("in", varKind, name, obj), () => forBody(name));
      }
      // end `for` loop
      endFor() {
        return this._endBlockNode(For);
      }
      // `label` statement
      label(label) {
        return this._leafNode(new Label(label));
      }
      // `break` statement
      break(label) {
        return this._leafNode(new Break(label));
      }
      // `return` statement
      return(value) {
        const node = new Return();
        this._blockNode(node);
        this.code(value);
        if (node.nodes.length !== 1)
          throw new Error('CodeGen: "return" should have one node');
        return this._endBlockNode(Return);
      }
      // `try` statement
      try(tryBody, catchCode, finallyCode) {
        if (!catchCode && !finallyCode)
          throw new Error('CodeGen: "try" without "catch" and "finally"');
        const node = new Try();
        this._blockNode(node);
        this.code(tryBody);
        if (catchCode) {
          const error = this.name("e");
          this._currNode = node.catch = new Catch(error);
          catchCode(error);
        }
        if (finallyCode) {
          this._currNode = node.finally = new Finally();
          this.code(finallyCode);
        }
        return this._endBlockNode(Catch, Finally);
      }
      // `throw` statement
      throw(error) {
        return this._leafNode(new Throw(error));
      }
      // start self-balancing block
      block(body, nodeCount) {
        this._blockStarts.push(this._nodes.length);
        if (body)
          this.code(body).endBlock(nodeCount);
        return this;
      }
      // end the current self-balancing block
      endBlock(nodeCount) {
        const len = this._blockStarts.pop();
        if (len === void 0)
          throw new Error("CodeGen: not in self-balancing block");
        const toClose = this._nodes.length - len;
        if (toClose < 0 || nodeCount !== void 0 && toClose !== nodeCount) {
          throw new Error(`CodeGen: wrong number of nodes: ${toClose} vs ${nodeCount} expected`);
        }
        this._nodes.length = len;
        return this;
      }
      // `function` heading (or definition if funcBody is passed)
      func(name, args = code_1.nil, async, funcBody) {
        this._blockNode(new Func(name, args, async));
        if (funcBody)
          this.code(funcBody).endFunc();
        return this;
      }
      // end function definition
      endFunc() {
        return this._endBlockNode(Func);
      }
      optimize(n = 1) {
        while (n-- > 0) {
          this._root.optimizeNodes();
          this._root.optimizeNames(this._root.names, this._constants);
        }
      }
      _leafNode(node) {
        this._currNode.nodes.push(node);
        return this;
      }
      _blockNode(node) {
        this._currNode.nodes.push(node);
        this._nodes.push(node);
      }
      _endBlockNode(N1, N2) {
        const n = this._currNode;
        if (n instanceof N1 || N2 && n instanceof N2) {
          this._nodes.pop();
          return this;
        }
        throw new Error(`CodeGen: not in block "${N2 ? `${N1.kind}/${N2.kind}` : N1.kind}"`);
      }
      _elseNode(node) {
        const n = this._currNode;
        if (!(n instanceof If)) {
          throw new Error('CodeGen: "else" without "if"');
        }
        this._currNode = n.else = node;
        return this;
      }
      get _root() {
        return this._nodes[0];
      }
      get _currNode() {
        const ns = this._nodes;
        return ns[ns.length - 1];
      }
      set _currNode(node) {
        const ns = this._nodes;
        ns[ns.length - 1] = node;
      }
    };
    exports.CodeGen = CodeGen;
    function addNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) + (from[n] || 0);
      return names;
    }
    function addExprNames(names, from) {
      return from instanceof code_1._CodeOrName ? addNames(names, from.names) : names;
    }
    function optimizeExpr(expr, names, constants) {
      if (expr instanceof code_1.Name)
        return replaceName(expr);
      if (!canOptimize(expr))
        return expr;
      return new code_1._Code(expr._items.reduce((items, c) => {
        if (c instanceof code_1.Name)
          c = replaceName(c);
        if (c instanceof code_1._Code)
          items.push(...c._items);
        else
          items.push(c);
        return items;
      }, []));
      function replaceName(n) {
        const c = constants[n.str];
        if (c === void 0 || names[n.str] !== 1)
          return n;
        delete names[n.str];
        return c;
      }
      function canOptimize(e) {
        return e instanceof code_1._Code && e._items.some((c) => c instanceof code_1.Name && names[c.str] === 1 && constants[c.str] !== void 0);
      }
    }
    function subtractNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) - (from[n] || 0);
    }
    function not(x) {
      return typeof x == "boolean" || typeof x == "number" || x === null ? !x : (0, code_1._)`!${par(x)}`;
    }
    exports.not = not;
    var andCode = mappend(exports.operators.AND);
    function and(...args) {
      return args.reduce(andCode);
    }
    exports.and = and;
    var orCode = mappend(exports.operators.OR);
    function or(...args) {
      return args.reduce(orCode);
    }
    exports.or = or;
    function mappend(op) {
      return (x, y) => x === code_1.nil ? y : y === code_1.nil ? x : (0, code_1._)`${par(x)} ${op} ${par(y)}`;
    }
    function par(x) {
      return x instanceof code_1.Name ? x : (0, code_1._)`(${x})`;
    }
  }
});

// node_modules/ajv/dist/compile/util.js
var require_util = __commonJS({
  "node_modules/ajv/dist/compile/util.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.checkStrictMode = exports.getErrorPath = exports.Type = exports.useFunc = exports.setEvaluated = exports.evaluatedPropsToName = exports.mergeEvaluated = exports.eachItem = exports.unescapeJsonPointer = exports.escapeJsonPointer = exports.escapeFragment = exports.unescapeFragment = exports.schemaRefOrVal = exports.schemaHasRulesButRef = exports.schemaHasRules = exports.checkUnknownRules = exports.alwaysValidSchema = exports.toHash = void 0;
    var codegen_1 = require_codegen();
    var code_1 = require_code();
    function toHash(arr) {
      const hash = {};
      for (const item of arr)
        hash[item] = true;
      return hash;
    }
    exports.toHash = toHash;
    function alwaysValidSchema(it, schema) {
      if (typeof schema == "boolean")
        return schema;
      if (Object.keys(schema).length === 0)
        return true;
      checkUnknownRules(it, schema);
      return !schemaHasRules(schema, it.self.RULES.all);
    }
    exports.alwaysValidSchema = alwaysValidSchema;
    function checkUnknownRules(it, schema = it.schema) {
      const { opts, self } = it;
      if (!opts.strictSchema)
        return;
      if (typeof schema === "boolean")
        return;
      const rules = self.RULES.keywords;
      for (const key in schema) {
        if (!rules[key])
          checkStrictMode(it, `unknown keyword: "${key}"`);
      }
    }
    exports.checkUnknownRules = checkUnknownRules;
    function schemaHasRules(schema, rules) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (rules[key])
          return true;
      return false;
    }
    exports.schemaHasRules = schemaHasRules;
    function schemaHasRulesButRef(schema, RULES) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (key !== "$ref" && RULES.all[key])
          return true;
      return false;
    }
    exports.schemaHasRulesButRef = schemaHasRulesButRef;
    function schemaRefOrVal({ topSchemaRef, schemaPath }, schema, keyword, $data) {
      if (!$data) {
        if (typeof schema == "number" || typeof schema == "boolean")
          return schema;
        if (typeof schema == "string")
          return (0, codegen_1._)`${schema}`;
      }
      return (0, codegen_1._)`${topSchemaRef}${schemaPath}${(0, codegen_1.getProperty)(keyword)}`;
    }
    exports.schemaRefOrVal = schemaRefOrVal;
    function unescapeFragment(str) {
      return unescapeJsonPointer(decodeURIComponent(str));
    }
    exports.unescapeFragment = unescapeFragment;
    function escapeFragment(str) {
      return encodeURIComponent(escapeJsonPointer(str));
    }
    exports.escapeFragment = escapeFragment;
    function escapeJsonPointer(str) {
      if (typeof str == "number")
        return `${str}`;
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
    exports.escapeJsonPointer = escapeJsonPointer;
    function unescapeJsonPointer(str) {
      return str.replace(/~1/g, "/").replace(/~0/g, "~");
    }
    exports.unescapeJsonPointer = unescapeJsonPointer;
    function eachItem(xs, f) {
      if (Array.isArray(xs)) {
        for (const x of xs)
          f(x);
      } else {
        f(xs);
      }
    }
    exports.eachItem = eachItem;
    function makeMergeEvaluated({ mergeNames, mergeToName, mergeValues, resultToName }) {
      return (gen, from, to, toName) => {
        const res = to === void 0 ? from : to instanceof codegen_1.Name ? (from instanceof codegen_1.Name ? mergeNames(gen, from, to) : mergeToName(gen, from, to), to) : from instanceof codegen_1.Name ? (mergeToName(gen, to, from), from) : mergeValues(from, to);
        return toName === codegen_1.Name && !(res instanceof codegen_1.Name) ? resultToName(gen, res) : res;
      };
    }
    exports.mergeEvaluated = {
      props: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => {
          gen.if((0, codegen_1._)`${from} === true`, () => gen.assign(to, true), () => gen.assign(to, (0, codegen_1._)`${to} || {}`).code((0, codegen_1._)`Object.assign(${to}, ${from})`));
        }),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => {
          if (from === true) {
            gen.assign(to, true);
          } else {
            gen.assign(to, (0, codegen_1._)`${to} || {}`);
            setEvaluated(gen, to, from);
          }
        }),
        mergeValues: (from, to) => from === true ? true : { ...from, ...to },
        resultToName: evaluatedPropsToName
      }),
      items: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => gen.assign(to, (0, codegen_1._)`${from} === true ? true : ${to} > ${from} ? ${to} : ${from}`)),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => gen.assign(to, from === true ? true : (0, codegen_1._)`${to} > ${from} ? ${to} : ${from}`)),
        mergeValues: (from, to) => from === true ? true : Math.max(from, to),
        resultToName: (gen, items) => gen.var("items", items)
      })
    };
    function evaluatedPropsToName(gen, ps) {
      if (ps === true)
        return gen.var("props", true);
      const props = gen.var("props", (0, codegen_1._)`{}`);
      if (ps !== void 0)
        setEvaluated(gen, props, ps);
      return props;
    }
    exports.evaluatedPropsToName = evaluatedPropsToName;
    function setEvaluated(gen, props, ps) {
      Object.keys(ps).forEach((p) => gen.assign((0, codegen_1._)`${props}${(0, codegen_1.getProperty)(p)}`, true));
    }
    exports.setEvaluated = setEvaluated;
    var snippets = {};
    function useFunc(gen, f) {
      return gen.scopeValue("func", {
        ref: f,
        code: snippets[f.code] || (snippets[f.code] = new code_1._Code(f.code))
      });
    }
    exports.useFunc = useFunc;
    var Type;
    (function(Type2) {
      Type2[Type2["Num"] = 0] = "Num";
      Type2[Type2["Str"] = 1] = "Str";
    })(Type || (exports.Type = Type = {}));
    function getErrorPath(dataProp, dataPropType, jsPropertySyntax) {
      if (dataProp instanceof codegen_1.Name) {
        const isNumber = dataPropType === Type.Num;
        return jsPropertySyntax ? isNumber ? (0, codegen_1._)`"[" + ${dataProp} + "]"` : (0, codegen_1._)`"['" + ${dataProp} + "']"` : isNumber ? (0, codegen_1._)`"/" + ${dataProp}` : (0, codegen_1._)`"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`;
      }
      return jsPropertySyntax ? (0, codegen_1.getProperty)(dataProp).toString() : "/" + escapeJsonPointer(dataProp);
    }
    exports.getErrorPath = getErrorPath;
    function checkStrictMode(it, msg, mode = it.opts.strictSchema) {
      if (!mode)
        return;
      msg = `strict mode: ${msg}`;
      if (mode === true)
        throw new Error(msg);
      it.self.logger.warn(msg);
    }
    exports.checkStrictMode = checkStrictMode;
  }
});

// node_modules/ajv/dist/compile/names.js
var require_names = __commonJS({
  "node_modules/ajv/dist/compile/names.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var names = {
      // validation function arguments
      data: new codegen_1.Name("data"),
      // data passed to validation function
      // args passed from referencing schema
      valCxt: new codegen_1.Name("valCxt"),
      // validation/data context - should not be used directly, it is destructured to the names below
      instancePath: new codegen_1.Name("instancePath"),
      parentData: new codegen_1.Name("parentData"),
      parentDataProperty: new codegen_1.Name("parentDataProperty"),
      rootData: new codegen_1.Name("rootData"),
      // root data - same as the data passed to the first/top validation function
      dynamicAnchors: new codegen_1.Name("dynamicAnchors"),
      // used to support recursiveRef and dynamicRef
      // function scoped variables
      vErrors: new codegen_1.Name("vErrors"),
      // null or array of validation errors
      errors: new codegen_1.Name("errors"),
      // counter of validation errors
      this: new codegen_1.Name("this"),
      // "globals"
      self: new codegen_1.Name("self"),
      scope: new codegen_1.Name("scope"),
      // JTD serialize/parse name for JSON string and position
      json: new codegen_1.Name("json"),
      jsonPos: new codegen_1.Name("jsonPos"),
      jsonLen: new codegen_1.Name("jsonLen"),
      jsonPart: new codegen_1.Name("jsonPart")
    };
    exports.default = names;
  }
});

// node_modules/ajv/dist/compile/errors.js
var require_errors = __commonJS({
  "node_modules/ajv/dist/compile/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendErrors = exports.resetErrorsCount = exports.reportExtraError = exports.reportError = exports.keyword$DataError = exports.keywordError = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    exports.keywordError = {
      message: ({ keyword }) => (0, codegen_1.str)`must pass "${keyword}" keyword validation`
    };
    exports.keyword$DataError = {
      message: ({ keyword, schemaType }) => schemaType ? (0, codegen_1.str)`"${keyword}" keyword must be ${schemaType} ($data)` : (0, codegen_1.str)`"${keyword}" keyword is invalid ($data)`
    };
    function reportError(cxt, error = exports.keywordError, errorPaths, overrideAllErrors) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      if (overrideAllErrors !== null && overrideAllErrors !== void 0 ? overrideAllErrors : compositeRule || allErrors) {
        addError(gen, errObj);
      } else {
        returnErrors(it, (0, codegen_1._)`[${errObj}]`);
      }
    }
    exports.reportError = reportError;
    function reportExtraError(cxt, error = exports.keywordError, errorPaths) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      addError(gen, errObj);
      if (!(compositeRule || allErrors)) {
        returnErrors(it, names_1.default.vErrors);
      }
    }
    exports.reportExtraError = reportExtraError;
    function resetErrorsCount(gen, errsCount) {
      gen.assign(names_1.default.errors, errsCount);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} !== null`, () => gen.if(errsCount, () => gen.assign((0, codegen_1._)`${names_1.default.vErrors}.length`, errsCount), () => gen.assign(names_1.default.vErrors, null)));
    }
    exports.resetErrorsCount = resetErrorsCount;
    function extendErrors({ gen, keyword, schemaValue, data, errsCount, it }) {
      if (errsCount === void 0)
        throw new Error("ajv implementation error");
      const err = gen.name("err");
      gen.forRange("i", errsCount, names_1.default.errors, (i) => {
        gen.const(err, (0, codegen_1._)`${names_1.default.vErrors}[${i}]`);
        gen.if((0, codegen_1._)`${err}.instancePath === undefined`, () => gen.assign((0, codegen_1._)`${err}.instancePath`, (0, codegen_1.strConcat)(names_1.default.instancePath, it.errorPath)));
        gen.assign((0, codegen_1._)`${err}.schemaPath`, (0, codegen_1.str)`${it.errSchemaPath}/${keyword}`);
        if (it.opts.verbose) {
          gen.assign((0, codegen_1._)`${err}.schema`, schemaValue);
          gen.assign((0, codegen_1._)`${err}.data`, data);
        }
      });
    }
    exports.extendErrors = extendErrors;
    function addError(gen, errObj) {
      const err = gen.const("err", errObj);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} === null`, () => gen.assign(names_1.default.vErrors, (0, codegen_1._)`[${err}]`), (0, codegen_1._)`${names_1.default.vErrors}.push(${err})`);
      gen.code((0, codegen_1._)`${names_1.default.errors}++`);
    }
    function returnErrors(it, errs) {
      const { gen, validateName, schemaEnv } = it;
      if (schemaEnv.$async) {
        gen.throw((0, codegen_1._)`new ${it.ValidationError}(${errs})`);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, errs);
        gen.return(false);
      }
    }
    var E = {
      keyword: new codegen_1.Name("keyword"),
      schemaPath: new codegen_1.Name("schemaPath"),
      // also used in JTD errors
      params: new codegen_1.Name("params"),
      propertyName: new codegen_1.Name("propertyName"),
      message: new codegen_1.Name("message"),
      schema: new codegen_1.Name("schema"),
      parentSchema: new codegen_1.Name("parentSchema")
    };
    function errorObjectCode(cxt, error, errorPaths) {
      const { createErrors } = cxt.it;
      if (createErrors === false)
        return (0, codegen_1._)`{}`;
      return errorObject(cxt, error, errorPaths);
    }
    function errorObject(cxt, error, errorPaths = {}) {
      const { gen, it } = cxt;
      const keyValues = [
        errorInstancePath(it, errorPaths),
        errorSchemaPath(cxt, errorPaths)
      ];
      extraErrorProps(cxt, error, keyValues);
      return gen.object(...keyValues);
    }
    function errorInstancePath({ errorPath }, { instancePath }) {
      const instPath = instancePath ? (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(instancePath, util_1.Type.Str)}` : errorPath;
      return [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, instPath)];
    }
    function errorSchemaPath({ keyword, it: { errSchemaPath } }, { schemaPath, parentSchema }) {
      let schPath = parentSchema ? errSchemaPath : (0, codegen_1.str)`${errSchemaPath}/${keyword}`;
      if (schemaPath) {
        schPath = (0, codegen_1.str)`${schPath}${(0, util_1.getErrorPath)(schemaPath, util_1.Type.Str)}`;
      }
      return [E.schemaPath, schPath];
    }
    function extraErrorProps(cxt, { params, message }, keyValues) {
      const { keyword, data, schemaValue, it } = cxt;
      const { opts, propertyName, topSchemaRef, schemaPath } = it;
      keyValues.push([E.keyword, keyword], [E.params, typeof params == "function" ? params(cxt) : params || (0, codegen_1._)`{}`]);
      if (opts.messages) {
        keyValues.push([E.message, typeof message == "function" ? message(cxt) : message]);
      }
      if (opts.verbose) {
        keyValues.push([E.schema, schemaValue], [E.parentSchema, (0, codegen_1._)`${topSchemaRef}${schemaPath}`], [names_1.default.data, data]);
      }
      if (propertyName)
        keyValues.push([E.propertyName, propertyName]);
    }
  }
});

// node_modules/ajv/dist/compile/validate/boolSchema.js
var require_boolSchema = __commonJS({
  "node_modules/ajv/dist/compile/validate/boolSchema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.boolOrEmptySchema = exports.topBoolOrEmptySchema = void 0;
    var errors_1 = require_errors();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var boolError = {
      message: "boolean schema is false"
    };
    function topBoolOrEmptySchema(it) {
      const { gen, schema, validateName } = it;
      if (schema === false) {
        falseSchemaError(it, false);
      } else if (typeof schema == "object" && schema.$async === true) {
        gen.return(names_1.default.data);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, null);
        gen.return(true);
      }
    }
    exports.topBoolOrEmptySchema = topBoolOrEmptySchema;
    function boolOrEmptySchema(it, valid) {
      const { gen, schema } = it;
      if (schema === false) {
        gen.var(valid, false);
        falseSchemaError(it);
      } else {
        gen.var(valid, true);
      }
    }
    exports.boolOrEmptySchema = boolOrEmptySchema;
    function falseSchemaError(it, overrideAllErrors) {
      const { gen, data } = it;
      const cxt = {
        gen,
        keyword: "false schema",
        data,
        schema: false,
        schemaCode: false,
        schemaValue: false,
        params: {},
        it
      };
      (0, errors_1.reportError)(cxt, boolError, void 0, overrideAllErrors);
    }
  }
});

// node_modules/ajv/dist/compile/rules.js
var require_rules = __commonJS({
  "node_modules/ajv/dist/compile/rules.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getRules = exports.isJSONType = void 0;
    var _jsonTypes = ["string", "number", "integer", "boolean", "null", "object", "array"];
    var jsonTypes = new Set(_jsonTypes);
    function isJSONType(x) {
      return typeof x == "string" && jsonTypes.has(x);
    }
    exports.isJSONType = isJSONType;
    function getRules() {
      const groups = {
        number: { type: "number", rules: [] },
        string: { type: "string", rules: [] },
        array: { type: "array", rules: [] },
        object: { type: "object", rules: [] }
      };
      return {
        types: { ...groups, integer: true, boolean: true, null: true },
        rules: [{ rules: [] }, groups.number, groups.string, groups.array, groups.object],
        post: { rules: [] },
        all: {},
        keywords: {}
      };
    }
    exports.getRules = getRules;
  }
});

// node_modules/ajv/dist/compile/validate/applicability.js
var require_applicability = __commonJS({
  "node_modules/ajv/dist/compile/validate/applicability.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.shouldUseRule = exports.shouldUseGroup = exports.schemaHasRulesForType = void 0;
    function schemaHasRulesForType({ schema, self }, type) {
      const group = self.RULES.types[type];
      return group && group !== true && shouldUseGroup(schema, group);
    }
    exports.schemaHasRulesForType = schemaHasRulesForType;
    function shouldUseGroup(schema, group) {
      return group.rules.some((rule) => shouldUseRule(schema, rule));
    }
    exports.shouldUseGroup = shouldUseGroup;
    function shouldUseRule(schema, rule) {
      var _a;
      return schema[rule.keyword] !== void 0 || ((_a = rule.definition.implements) === null || _a === void 0 ? void 0 : _a.some((kwd) => schema[kwd] !== void 0));
    }
    exports.shouldUseRule = shouldUseRule;
  }
});

// node_modules/ajv/dist/compile/validate/dataType.js
var require_dataType = __commonJS({
  "node_modules/ajv/dist/compile/validate/dataType.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.reportTypeError = exports.checkDataTypes = exports.checkDataType = exports.coerceAndCheckDataType = exports.getJSONTypes = exports.getSchemaTypes = exports.DataType = void 0;
    var rules_1 = require_rules();
    var applicability_1 = require_applicability();
    var errors_1 = require_errors();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var DataType;
    (function(DataType2) {
      DataType2[DataType2["Correct"] = 0] = "Correct";
      DataType2[DataType2["Wrong"] = 1] = "Wrong";
    })(DataType || (exports.DataType = DataType = {}));
    function getSchemaTypes(schema) {
      const types = getJSONTypes(schema.type);
      const hasNull = types.includes("null");
      if (hasNull) {
        if (schema.nullable === false)
          throw new Error("type: null contradicts nullable: false");
      } else {
        if (!types.length && schema.nullable !== void 0) {
          throw new Error('"nullable" cannot be used without "type"');
        }
        if (schema.nullable === true)
          types.push("null");
      }
      return types;
    }
    exports.getSchemaTypes = getSchemaTypes;
    function getJSONTypes(ts) {
      const types = Array.isArray(ts) ? ts : ts ? [ts] : [];
      if (types.every(rules_1.isJSONType))
        return types;
      throw new Error("type must be JSONType or JSONType[]: " + types.join(","));
    }
    exports.getJSONTypes = getJSONTypes;
    function coerceAndCheckDataType(it, types) {
      const { gen, data, opts } = it;
      const coerceTo = coerceToTypes(types, opts.coerceTypes);
      const checkTypes = types.length > 0 && !(coerceTo.length === 0 && types.length === 1 && (0, applicability_1.schemaHasRulesForType)(it, types[0]));
      if (checkTypes) {
        const wrongType = checkDataTypes(types, data, opts.strictNumbers, DataType.Wrong);
        gen.if(wrongType, () => {
          if (coerceTo.length)
            coerceData(it, types, coerceTo);
          else
            reportTypeError(it);
        });
      }
      return checkTypes;
    }
    exports.coerceAndCheckDataType = coerceAndCheckDataType;
    var COERCIBLE = /* @__PURE__ */ new Set(["string", "number", "integer", "boolean", "null"]);
    function coerceToTypes(types, coerceTypes) {
      return coerceTypes ? types.filter((t) => COERCIBLE.has(t) || coerceTypes === "array" && t === "array") : [];
    }
    function coerceData(it, types, coerceTo) {
      const { gen, data, opts } = it;
      const dataType = gen.let("dataType", (0, codegen_1._)`typeof ${data}`);
      const coerced = gen.let("coerced", (0, codegen_1._)`undefined`);
      if (opts.coerceTypes === "array") {
        gen.if((0, codegen_1._)`${dataType} == 'object' && Array.isArray(${data}) && ${data}.length == 1`, () => gen.assign(data, (0, codegen_1._)`${data}[0]`).assign(dataType, (0, codegen_1._)`typeof ${data}`).if(checkDataTypes(types, data, opts.strictNumbers), () => gen.assign(coerced, data)));
      }
      gen.if((0, codegen_1._)`${coerced} !== undefined`);
      for (const t of coerceTo) {
        if (COERCIBLE.has(t) || t === "array" && opts.coerceTypes === "array") {
          coerceSpecificType(t);
        }
      }
      gen.else();
      reportTypeError(it);
      gen.endIf();
      gen.if((0, codegen_1._)`${coerced} !== undefined`, () => {
        gen.assign(data, coerced);
        assignParentData(it, coerced);
      });
      function coerceSpecificType(t) {
        switch (t) {
          case "string":
            gen.elseIf((0, codegen_1._)`${dataType} == "number" || ${dataType} == "boolean"`).assign(coerced, (0, codegen_1._)`"" + ${data}`).elseIf((0, codegen_1._)`${data} === null`).assign(coerced, (0, codegen_1._)`""`);
            return;
          case "number":
            gen.elseIf((0, codegen_1._)`${dataType} == "boolean" || ${data} === null
              || (${dataType} == "string" && ${data} && ${data} == +${data})`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "integer":
            gen.elseIf((0, codegen_1._)`${dataType} === "boolean" || ${data} === null
              || (${dataType} === "string" && ${data} && ${data} == +${data} && !(${data} % 1))`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "boolean":
            gen.elseIf((0, codegen_1._)`${data} === "false" || ${data} === 0 || ${data} === null`).assign(coerced, false).elseIf((0, codegen_1._)`${data} === "true" || ${data} === 1`).assign(coerced, true);
            return;
          case "null":
            gen.elseIf((0, codegen_1._)`${data} === "" || ${data} === 0 || ${data} === false`);
            gen.assign(coerced, null);
            return;
          case "array":
            gen.elseIf((0, codegen_1._)`${dataType} === "string" || ${dataType} === "number"
              || ${dataType} === "boolean" || ${data} === null`).assign(coerced, (0, codegen_1._)`[${data}]`);
        }
      }
    }
    function assignParentData({ gen, parentData, parentDataProperty }, expr) {
      gen.if((0, codegen_1._)`${parentData} !== undefined`, () => gen.assign((0, codegen_1._)`${parentData}[${parentDataProperty}]`, expr));
    }
    function checkDataType(dataType, data, strictNums, correct = DataType.Correct) {
      const EQ = correct === DataType.Correct ? codegen_1.operators.EQ : codegen_1.operators.NEQ;
      let cond;
      switch (dataType) {
        case "null":
          return (0, codegen_1._)`${data} ${EQ} null`;
        case "array":
          cond = (0, codegen_1._)`Array.isArray(${data})`;
          break;
        case "object":
          cond = (0, codegen_1._)`${data} && typeof ${data} == "object" && !Array.isArray(${data})`;
          break;
        case "integer":
          cond = numCond((0, codegen_1._)`!(${data} % 1) && !isNaN(${data})`);
          break;
        case "number":
          cond = numCond();
          break;
        default:
          return (0, codegen_1._)`typeof ${data} ${EQ} ${dataType}`;
      }
      return correct === DataType.Correct ? cond : (0, codegen_1.not)(cond);
      function numCond(_cond = codegen_1.nil) {
        return (0, codegen_1.and)((0, codegen_1._)`typeof ${data} == "number"`, _cond, strictNums ? (0, codegen_1._)`isFinite(${data})` : codegen_1.nil);
      }
    }
    exports.checkDataType = checkDataType;
    function checkDataTypes(dataTypes, data, strictNums, correct) {
      if (dataTypes.length === 1) {
        return checkDataType(dataTypes[0], data, strictNums, correct);
      }
      let cond;
      const types = (0, util_1.toHash)(dataTypes);
      if (types.array && types.object) {
        const notObj = (0, codegen_1._)`typeof ${data} != "object"`;
        cond = types.null ? notObj : (0, codegen_1._)`!${data} || ${notObj}`;
        delete types.null;
        delete types.array;
        delete types.object;
      } else {
        cond = codegen_1.nil;
      }
      if (types.number)
        delete types.integer;
      for (const t in types)
        cond = (0, codegen_1.and)(cond, checkDataType(t, data, strictNums, correct));
      return cond;
    }
    exports.checkDataTypes = checkDataTypes;
    var typeError = {
      message: ({ schema }) => `must be ${schema}`,
      params: ({ schema, schemaValue }) => typeof schema == "string" ? (0, codegen_1._)`{type: ${schema}}` : (0, codegen_1._)`{type: ${schemaValue}}`
    };
    function reportTypeError(it) {
      const cxt = getTypeErrorContext(it);
      (0, errors_1.reportError)(cxt, typeError);
    }
    exports.reportTypeError = reportTypeError;
    function getTypeErrorContext(it) {
      const { gen, data, schema } = it;
      const schemaCode = (0, util_1.schemaRefOrVal)(it, schema, "type");
      return {
        gen,
        keyword: "type",
        data,
        schema: schema.type,
        schemaCode,
        schemaValue: schemaCode,
        parentSchema: schema,
        params: {},
        it
      };
    }
  }
});

// node_modules/ajv/dist/compile/validate/defaults.js
var require_defaults = __commonJS({
  "node_modules/ajv/dist/compile/validate/defaults.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.assignDefaults = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function assignDefaults(it, ty) {
      const { properties, items } = it.schema;
      if (ty === "object" && properties) {
        for (const key in properties) {
          assignDefault(it, key, properties[key].default);
        }
      } else if (ty === "array" && Array.isArray(items)) {
        items.forEach((sch, i) => assignDefault(it, i, sch.default));
      }
    }
    exports.assignDefaults = assignDefaults;
    function assignDefault(it, prop, defaultValue) {
      const { gen, compositeRule, data, opts } = it;
      if (defaultValue === void 0)
        return;
      const childData = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(prop)}`;
      if (compositeRule) {
        (0, util_1.checkStrictMode)(it, `default is ignored for: ${childData}`);
        return;
      }
      let condition = (0, codegen_1._)`${childData} === undefined`;
      if (opts.useDefaults === "empty") {
        condition = (0, codegen_1._)`${condition} || ${childData} === null || ${childData} === ""`;
      }
      gen.if(condition, (0, codegen_1._)`${childData} = ${(0, codegen_1.stringify)(defaultValue)}`);
    }
  }
});

// node_modules/ajv/dist/vocabularies/code.js
var require_code2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateUnion = exports.validateArray = exports.usePattern = exports.callValidateCode = exports.schemaProperties = exports.allSchemaProperties = exports.noPropertyInData = exports.propertyInData = exports.isOwnProperty = exports.hasPropFunc = exports.reportMissingProp = exports.checkMissingProp = exports.checkReportMissingProp = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var util_2 = require_util();
    function checkReportMissingProp(cxt, prop) {
      const { gen, data, it } = cxt;
      gen.if(noPropertyInData(gen, data, prop, it.opts.ownProperties), () => {
        cxt.setParams({ missingProperty: (0, codegen_1._)`${prop}` }, true);
        cxt.error();
      });
    }
    exports.checkReportMissingProp = checkReportMissingProp;
    function checkMissingProp({ gen, data, it: { opts } }, properties, missing) {
      return (0, codegen_1.or)(...properties.map((prop) => (0, codegen_1.and)(noPropertyInData(gen, data, prop, opts.ownProperties), (0, codegen_1._)`${missing} = ${prop}`)));
    }
    exports.checkMissingProp = checkMissingProp;
    function reportMissingProp(cxt, missing) {
      cxt.setParams({ missingProperty: missing }, true);
      cxt.error();
    }
    exports.reportMissingProp = reportMissingProp;
    function hasPropFunc(gen) {
      return gen.scopeValue("func", {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        ref: Object.prototype.hasOwnProperty,
        code: (0, codegen_1._)`Object.prototype.hasOwnProperty`
      });
    }
    exports.hasPropFunc = hasPropFunc;
    function isOwnProperty(gen, data, property) {
      return (0, codegen_1._)`${hasPropFunc(gen)}.call(${data}, ${property})`;
    }
    exports.isOwnProperty = isOwnProperty;
    function propertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} !== undefined`;
      return ownProperties ? (0, codegen_1._)`${cond} && ${isOwnProperty(gen, data, property)}` : cond;
    }
    exports.propertyInData = propertyInData;
    function noPropertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} === undefined`;
      return ownProperties ? (0, codegen_1.or)(cond, (0, codegen_1.not)(isOwnProperty(gen, data, property))) : cond;
    }
    exports.noPropertyInData = noPropertyInData;
    function allSchemaProperties(schemaMap) {
      return schemaMap ? Object.keys(schemaMap).filter((p) => p !== "__proto__") : [];
    }
    exports.allSchemaProperties = allSchemaProperties;
    function schemaProperties(it, schemaMap) {
      return allSchemaProperties(schemaMap).filter((p) => !(0, util_1.alwaysValidSchema)(it, schemaMap[p]));
    }
    exports.schemaProperties = schemaProperties;
    function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context, passSchema) {
      const dataAndSchema = passSchema ? (0, codegen_1._)`${schemaCode}, ${data}, ${topSchemaRef}${schemaPath}` : data;
      const valCxt = [
        [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, errorPath)],
        [names_1.default.parentData, it.parentData],
        [names_1.default.parentDataProperty, it.parentDataProperty],
        [names_1.default.rootData, names_1.default.rootData]
      ];
      if (it.opts.dynamicRef)
        valCxt.push([names_1.default.dynamicAnchors, names_1.default.dynamicAnchors]);
      const args = (0, codegen_1._)`${dataAndSchema}, ${gen.object(...valCxt)}`;
      return context !== codegen_1.nil ? (0, codegen_1._)`${func}.call(${context}, ${args})` : (0, codegen_1._)`${func}(${args})`;
    }
    exports.callValidateCode = callValidateCode;
    var newRegExp = (0, codegen_1._)`new RegExp`;
    function usePattern({ gen, it: { opts } }, pattern) {
      const u = opts.unicodeRegExp ? "u" : "";
      const { regExp } = opts.code;
      const rx = regExp(pattern, u);
      return gen.scopeValue("pattern", {
        key: rx.toString(),
        ref: rx,
        code: (0, codegen_1._)`${regExp.code === "new RegExp" ? newRegExp : (0, util_2.useFunc)(gen, regExp)}(${pattern}, ${u})`
      });
    }
    exports.usePattern = usePattern;
    function validateArray(cxt) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      if (it.allErrors) {
        const validArr = gen.let("valid", true);
        validateItems(() => gen.assign(validArr, false));
        return validArr;
      }
      gen.var(valid, true);
      validateItems(() => gen.break());
      return valid;
      function validateItems(notValid) {
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        gen.forRange("i", 0, len, (i) => {
          cxt.subschema({
            keyword,
            dataProp: i,
            dataPropType: util_1.Type.Num
          }, valid);
          gen.if((0, codegen_1.not)(valid), notValid);
        });
      }
    }
    exports.validateArray = validateArray;
    function validateUnion(cxt) {
      const { gen, schema, keyword, it } = cxt;
      if (!Array.isArray(schema))
        throw new Error("ajv implementation error");
      const alwaysValid = schema.some((sch) => (0, util_1.alwaysValidSchema)(it, sch));
      if (alwaysValid && !it.opts.unevaluated)
        return;
      const valid = gen.let("valid", false);
      const schValid = gen.name("_valid");
      gen.block(() => schema.forEach((_sch, i) => {
        const schCxt = cxt.subschema({
          keyword,
          schemaProp: i,
          compositeRule: true
        }, schValid);
        gen.assign(valid, (0, codegen_1._)`${valid} || ${schValid}`);
        const merged = cxt.mergeValidEvaluated(schCxt, schValid);
        if (!merged)
          gen.if((0, codegen_1.not)(valid));
      }));
      cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
    }
    exports.validateUnion = validateUnion;
  }
});

// node_modules/ajv/dist/compile/validate/keyword.js
var require_keyword = __commonJS({
  "node_modules/ajv/dist/compile/validate/keyword.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateKeywordUsage = exports.validSchemaType = exports.funcKeywordCode = exports.macroKeywordCode = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var code_1 = require_code2();
    var errors_1 = require_errors();
    function macroKeywordCode(cxt, def) {
      const { gen, keyword, schema, parentSchema, it } = cxt;
      const macroSchema = def.macro.call(it.self, schema, parentSchema, it);
      const schemaRef = useKeyword(gen, keyword, macroSchema);
      if (it.opts.validateSchema !== false)
        it.self.validateSchema(macroSchema, true);
      const valid = gen.name("valid");
      cxt.subschema({
        schema: macroSchema,
        schemaPath: codegen_1.nil,
        errSchemaPath: `${it.errSchemaPath}/${keyword}`,
        topSchemaRef: schemaRef,
        compositeRule: true
      }, valid);
      cxt.pass(valid, () => cxt.error(true));
    }
    exports.macroKeywordCode = macroKeywordCode;
    function funcKeywordCode(cxt, def) {
      var _a;
      const { gen, keyword, schema, parentSchema, $data, it } = cxt;
      checkAsyncKeyword(it, def);
      const validate = !$data && def.compile ? def.compile.call(it.self, schema, parentSchema, it) : def.validate;
      const validateRef = useKeyword(gen, keyword, validate);
      const valid = gen.let("valid");
      cxt.block$data(valid, validateKeyword);
      cxt.ok((_a = def.valid) !== null && _a !== void 0 ? _a : valid);
      function validateKeyword() {
        if (def.errors === false) {
          assignValid();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => cxt.error());
        } else {
          const ruleErrs = def.async ? validateAsync() : validateSync();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => addErrs(cxt, ruleErrs));
        }
      }
      function validateAsync() {
        const ruleErrs = gen.let("ruleErrs", null);
        gen.try(() => assignValid((0, codegen_1._)`await `), (e) => gen.assign(valid, false).if((0, codegen_1._)`${e} instanceof ${it.ValidationError}`, () => gen.assign(ruleErrs, (0, codegen_1._)`${e}.errors`), () => gen.throw(e)));
        return ruleErrs;
      }
      function validateSync() {
        const validateErrs = (0, codegen_1._)`${validateRef}.errors`;
        gen.assign(validateErrs, null);
        assignValid(codegen_1.nil);
        return validateErrs;
      }
      function assignValid(_await = def.async ? (0, codegen_1._)`await ` : codegen_1.nil) {
        const passCxt = it.opts.passContext ? names_1.default.this : names_1.default.self;
        const passSchema = !("compile" in def && !$data || def.schema === false);
        gen.assign(valid, (0, codegen_1._)`${_await}${(0, code_1.callValidateCode)(cxt, validateRef, passCxt, passSchema)}`, def.modifying);
      }
      function reportErrs(errors) {
        var _a2;
        gen.if((0, codegen_1.not)((_a2 = def.valid) !== null && _a2 !== void 0 ? _a2 : valid), errors);
      }
    }
    exports.funcKeywordCode = funcKeywordCode;
    function modifyData(cxt) {
      const { gen, data, it } = cxt;
      gen.if(it.parentData, () => gen.assign(data, (0, codegen_1._)`${it.parentData}[${it.parentDataProperty}]`));
    }
    function addErrs(cxt, errs) {
      const { gen } = cxt;
      gen.if((0, codegen_1._)`Array.isArray(${errs})`, () => {
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`).assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
        (0, errors_1.extendErrors)(cxt);
      }, () => cxt.error());
    }
    function checkAsyncKeyword({ schemaEnv }, def) {
      if (def.async && !schemaEnv.$async)
        throw new Error("async keyword in sync schema");
    }
    function useKeyword(gen, keyword, result) {
      if (result === void 0)
        throw new Error(`keyword "${keyword}" failed to compile`);
      return gen.scopeValue("keyword", typeof result == "function" ? { ref: result } : { ref: result, code: (0, codegen_1.stringify)(result) });
    }
    function validSchemaType(schema, schemaType, allowUndefined = false) {
      return !schemaType.length || schemaType.some((st) => st === "array" ? Array.isArray(schema) : st === "object" ? schema && typeof schema == "object" && !Array.isArray(schema) : typeof schema == st || allowUndefined && typeof schema == "undefined");
    }
    exports.validSchemaType = validSchemaType;
    function validateKeywordUsage({ schema, opts, self, errSchemaPath }, def, keyword) {
      if (Array.isArray(def.keyword) ? !def.keyword.includes(keyword) : def.keyword !== keyword) {
        throw new Error("ajv implementation error");
      }
      const deps = def.dependencies;
      if (deps === null || deps === void 0 ? void 0 : deps.some((kwd) => !Object.prototype.hasOwnProperty.call(schema, kwd))) {
        throw new Error(`parent schema must have dependencies of ${keyword}: ${deps.join(",")}`);
      }
      if (def.validateSchema) {
        const valid = def.validateSchema(schema[keyword]);
        if (!valid) {
          const msg = `keyword "${keyword}" value is invalid at path "${errSchemaPath}": ` + self.errorsText(def.validateSchema.errors);
          if (opts.validateSchema === "log")
            self.logger.error(msg);
          else
            throw new Error(msg);
        }
      }
    }
    exports.validateKeywordUsage = validateKeywordUsage;
  }
});

// node_modules/ajv/dist/compile/validate/subschema.js
var require_subschema = __commonJS({
  "node_modules/ajv/dist/compile/validate/subschema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendSubschemaMode = exports.extendSubschemaData = exports.getSubschema = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function getSubschema(it, { keyword, schemaProp, schema, schemaPath, errSchemaPath, topSchemaRef }) {
      if (keyword !== void 0 && schema !== void 0) {
        throw new Error('both "keyword" and "schema" passed, only one allowed');
      }
      if (keyword !== void 0) {
        const sch = it.schema[keyword];
        return schemaProp === void 0 ? {
          schema: sch,
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}`
        } : {
          schema: sch[schemaProp],
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}${(0, codegen_1.getProperty)(schemaProp)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}/${(0, util_1.escapeFragment)(schemaProp)}`
        };
      }
      if (schema !== void 0) {
        if (schemaPath === void 0 || errSchemaPath === void 0 || topSchemaRef === void 0) {
          throw new Error('"schemaPath", "errSchemaPath" and "topSchemaRef" are required with "schema"');
        }
        return {
          schema,
          schemaPath,
          topSchemaRef,
          errSchemaPath
        };
      }
      throw new Error('either "keyword" or "schema" must be passed');
    }
    exports.getSubschema = getSubschema;
    function extendSubschemaData(subschema, it, { dataProp, dataPropType: dpType, data, dataTypes, propertyName }) {
      if (data !== void 0 && dataProp !== void 0) {
        throw new Error('both "data" and "dataProp" passed, only one allowed');
      }
      const { gen } = it;
      if (dataProp !== void 0) {
        const { errorPath, dataPathArr, opts } = it;
        const nextData = gen.let("data", (0, codegen_1._)`${it.data}${(0, codegen_1.getProperty)(dataProp)}`, true);
        dataContextProps(nextData);
        subschema.errorPath = (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(dataProp, dpType, opts.jsPropertySyntax)}`;
        subschema.parentDataProperty = (0, codegen_1._)`${dataProp}`;
        subschema.dataPathArr = [...dataPathArr, subschema.parentDataProperty];
      }
      if (data !== void 0) {
        const nextData = data instanceof codegen_1.Name ? data : gen.let("data", data, true);
        dataContextProps(nextData);
        if (propertyName !== void 0)
          subschema.propertyName = propertyName;
      }
      if (dataTypes)
        subschema.dataTypes = dataTypes;
      function dataContextProps(_nextData) {
        subschema.data = _nextData;
        subschema.dataLevel = it.dataLevel + 1;
        subschema.dataTypes = [];
        it.definedProperties = /* @__PURE__ */ new Set();
        subschema.parentData = it.data;
        subschema.dataNames = [...it.dataNames, _nextData];
      }
    }
    exports.extendSubschemaData = extendSubschemaData;
    function extendSubschemaMode(subschema, { jtdDiscriminator, jtdMetadata, compositeRule, createErrors, allErrors }) {
      if (compositeRule !== void 0)
        subschema.compositeRule = compositeRule;
      if (createErrors !== void 0)
        subschema.createErrors = createErrors;
      if (allErrors !== void 0)
        subschema.allErrors = allErrors;
      subschema.jtdDiscriminator = jtdDiscriminator;
      subschema.jtdMetadata = jtdMetadata;
    }
    exports.extendSubschemaMode = extendSubschemaMode;
  }
});

// node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal(a[key], b[key])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// node_modules/json-schema-traverse/index.js
var require_json_schema_traverse = __commonJS({
  "node_modules/json-schema-traverse/index.js"(exports, module) {
    "use strict";
    var traverse = module.exports = function(schema, opts, cb) {
      if (typeof opts == "function") {
        cb = opts;
        opts = {};
      }
      cb = opts.cb || cb;
      var pre = typeof cb == "function" ? cb : cb.pre || function() {
      };
      var post = cb.post || function() {
      };
      _traverse(opts, pre, post, schema, "", schema);
    };
    traverse.keywords = {
      additionalItems: true,
      items: true,
      contains: true,
      additionalProperties: true,
      propertyNames: true,
      not: true,
      if: true,
      then: true,
      else: true
    };
    traverse.arrayKeywords = {
      items: true,
      allOf: true,
      anyOf: true,
      oneOf: true
    };
    traverse.propsKeywords = {
      $defs: true,
      definitions: true,
      properties: true,
      patternProperties: true,
      dependencies: true
    };
    traverse.skipKeywords = {
      default: true,
      enum: true,
      const: true,
      required: true,
      maximum: true,
      minimum: true,
      exclusiveMaximum: true,
      exclusiveMinimum: true,
      multipleOf: true,
      maxLength: true,
      minLength: true,
      pattern: true,
      format: true,
      maxItems: true,
      minItems: true,
      uniqueItems: true,
      maxProperties: true,
      minProperties: true
    };
    function _traverse(opts, pre, post, schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex) {
      if (schema && typeof schema == "object" && !Array.isArray(schema)) {
        pre(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
        for (var key in schema) {
          var sch = schema[key];
          if (Array.isArray(sch)) {
            if (key in traverse.arrayKeywords) {
              for (var i = 0; i < sch.length; i++)
                _traverse(opts, pre, post, sch[i], jsonPtr + "/" + key + "/" + i, rootSchema, jsonPtr, key, schema, i);
            }
          } else if (key in traverse.propsKeywords) {
            if (sch && typeof sch == "object") {
              for (var prop in sch)
                _traverse(opts, pre, post, sch[prop], jsonPtr + "/" + key + "/" + escapeJsonPtr(prop), rootSchema, jsonPtr, key, schema, prop);
            }
          } else if (key in traverse.keywords || opts.allKeys && !(key in traverse.skipKeywords)) {
            _traverse(opts, pre, post, sch, jsonPtr + "/" + key, rootSchema, jsonPtr, key, schema);
          }
        }
        post(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
      }
    }
    function escapeJsonPtr(str) {
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
  }
});

// node_modules/ajv/dist/compile/resolve.js
var require_resolve = __commonJS({
  "node_modules/ajv/dist/compile/resolve.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getSchemaRefs = exports.resolveUrl = exports.normalizeId = exports._getFullPath = exports.getFullPath = exports.inlineRef = void 0;
    var util_1 = require_util();
    var equal = require_fast_deep_equal();
    var traverse = require_json_schema_traverse();
    var SIMPLE_INLINED = /* @__PURE__ */ new Set([
      "type",
      "format",
      "pattern",
      "maxLength",
      "minLength",
      "maxProperties",
      "minProperties",
      "maxItems",
      "minItems",
      "maximum",
      "minimum",
      "uniqueItems",
      "multipleOf",
      "required",
      "enum",
      "const"
    ]);
    function inlineRef(schema, limit = true) {
      if (typeof schema == "boolean")
        return true;
      if (limit === true)
        return !hasRef(schema);
      if (!limit)
        return false;
      return countKeys(schema) <= limit;
    }
    exports.inlineRef = inlineRef;
    var REF_KEYWORDS = /* @__PURE__ */ new Set([
      "$ref",
      "$recursiveRef",
      "$recursiveAnchor",
      "$dynamicRef",
      "$dynamicAnchor"
    ]);
    function hasRef(schema) {
      for (const key in schema) {
        if (REF_KEYWORDS.has(key))
          return true;
        const sch = schema[key];
        if (Array.isArray(sch) && sch.some(hasRef))
          return true;
        if (typeof sch == "object" && hasRef(sch))
          return true;
      }
      return false;
    }
    function countKeys(schema) {
      let count = 0;
      for (const key in schema) {
        if (key === "$ref")
          return Infinity;
        count++;
        if (SIMPLE_INLINED.has(key))
          continue;
        if (typeof schema[key] == "object") {
          (0, util_1.eachItem)(schema[key], (sch) => count += countKeys(sch));
        }
        if (count === Infinity)
          return Infinity;
      }
      return count;
    }
    function getFullPath(resolver, id = "", normalize) {
      if (normalize !== false)
        id = normalizeId(id);
      const p = resolver.parse(id);
      return _getFullPath(resolver, p);
    }
    exports.getFullPath = getFullPath;
    function _getFullPath(resolver, p) {
      const serialized = resolver.serialize(p);
      return serialized.split("#")[0] + "#";
    }
    exports._getFullPath = _getFullPath;
    var TRAILING_SLASH_HASH = /#\/?$/;
    function normalizeId(id) {
      return id ? id.replace(TRAILING_SLASH_HASH, "") : "";
    }
    exports.normalizeId = normalizeId;
    function resolveUrl(resolver, baseId, id) {
      id = normalizeId(id);
      return resolver.resolve(baseId, id);
    }
    exports.resolveUrl = resolveUrl;
    var ANCHOR = /^[a-z_][-a-z0-9._]*$/i;
    function getSchemaRefs(schema, baseId) {
      if (typeof schema == "boolean")
        return {};
      const { schemaId, uriResolver } = this.opts;
      const schId = normalizeId(schema[schemaId] || baseId);
      const baseIds = { "": schId };
      const pathPrefix = getFullPath(uriResolver, schId, false);
      const localRefs = {};
      const schemaRefs = /* @__PURE__ */ new Set();
      traverse(schema, { allKeys: true }, (sch, jsonPtr, _, parentJsonPtr) => {
        if (parentJsonPtr === void 0)
          return;
        const fullPath = pathPrefix + jsonPtr;
        let innerBaseId = baseIds[parentJsonPtr];
        if (typeof sch[schemaId] == "string")
          innerBaseId = addRef.call(this, sch[schemaId]);
        addAnchor.call(this, sch.$anchor);
        addAnchor.call(this, sch.$dynamicAnchor);
        baseIds[jsonPtr] = innerBaseId;
        function addRef(ref) {
          const _resolve = this.opts.uriResolver.resolve;
          ref = normalizeId(innerBaseId ? _resolve(innerBaseId, ref) : ref);
          if (schemaRefs.has(ref))
            throw ambiguos(ref);
          schemaRefs.add(ref);
          let schOrRef = this.refs[ref];
          if (typeof schOrRef == "string")
            schOrRef = this.refs[schOrRef];
          if (typeof schOrRef == "object") {
            checkAmbiguosRef(sch, schOrRef.schema, ref);
          } else if (ref !== normalizeId(fullPath)) {
            if (ref[0] === "#") {
              checkAmbiguosRef(sch, localRefs[ref], ref);
              localRefs[ref] = sch;
            } else {
              this.refs[ref] = fullPath;
            }
          }
          return ref;
        }
        function addAnchor(anchor) {
          if (typeof anchor == "string") {
            if (!ANCHOR.test(anchor))
              throw new Error(`invalid anchor "${anchor}"`);
            addRef.call(this, `#${anchor}`);
          }
        }
      });
      return localRefs;
      function checkAmbiguosRef(sch1, sch2, ref) {
        if (sch2 !== void 0 && !equal(sch1, sch2))
          throw ambiguos(ref);
      }
      function ambiguos(ref) {
        return new Error(`reference "${ref}" resolves to more than one schema`);
      }
    }
    exports.getSchemaRefs = getSchemaRefs;
  }
});

// node_modules/ajv/dist/compile/validate/index.js
var require_validate = __commonJS({
  "node_modules/ajv/dist/compile/validate/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getData = exports.KeywordCxt = exports.validateFunctionCode = void 0;
    var boolSchema_1 = require_boolSchema();
    var dataType_1 = require_dataType();
    var applicability_1 = require_applicability();
    var dataType_2 = require_dataType();
    var defaults_1 = require_defaults();
    var keyword_1 = require_keyword();
    var subschema_1 = require_subschema();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var errors_1 = require_errors();
    function validateFunctionCode(it) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          topSchemaObjCode(it);
          return;
        }
      }
      validateFunction(it, () => (0, boolSchema_1.topBoolOrEmptySchema)(it));
    }
    exports.validateFunctionCode = validateFunctionCode;
    function validateFunction({ gen, validateName, schema, schemaEnv, opts }, body) {
      if (opts.code.es5) {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${names_1.default.valCxt}`, schemaEnv.$async, () => {
          gen.code((0, codegen_1._)`"use strict"; ${funcSourceUrl(schema, opts)}`);
          destructureValCxtES5(gen, opts);
          gen.code(body);
        });
      } else {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${destructureValCxt(opts)}`, schemaEnv.$async, () => gen.code(funcSourceUrl(schema, opts)).code(body));
      }
    }
    function destructureValCxt(opts) {
      return (0, codegen_1._)`{${names_1.default.instancePath}="", ${names_1.default.parentData}, ${names_1.default.parentDataProperty}, ${names_1.default.rootData}=${names_1.default.data}${opts.dynamicRef ? (0, codegen_1._)`, ${names_1.default.dynamicAnchors}={}` : codegen_1.nil}}={}`;
    }
    function destructureValCxtES5(gen, opts) {
      gen.if(names_1.default.valCxt, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.instancePath}`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentData}`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentDataProperty}`);
        gen.var(names_1.default.rootData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.rootData}`);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.dynamicAnchors}`);
      }, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`""`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.rootData, names_1.default.data);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`{}`);
      });
    }
    function topSchemaObjCode(it) {
      const { schema, opts, gen } = it;
      validateFunction(it, () => {
        if (opts.$comment && schema.$comment)
          commentKeyword(it);
        checkNoDefault(it);
        gen.let(names_1.default.vErrors, null);
        gen.let(names_1.default.errors, 0);
        if (opts.unevaluated)
          resetEvaluated(it);
        typeAndKeywords(it);
        returnResults(it);
      });
      return;
    }
    function resetEvaluated(it) {
      const { gen, validateName } = it;
      it.evaluated = gen.const("evaluated", (0, codegen_1._)`${validateName}.evaluated`);
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicProps`, () => gen.assign((0, codegen_1._)`${it.evaluated}.props`, (0, codegen_1._)`undefined`));
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicItems`, () => gen.assign((0, codegen_1._)`${it.evaluated}.items`, (0, codegen_1._)`undefined`));
    }
    function funcSourceUrl(schema, opts) {
      const schId = typeof schema == "object" && schema[opts.schemaId];
      return schId && (opts.code.source || opts.code.process) ? (0, codegen_1._)`/*# sourceURL=${schId} */` : codegen_1.nil;
    }
    function subschemaCode(it, valid) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          subSchemaObjCode(it, valid);
          return;
        }
      }
      (0, boolSchema_1.boolOrEmptySchema)(it, valid);
    }
    function schemaCxtHasRules({ schema, self }) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (self.RULES.all[key])
          return true;
      return false;
    }
    function isSchemaObj(it) {
      return typeof it.schema != "boolean";
    }
    function subSchemaObjCode(it, valid) {
      const { schema, gen, opts } = it;
      if (opts.$comment && schema.$comment)
        commentKeyword(it);
      updateContext(it);
      checkAsyncSchema(it);
      const errsCount = gen.const("_errs", names_1.default.errors);
      typeAndKeywords(it, errsCount);
      gen.var(valid, (0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
    }
    function checkKeywords(it) {
      (0, util_1.checkUnknownRules)(it);
      checkRefsAndKeywords(it);
    }
    function typeAndKeywords(it, errsCount) {
      if (it.opts.jtd)
        return schemaKeywords(it, [], false, errsCount);
      const types = (0, dataType_1.getSchemaTypes)(it.schema);
      const checkedTypes = (0, dataType_1.coerceAndCheckDataType)(it, types);
      schemaKeywords(it, types, !checkedTypes, errsCount);
    }
    function checkRefsAndKeywords(it) {
      const { schema, errSchemaPath, opts, self } = it;
      if (schema.$ref && opts.ignoreKeywordsWithRef && (0, util_1.schemaHasRulesButRef)(schema, self.RULES)) {
        self.logger.warn(`$ref: keywords ignored in schema at path "${errSchemaPath}"`);
      }
    }
    function checkNoDefault(it) {
      const { schema, opts } = it;
      if (schema.default !== void 0 && opts.useDefaults && opts.strictSchema) {
        (0, util_1.checkStrictMode)(it, "default is ignored in the schema root");
      }
    }
    function updateContext(it) {
      const schId = it.schema[it.opts.schemaId];
      if (schId)
        it.baseId = (0, resolve_1.resolveUrl)(it.opts.uriResolver, it.baseId, schId);
    }
    function checkAsyncSchema(it) {
      if (it.schema.$async && !it.schemaEnv.$async)
        throw new Error("async schema in sync schema");
    }
    function commentKeyword({ gen, schemaEnv, schema, errSchemaPath, opts }) {
      const msg = schema.$comment;
      if (opts.$comment === true) {
        gen.code((0, codegen_1._)`${names_1.default.self}.logger.log(${msg})`);
      } else if (typeof opts.$comment == "function") {
        const schemaPath = (0, codegen_1.str)`${errSchemaPath}/$comment`;
        const rootName = gen.scopeValue("root", { ref: schemaEnv.root });
        gen.code((0, codegen_1._)`${names_1.default.self}.opts.$comment(${msg}, ${schemaPath}, ${rootName}.schema)`);
      }
    }
    function returnResults(it) {
      const { gen, schemaEnv, validateName, ValidationError, opts } = it;
      if (schemaEnv.$async) {
        gen.if((0, codegen_1._)`${names_1.default.errors} === 0`, () => gen.return(names_1.default.data), () => gen.throw((0, codegen_1._)`new ${ValidationError}(${names_1.default.vErrors})`));
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, names_1.default.vErrors);
        if (opts.unevaluated)
          assignEvaluated(it);
        gen.return((0, codegen_1._)`${names_1.default.errors} === 0`);
      }
    }
    function assignEvaluated({ gen, evaluated, props, items }) {
      if (props instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.props`, props);
      if (items instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.items`, items);
    }
    function schemaKeywords(it, types, typeErrors, errsCount) {
      const { gen, schema, data, allErrors, opts, self } = it;
      const { RULES } = self;
      if (schema.$ref && (opts.ignoreKeywordsWithRef || !(0, util_1.schemaHasRulesButRef)(schema, RULES))) {
        gen.block(() => keywordCode(it, "$ref", RULES.all.$ref.definition));
        return;
      }
      if (!opts.jtd)
        checkStrictTypes(it, types);
      gen.block(() => {
        for (const group of RULES.rules)
          groupKeywords(group);
        groupKeywords(RULES.post);
      });
      function groupKeywords(group) {
        if (!(0, applicability_1.shouldUseGroup)(schema, group))
          return;
        if (group.type) {
          gen.if((0, dataType_2.checkDataType)(group.type, data, opts.strictNumbers));
          iterateKeywords(it, group);
          if (types.length === 1 && types[0] === group.type && typeErrors) {
            gen.else();
            (0, dataType_2.reportTypeError)(it);
          }
          gen.endIf();
        } else {
          iterateKeywords(it, group);
        }
        if (!allErrors)
          gen.if((0, codegen_1._)`${names_1.default.errors} === ${errsCount || 0}`);
      }
    }
    function iterateKeywords(it, group) {
      const { gen, schema, opts: { useDefaults } } = it;
      if (useDefaults)
        (0, defaults_1.assignDefaults)(it, group.type);
      gen.block(() => {
        for (const rule of group.rules) {
          if ((0, applicability_1.shouldUseRule)(schema, rule)) {
            keywordCode(it, rule.keyword, rule.definition, group.type);
          }
        }
      });
    }
    function checkStrictTypes(it, types) {
      if (it.schemaEnv.meta || !it.opts.strictTypes)
        return;
      checkContextTypes(it, types);
      if (!it.opts.allowUnionTypes)
        checkMultipleTypes(it, types);
      checkKeywordTypes(it, it.dataTypes);
    }
    function checkContextTypes(it, types) {
      if (!types.length)
        return;
      if (!it.dataTypes.length) {
        it.dataTypes = types;
        return;
      }
      types.forEach((t) => {
        if (!includesType(it.dataTypes, t)) {
          strictTypesError(it, `type "${t}" not allowed by context "${it.dataTypes.join(",")}"`);
        }
      });
      narrowSchemaTypes(it, types);
    }
    function checkMultipleTypes(it, ts) {
      if (ts.length > 1 && !(ts.length === 2 && ts.includes("null"))) {
        strictTypesError(it, "use allowUnionTypes to allow union type keyword");
      }
    }
    function checkKeywordTypes(it, ts) {
      const rules = it.self.RULES.all;
      for (const keyword in rules) {
        const rule = rules[keyword];
        if (typeof rule == "object" && (0, applicability_1.shouldUseRule)(it.schema, rule)) {
          const { type } = rule.definition;
          if (type.length && !type.some((t) => hasApplicableType(ts, t))) {
            strictTypesError(it, `missing type "${type.join(",")}" for keyword "${keyword}"`);
          }
        }
      }
    }
    function hasApplicableType(schTs, kwdT) {
      return schTs.includes(kwdT) || kwdT === "number" && schTs.includes("integer");
    }
    function includesType(ts, t) {
      return ts.includes(t) || t === "integer" && ts.includes("number");
    }
    function narrowSchemaTypes(it, withTypes) {
      const ts = [];
      for (const t of it.dataTypes) {
        if (includesType(withTypes, t))
          ts.push(t);
        else if (withTypes.includes("integer") && t === "number")
          ts.push("integer");
      }
      it.dataTypes = ts;
    }
    function strictTypesError(it, msg) {
      const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
      msg += ` at "${schemaPath}" (strictTypes)`;
      (0, util_1.checkStrictMode)(it, msg, it.opts.strictTypes);
    }
    var KeywordCxt = class {
      constructor(it, def, keyword) {
        (0, keyword_1.validateKeywordUsage)(it, def, keyword);
        this.gen = it.gen;
        this.allErrors = it.allErrors;
        this.keyword = keyword;
        this.data = it.data;
        this.schema = it.schema[keyword];
        this.$data = def.$data && it.opts.$data && this.schema && this.schema.$data;
        this.schemaValue = (0, util_1.schemaRefOrVal)(it, this.schema, keyword, this.$data);
        this.schemaType = def.schemaType;
        this.parentSchema = it.schema;
        this.params = {};
        this.it = it;
        this.def = def;
        if (this.$data) {
          this.schemaCode = it.gen.const("vSchema", getData(this.$data, it));
        } else {
          this.schemaCode = this.schemaValue;
          if (!(0, keyword_1.validSchemaType)(this.schema, def.schemaType, def.allowUndefined)) {
            throw new Error(`${keyword} value must be ${JSON.stringify(def.schemaType)}`);
          }
        }
        if ("code" in def ? def.trackErrors : def.errors !== false) {
          this.errsCount = it.gen.const("_errs", names_1.default.errors);
        }
      }
      result(condition, successAction, failAction) {
        this.failResult((0, codegen_1.not)(condition), successAction, failAction);
      }
      failResult(condition, successAction, failAction) {
        this.gen.if(condition);
        if (failAction)
          failAction();
        else
          this.error();
        if (successAction) {
          this.gen.else();
          successAction();
          if (this.allErrors)
            this.gen.endIf();
        } else {
          if (this.allErrors)
            this.gen.endIf();
          else
            this.gen.else();
        }
      }
      pass(condition, failAction) {
        this.failResult((0, codegen_1.not)(condition), void 0, failAction);
      }
      fail(condition) {
        if (condition === void 0) {
          this.error();
          if (!this.allErrors)
            this.gen.if(false);
          return;
        }
        this.gen.if(condition);
        this.error();
        if (this.allErrors)
          this.gen.endIf();
        else
          this.gen.else();
      }
      fail$data(condition) {
        if (!this.$data)
          return this.fail(condition);
        const { schemaCode } = this;
        this.fail((0, codegen_1._)`${schemaCode} !== undefined && (${(0, codegen_1.or)(this.invalid$data(), condition)})`);
      }
      error(append, errorParams, errorPaths) {
        if (errorParams) {
          this.setParams(errorParams);
          this._error(append, errorPaths);
          this.setParams({});
          return;
        }
        this._error(append, errorPaths);
      }
      _error(append, errorPaths) {
        ;
        (append ? errors_1.reportExtraError : errors_1.reportError)(this, this.def.error, errorPaths);
      }
      $dataError() {
        (0, errors_1.reportError)(this, this.def.$dataError || errors_1.keyword$DataError);
      }
      reset() {
        if (this.errsCount === void 0)
          throw new Error('add "trackErrors" to keyword definition');
        (0, errors_1.resetErrorsCount)(this.gen, this.errsCount);
      }
      ok(cond) {
        if (!this.allErrors)
          this.gen.if(cond);
      }
      setParams(obj, assign) {
        if (assign)
          Object.assign(this.params, obj);
        else
          this.params = obj;
      }
      block$data(valid, codeBlock, $dataValid = codegen_1.nil) {
        this.gen.block(() => {
          this.check$data(valid, $dataValid);
          codeBlock();
        });
      }
      check$data(valid = codegen_1.nil, $dataValid = codegen_1.nil) {
        if (!this.$data)
          return;
        const { gen, schemaCode, schemaType, def } = this;
        gen.if((0, codegen_1.or)((0, codegen_1._)`${schemaCode} === undefined`, $dataValid));
        if (valid !== codegen_1.nil)
          gen.assign(valid, true);
        if (schemaType.length || def.validateSchema) {
          gen.elseIf(this.invalid$data());
          this.$dataError();
          if (valid !== codegen_1.nil)
            gen.assign(valid, false);
        }
        gen.else();
      }
      invalid$data() {
        const { gen, schemaCode, schemaType, def, it } = this;
        return (0, codegen_1.or)(wrong$DataType(), invalid$DataSchema());
        function wrong$DataType() {
          if (schemaType.length) {
            if (!(schemaCode instanceof codegen_1.Name))
              throw new Error("ajv implementation error");
            const st = Array.isArray(schemaType) ? schemaType : [schemaType];
            return (0, codegen_1._)`${(0, dataType_2.checkDataTypes)(st, schemaCode, it.opts.strictNumbers, dataType_2.DataType.Wrong)}`;
          }
          return codegen_1.nil;
        }
        function invalid$DataSchema() {
          if (def.validateSchema) {
            const validateSchemaRef = gen.scopeValue("validate$data", { ref: def.validateSchema });
            return (0, codegen_1._)`!${validateSchemaRef}(${schemaCode})`;
          }
          return codegen_1.nil;
        }
      }
      subschema(appl, valid) {
        const subschema = (0, subschema_1.getSubschema)(this.it, appl);
        (0, subschema_1.extendSubschemaData)(subschema, this.it, appl);
        (0, subschema_1.extendSubschemaMode)(subschema, appl);
        const nextContext = { ...this.it, ...subschema, items: void 0, props: void 0 };
        subschemaCode(nextContext, valid);
        return nextContext;
      }
      mergeEvaluated(schemaCxt, toName) {
        const { it, gen } = this;
        if (!it.opts.unevaluated)
          return;
        if (it.props !== true && schemaCxt.props !== void 0) {
          it.props = util_1.mergeEvaluated.props(gen, schemaCxt.props, it.props, toName);
        }
        if (it.items !== true && schemaCxt.items !== void 0) {
          it.items = util_1.mergeEvaluated.items(gen, schemaCxt.items, it.items, toName);
        }
      }
      mergeValidEvaluated(schemaCxt, valid) {
        const { it, gen } = this;
        if (it.opts.unevaluated && (it.props !== true || it.items !== true)) {
          gen.if(valid, () => this.mergeEvaluated(schemaCxt, codegen_1.Name));
          return true;
        }
      }
    };
    exports.KeywordCxt = KeywordCxt;
    function keywordCode(it, keyword, def, ruleType) {
      const cxt = new KeywordCxt(it, def, keyword);
      if ("code" in def) {
        def.code(cxt, ruleType);
      } else if (cxt.$data && def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      } else if ("macro" in def) {
        (0, keyword_1.macroKeywordCode)(cxt, def);
      } else if (def.compile || def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      }
    }
    var JSON_POINTER = /^\/(?:[^~]|~0|~1)*$/;
    var RELATIVE_JSON_POINTER = /^([0-9]+)(#|\/(?:[^~]|~0|~1)*)?$/;
    function getData($data, { dataLevel, dataNames, dataPathArr }) {
      let jsonPointer;
      let data;
      if ($data === "")
        return names_1.default.rootData;
      if ($data[0] === "/") {
        if (!JSON_POINTER.test($data))
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        jsonPointer = $data;
        data = names_1.default.rootData;
      } else {
        const matches = RELATIVE_JSON_POINTER.exec($data);
        if (!matches)
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        const up = +matches[1];
        jsonPointer = matches[2];
        if (jsonPointer === "#") {
          if (up >= dataLevel)
            throw new Error(errorMsg("property/index", up));
          return dataPathArr[dataLevel - up];
        }
        if (up > dataLevel)
          throw new Error(errorMsg("data", up));
        data = dataNames[dataLevel - up];
        if (!jsonPointer)
          return data;
      }
      let expr = data;
      const segments = jsonPointer.split("/");
      for (const segment of segments) {
        if (segment) {
          data = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)((0, util_1.unescapeJsonPointer)(segment))}`;
          expr = (0, codegen_1._)`${expr} && ${data}`;
        }
      }
      return expr;
      function errorMsg(pointerType, up) {
        return `Cannot access ${pointerType} ${up} levels up, current level is ${dataLevel}`;
      }
    }
    exports.getData = getData;
  }
});

// node_modules/ajv/dist/runtime/validation_error.js
var require_validation_error = __commonJS({
  "node_modules/ajv/dist/runtime/validation_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var ValidationError = class extends Error {
      constructor(errors) {
        super("validation failed");
        this.errors = errors;
        this.ajv = this.validation = true;
      }
    };
    exports.default = ValidationError;
  }
});

// node_modules/ajv/dist/compile/ref_error.js
var require_ref_error = __commonJS({
  "node_modules/ajv/dist/compile/ref_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var resolve_1 = require_resolve();
    var MissingRefError = class extends Error {
      constructor(resolver, baseId, ref, msg) {
        super(msg || `can't resolve reference ${ref} from id ${baseId}`);
        this.missingRef = (0, resolve_1.resolveUrl)(resolver, baseId, ref);
        this.missingSchema = (0, resolve_1.normalizeId)((0, resolve_1.getFullPath)(resolver, this.missingRef));
      }
    };
    exports.default = MissingRefError;
  }
});

// node_modules/ajv/dist/compile/index.js
var require_compile = __commonJS({
  "node_modules/ajv/dist/compile/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.resolveSchema = exports.getCompilingSchema = exports.resolveRef = exports.compileSchema = exports.SchemaEnv = void 0;
    var codegen_1 = require_codegen();
    var validation_error_1 = require_validation_error();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var validate_1 = require_validate();
    var SchemaEnv = class {
      constructor(env) {
        var _a;
        this.refs = {};
        this.dynamicAnchors = {};
        let schema;
        if (typeof env.schema == "object")
          schema = env.schema;
        this.schema = env.schema;
        this.schemaId = env.schemaId;
        this.root = env.root || this;
        this.baseId = (_a = env.baseId) !== null && _a !== void 0 ? _a : (0, resolve_1.normalizeId)(schema === null || schema === void 0 ? void 0 : schema[env.schemaId || "$id"]);
        this.schemaPath = env.schemaPath;
        this.localRefs = env.localRefs;
        this.meta = env.meta;
        this.$async = schema === null || schema === void 0 ? void 0 : schema.$async;
        this.refs = {};
      }
    };
    exports.SchemaEnv = SchemaEnv;
    function compileSchema(sch) {
      const _sch = getCompilingSchema.call(this, sch);
      if (_sch)
        return _sch;
      const rootId = (0, resolve_1.getFullPath)(this.opts.uriResolver, sch.root.baseId);
      const { es5, lines } = this.opts.code;
      const { ownProperties } = this.opts;
      const gen = new codegen_1.CodeGen(this.scope, { es5, lines, ownProperties });
      let _ValidationError;
      if (sch.$async) {
        _ValidationError = gen.scopeValue("Error", {
          ref: validation_error_1.default,
          code: (0, codegen_1._)`require("ajv/dist/runtime/validation_error").default`
        });
      }
      const validateName = gen.scopeName("validate");
      sch.validateName = validateName;
      const schemaCxt = {
        gen,
        allErrors: this.opts.allErrors,
        data: names_1.default.data,
        parentData: names_1.default.parentData,
        parentDataProperty: names_1.default.parentDataProperty,
        dataNames: [names_1.default.data],
        dataPathArr: [codegen_1.nil],
        // TODO can its length be used as dataLevel if nil is removed?
        dataLevel: 0,
        dataTypes: [],
        definedProperties: /* @__PURE__ */ new Set(),
        topSchemaRef: gen.scopeValue("schema", this.opts.code.source === true ? { ref: sch.schema, code: (0, codegen_1.stringify)(sch.schema) } : { ref: sch.schema }),
        validateName,
        ValidationError: _ValidationError,
        schema: sch.schema,
        schemaEnv: sch,
        rootId,
        baseId: sch.baseId || rootId,
        schemaPath: codegen_1.nil,
        errSchemaPath: sch.schemaPath || (this.opts.jtd ? "" : "#"),
        errorPath: (0, codegen_1._)`""`,
        opts: this.opts,
        self: this
      };
      let sourceCode;
      try {
        this._compilations.add(sch);
        (0, validate_1.validateFunctionCode)(schemaCxt);
        gen.optimize(this.opts.code.optimize);
        const validateCode = gen.toString();
        sourceCode = `${gen.scopeRefs(names_1.default.scope)}return ${validateCode}`;
        if (this.opts.code.process)
          sourceCode = this.opts.code.process(sourceCode, sch);
        const makeValidate = new Function(`${names_1.default.self}`, `${names_1.default.scope}`, sourceCode);
        const validate = makeValidate(this, this.scope.get());
        this.scope.value(validateName, { ref: validate });
        validate.errors = null;
        validate.schema = sch.schema;
        validate.schemaEnv = sch;
        if (sch.$async)
          validate.$async = true;
        if (this.opts.code.source === true) {
          validate.source = { validateName, validateCode, scopeValues: gen._values };
        }
        if (this.opts.unevaluated) {
          const { props, items } = schemaCxt;
          validate.evaluated = {
            props: props instanceof codegen_1.Name ? void 0 : props,
            items: items instanceof codegen_1.Name ? void 0 : items,
            dynamicProps: props instanceof codegen_1.Name,
            dynamicItems: items instanceof codegen_1.Name
          };
          if (validate.source)
            validate.source.evaluated = (0, codegen_1.stringify)(validate.evaluated);
        }
        sch.validate = validate;
        return sch;
      } catch (e) {
        delete sch.validate;
        delete sch.validateName;
        if (sourceCode)
          this.logger.error("Error compiling schema, function code:", sourceCode);
        throw e;
      } finally {
        this._compilations.delete(sch);
      }
    }
    exports.compileSchema = compileSchema;
    function resolveRef(root, baseId, ref) {
      var _a;
      ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, ref);
      const schOrFunc = root.refs[ref];
      if (schOrFunc)
        return schOrFunc;
      let _sch = resolve.call(this, root, ref);
      if (_sch === void 0) {
        const schema = (_a = root.localRefs) === null || _a === void 0 ? void 0 : _a[ref];
        const { schemaId } = this.opts;
        if (schema)
          _sch = new SchemaEnv({ schema, schemaId, root, baseId });
      }
      if (_sch === void 0)
        return;
      return root.refs[ref] = inlineOrCompile.call(this, _sch);
    }
    exports.resolveRef = resolveRef;
    function inlineOrCompile(sch) {
      if ((0, resolve_1.inlineRef)(sch.schema, this.opts.inlineRefs))
        return sch.schema;
      return sch.validate ? sch : compileSchema.call(this, sch);
    }
    function getCompilingSchema(schEnv) {
      for (const sch of this._compilations) {
        if (sameSchemaEnv(sch, schEnv))
          return sch;
      }
    }
    exports.getCompilingSchema = getCompilingSchema;
    function sameSchemaEnv(s1, s2) {
      return s1.schema === s2.schema && s1.root === s2.root && s1.baseId === s2.baseId;
    }
    function resolve(root, ref) {
      let sch;
      while (typeof (sch = this.refs[ref]) == "string")
        ref = sch;
      return sch || this.schemas[ref] || resolveSchema.call(this, root, ref);
    }
    function resolveSchema(root, ref) {
      const p = this.opts.uriResolver.parse(ref);
      const refPath = (0, resolve_1._getFullPath)(this.opts.uriResolver, p);
      let baseId = (0, resolve_1.getFullPath)(this.opts.uriResolver, root.baseId, void 0);
      if (Object.keys(root.schema).length > 0 && refPath === baseId) {
        return getJsonPointer.call(this, p, root);
      }
      const id = (0, resolve_1.normalizeId)(refPath);
      const schOrRef = this.refs[id] || this.schemas[id];
      if (typeof schOrRef == "string") {
        const sch = resolveSchema.call(this, root, schOrRef);
        if (typeof (sch === null || sch === void 0 ? void 0 : sch.schema) !== "object")
          return;
        return getJsonPointer.call(this, p, sch);
      }
      if (typeof (schOrRef === null || schOrRef === void 0 ? void 0 : schOrRef.schema) !== "object")
        return;
      if (!schOrRef.validate)
        compileSchema.call(this, schOrRef);
      if (id === (0, resolve_1.normalizeId)(ref)) {
        const { schema } = schOrRef;
        const { schemaId } = this.opts;
        const schId = schema[schemaId];
        if (schId)
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        return new SchemaEnv({ schema, schemaId, root, baseId });
      }
      return getJsonPointer.call(this, p, schOrRef);
    }
    exports.resolveSchema = resolveSchema;
    var PREVENT_SCOPE_CHANGE = /* @__PURE__ */ new Set([
      "properties",
      "patternProperties",
      "enum",
      "dependencies",
      "definitions"
    ]);
    function getJsonPointer(parsedRef, { baseId, schema, root }) {
      var _a;
      if (((_a = parsedRef.fragment) === null || _a === void 0 ? void 0 : _a[0]) !== "/")
        return;
      for (const part of parsedRef.fragment.slice(1).split("/")) {
        if (typeof schema === "boolean")
          return;
        const partSchema = schema[(0, util_1.unescapeFragment)(part)];
        if (partSchema === void 0)
          return;
        schema = partSchema;
        const schId = typeof schema === "object" && schema[this.opts.schemaId];
        if (!PREVENT_SCOPE_CHANGE.has(part) && schId) {
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        }
      }
      let env;
      if (typeof schema != "boolean" && schema.$ref && !(0, util_1.schemaHasRulesButRef)(schema, this.RULES)) {
        const $ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schema.$ref);
        env = resolveSchema.call(this, root, $ref);
      }
      const { schemaId } = this.opts;
      env = env || new SchemaEnv({ schema, schemaId, root, baseId });
      if (env.schema !== env.root.schema)
        return env;
      return void 0;
    }
  }
});

// node_modules/ajv/dist/refs/data.json
var require_data = __commonJS({
  "node_modules/ajv/dist/refs/data.json"(exports, module) {
    module.exports = {
      $id: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#",
      description: "Meta-schema for $data reference (JSON AnySchema extension proposal)",
      type: "object",
      required: ["$data"],
      properties: {
        $data: {
          type: "string",
          anyOf: [{ format: "relative-json-pointer" }, { format: "json-pointer" }]
        }
      },
      additionalProperties: false
    };
  }
});

// node_modules/fast-uri/lib/utils.js
var require_utils = __commonJS({
  "node_modules/fast-uri/lib/utils.js"(exports, module) {
    "use strict";
    var isUUID = RegExp.prototype.test.bind(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu);
    var isIPv4 = RegExp.prototype.test.bind(/^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/u);
    var isPort = RegExp.prototype.test.bind(/^\d*$/u);
    var isHexPair = RegExp.prototype.test.bind(/^[\da-f]{2}$/iu);
    var isUnreserved = RegExp.prototype.test.bind(/^[\da-z\-._~]$/iu);
    var isPathCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/]$/u);
    var isQueryFragmentCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/?]$/u);
    var isUserinfoCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:]$/u);
    var BYTE_HEX = new Array(256);
    {
      const HEX_DIGITS = "0123456789ABCDEF";
      for (let i = 0; i < 256; i++) {
        BYTE_HEX[i] = "%" + HEX_DIGITS[i >> 4] + HEX_DIGITS[i & 15];
      }
    }
    function percentEncodeNonAscii(cp) {
      if (cp < 2048) {
        return BYTE_HEX[192 | cp >> 6] + BYTE_HEX[128 | cp & 63];
      }
      if (cp < 65536) {
        return BYTE_HEX[224 | cp >> 12] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
      }
      return BYTE_HEX[240 | cp >> 18] + BYTE_HEX[128 | cp >> 12 & 63] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
    }
    function stringArrayToHexStripped(input) {
      let acc = "";
      let code = 0;
      let i = 0;
      for (i = 0; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (code === 48) {
          continue;
        }
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
        break;
      }
      for (i += 1; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
      }
      return acc;
    }
    var isHextet = RegExp.prototype.test.bind(/^[\dA-Fa-f]{1,4}$/);
    var isIPvFuture = RegExp.prototype.test.bind(/^[vV][\dA-Fa-f]+\.[A-Za-z\d\-._~!$&'()*+,;=:]+$/);
    var isZoneCharacter = RegExp.prototype.test.bind(/^[A-Za-z\d\-._~]$/);
    var nonSimpleDomain = RegExp.prototype.test.bind(/[^!"$&'()*+,\-.;=_`a-z{}~]/u);
    function isZoneIdentifier(zone) {
      if (zone.length === 0) return false;
      for (let i = 0; i < zone.length; i++) {
        if (isZoneCharacter(zone[i])) continue;
        if (zone[i] === "%" && i + 2 < zone.length && isHexPair(zone.slice(i + 1, i + 3))) {
          i += 2;
          continue;
        }
        return false;
      }
      return true;
    }
    function compressIPv6ZeroRun(hextets) {
      let bestStart = -1;
      let bestLength = 0;
      let runStart = -1;
      let runLength = 0;
      for (let i = 0; i < hextets.length; i++) {
        if (hextets[i] === "0") {
          if (runStart === -1) runStart = i;
          runLength++;
          if (runLength > bestLength) {
            bestLength = runLength;
            bestStart = runStart;
          }
        } else {
          runStart = -1;
          runLength = 0;
        }
      }
      if (bestLength < 2) return hextets.join(":");
      const head = hextets.slice(0, bestStart).join(":");
      const tail = hextets.slice(bestStart + bestLength).join(":");
      return head + "::" + tail;
    }
    function normalizeIPv6Address(input) {
      const compression = input.indexOf("::");
      if (compression !== -1 && input.indexOf("::", compression + 1) !== -1) return void 0;
      const left = compression === -1 ? input.split(":") : input.slice(0, compression).split(":");
      const right = compression === -1 ? [] : input.slice(compression + 2).split(":");
      if (compression !== -1) {
        if (left.length === 1 && left[0] === "") left.length = 0;
        if (right.length === 1 && right[0] === "") right.length = 0;
      }
      const parts = left.concat(right);
      let hextetCount = 0;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (part === "") return void 0;
        if (part.indexOf(".") !== -1) {
          if (i !== parts.length - 1 || compression !== -1 && right.length === 0 || !isIPv4(part)) return void 0;
          hextetCount += 2;
          continue;
        }
        if (!isHextet(part)) return void 0;
        parts[i] = parseInt(part, 16).toString(16);
        hextetCount++;
      }
      if (compression === -1) {
        if (hextetCount !== 8) return void 0;
        return compressIPv6ZeroRun(parts);
      }
      if (hextetCount >= 8) return void 0;
      const expanded = parts.slice(0, left.length);
      for (let i = hextetCount; i < 8; i++) expanded.push("0");
      for (let i = left.length; i < parts.length; i++) expanded.push(parts[i]);
      return compressIPv6ZeroRun(expanded);
    }
    function normalizeIPv6(host) {
      const bracketed = host[0] === "[" && host[host.length - 1] === "]";
      const hasBracket = host[0] === "[" || host[host.length - 1] === "]";
      if (hasBracket && !bracketed) return { host, isIPV6: false, error: true };
      let input = bracketed ? host.slice(1, -1) : host;
      if (bracketed && isIPvFuture(input)) {
        input = input.toLowerCase();
        return { host: `[${input}]`, escapedHost: input, isIPV6: false, isIPVFuture: true };
      }
      if (findToken(input, ":") < 2) {
        return { host, isIPV6: false, error: bracketed };
      }
      let zoneIdentifier = "";
      const zoneSeparator = input.indexOf("%");
      if (zoneSeparator !== -1) {
        const separatorLength = input.slice(zoneSeparator, zoneSeparator + 3).toLowerCase() === "%25" ? 3 : 1;
        zoneIdentifier = input.slice(zoneSeparator + separatorLength);
        if (!isZoneIdentifier(zoneIdentifier)) return { host, isIPV6: false, error: true };
        input = input.slice(0, zoneSeparator);
      }
      const address = normalizeIPv6Address(input);
      if (address === void 0) return { host, isIPV6: false, error: true };
      return {
        host: address + (zoneIdentifier ? "%" + zoneIdentifier : ""),
        escapedHost: address + (zoneIdentifier ? "%25" + zoneIdentifier : ""),
        isIPV6: true
      };
    }
    function findToken(str, token) {
      let ind = 0;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === token) ind++;
      }
      return ind;
    }
    function removeDotSegments(path9) {
      let input = path9;
      const output = [];
      let nextSlash = -1;
      let len = 0;
      while (len = input.length) {
        if (len === 1) {
          if (input === ".") {
            break;
          } else if (input === "/") {
            output.push("/");
            break;
          } else {
            output.push(input);
            break;
          }
        } else if (len === 2) {
          if (input[0] === ".") {
            if (input[1] === ".") {
              break;
            } else if (input[1] === "/") {
              input = input.slice(2);
              continue;
            }
          } else if (input[0] === "/") {
            if (input[1] === "." || input[1] === "/") {
              output.push("/");
              break;
            }
          }
        } else if (len === 3) {
          if (input === "/..") {
            if (output.length !== 0) {
              output.pop();
            }
            output.push("/");
            break;
          }
        }
        if (input[0] === ".") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(3);
              continue;
            }
          } else if (input[1] === "/") {
            input = input.slice(2);
            continue;
          }
        } else if (input[0] === "/") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(2);
              continue;
            } else if (input[2] === ".") {
              if (input[3] === "/") {
                input = input.slice(3);
                if (output.length !== 0) {
                  output.pop();
                }
                continue;
              }
            }
          }
        }
        if ((nextSlash = input.indexOf("/", 1)) === -1) {
          output.push(input);
          break;
        } else {
          output.push(input.slice(0, nextSlash));
          input = input.slice(nextSlash);
        }
      }
      return output.join("");
    }
    function removeDotSegmentsRelative(path9) {
      if (path9 === "" || path9[0] === "/") {
        return removeDotSegments(path9);
      }
      const segments = path9.split("/");
      const last = segments.length - 1;
      const output = [];
      let trailingDirectory = false;
      for (let i = 0; i <= last; i++) {
        const segment = segments[i];
        if (segment === "." || segment === "..") {
          if (segment === "..") {
            if (output.length !== 0 && output[output.length - 1] !== "..") {
              output.pop();
            } else {
              output.push("..");
            }
          }
          trailingDirectory = i === last;
        } else {
          output.push(segment);
        }
      }
      if (trailingDirectory && output[output.length - 1] !== "..") {
        output.push("");
      }
      if (output.length === 0 || output[0] === "" || output[0].includes(":")) {
        output.unshift(".");
      }
      return output.join("/");
    }
    var HOST_DELIMS = { "@": "%40", "/": "%2F", "?": "%3F", "#": "%23", ":": "%3A" };
    var HOST_DELIM_RE = /[@/?#:]/g;
    var HOST_DELIM_NO_COLON_RE = /[@/?#]/g;
    function reescapeHostDelimiters(host, isIP) {
      const re = isIP ? HOST_DELIM_NO_COLON_RE : HOST_DELIM_RE;
      re.lastIndex = 0;
      return host.replace(re, (ch) => HOST_DELIMS[ch]);
    }
    function normalizePercentEncoding(input, decodeUnreserved = false) {
      if (input.indexOf("%") === -1) {
        return input;
      }
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decodeUnreserved && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        output += input[i];
      }
      return output;
    }
    function normalizePathEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decoded !== "." && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isPathCharacter(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += isEscapeSafe(code) ? ch : BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function serializePathEncoding(input, pathNoScheme = false) {
      let output = "";
      let firstSegment = pathNoScheme && input[0] !== "/";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        if (ch === "/") {
          firstSegment = false;
        }
        if (isPathCharacter(ch) && (ch !== ":" || !firstSegment)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function encodeComponent(input, isAllowed) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        if (isAllowed(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function encodeUserinfo(input) {
      return encodeComponent(input, isUserinfoCharacter);
    }
    function encodeQuery(input) {
      return encodeComponent(input, isQueryFragmentCharacter);
    }
    function encodeFragment(input) {
      return encodeComponent(input, isQueryFragmentCharacter);
    }
    function isEscapeSafe(cp) {
      return cp >= 48 && cp <= 57 || cp >= 65 && cp <= 90 || cp >= 97 && cp <= 122 || cp === 42 || cp === 43 || cp === 45 || cp === 46 || cp === 47 || cp === 64 || cp === 95;
    }
    function normalizeQueryFragmentEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isQueryFragmentCharacter(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += isEscapeSafe(code) ? ch : BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function escapePreservingEscapes(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        output += escape(input[i]);
      }
      return output;
    }
    function recomposeAuthority(component) {
      const uriTokens = [];
      if (component.userinfo !== void 0) {
        uriTokens.push(encodeUserinfo(component.userinfo));
        uriTokens.push("@");
      }
      if (component.host !== void 0) {
        let host = component.host;
        if (!isIPv4(host)) {
          let ipV6res = normalizeIPv6(host);
          if (ipV6res.isIPV6 !== true && ipV6res.isIPVFuture !== true) {
            host = normalizePercentEncoding(host, true);
            ipV6res = normalizeIPv6(host);
          }
          if (ipV6res.isIPV6 === true || ipV6res.isIPVFuture === true) {
            host = `[${ipV6res.escapedHost}]`;
          } else {
            host = reescapeHostDelimiters(host, false);
          }
        }
        uriTokens.push(host);
      }
      if (typeof component.port === "number" || typeof component.port === "string") {
        const port = String(component.port);
        if (!isPort(port)) {
          throw new TypeError("URI port is malformed.");
        }
        uriTokens.push(":");
        uriTokens.push(port);
      }
      return uriTokens.length ? uriTokens.join("") : void 0;
    }
    module.exports = {
      nonSimpleDomain,
      recomposeAuthority,
      reescapeHostDelimiters,
      normalizePercentEncoding,
      normalizePathEncoding,
      serializePathEncoding,
      normalizeQueryFragmentEncoding,
      encodeUserinfo,
      encodeQuery,
      encodeFragment,
      escapePreservingEscapes,
      removeDotSegments,
      removeDotSegmentsRelative,
      isIPv4,
      isUUID,
      normalizeIPv6,
      stringArrayToHexStripped
    };
  }
});

// node_modules/fast-uri/lib/schemes.js
var require_schemes = __commonJS({
  "node_modules/fast-uri/lib/schemes.js"(exports, module) {
    "use strict";
    var { isUUID } = require_utils();
    var URN_REG = /^([\da-z][\d\-a-z]{0,31}):((?:[\w!$'()*+,\-./:;=@]|%[\da-f]{2})+)$/iu;
    var supportedSchemeNames = (
      /** @type {const} */
      [
        "http",
        "https",
        "ws",
        "wss",
        "urn",
        "urn:uuid"
      ]
    );
    function isValidSchemeName(name) {
      return supportedSchemeNames.indexOf(
        /** @type {*} */
        name
      ) !== -1;
    }
    function wsIsSecure(wsComponent) {
      if (wsComponent.secure === true) {
        return true;
      } else if (wsComponent.secure === false) {
        return false;
      } else if (wsComponent.scheme) {
        return wsComponent.scheme.length === 3 && (wsComponent.scheme[0] === "w" || wsComponent.scheme[0] === "W") && (wsComponent.scheme[1] === "s" || wsComponent.scheme[1] === "S") && (wsComponent.scheme[2] === "s" || wsComponent.scheme[2] === "S");
      } else {
        return false;
      }
    }
    function httpParse(component) {
      if (!component.host) {
        component.error = component.error || "HTTP URIs must have a host.";
      }
      return component;
    }
    function httpSerialize(component) {
      const secure = String(component.scheme).toLowerCase() === "https";
      if (component.port === (secure ? 443 : 80) || component.port === "") {
        component.port = void 0;
      }
      if (!component.path) {
        component.path = "/";
      }
      return component;
    }
    function wsParse(wsComponent) {
      wsComponent.secure = wsIsSecure(wsComponent);
      wsComponent.resourceName = (wsComponent.path || "/") + (wsComponent.query ? "?" + wsComponent.query : "");
      wsComponent.path = void 0;
      wsComponent.query = void 0;
      return wsComponent;
    }
    function wsSerialize(wsComponent) {
      if (wsComponent.port === (wsIsSecure(wsComponent) ? 443 : 80) || wsComponent.port === "") {
        wsComponent.port = void 0;
      }
      if (typeof wsComponent.secure === "boolean") {
        wsComponent.scheme = wsComponent.secure ? "wss" : "ws";
        wsComponent.secure = void 0;
      }
      if (wsComponent.resourceName) {
        const queryIndex = wsComponent.resourceName.indexOf("?");
        const path9 = queryIndex === -1 ? wsComponent.resourceName : wsComponent.resourceName.slice(0, queryIndex);
        wsComponent.path = path9 && path9 !== "/" ? path9 : void 0;
        wsComponent.query = queryIndex === -1 ? void 0 : wsComponent.resourceName.slice(queryIndex + 1);
        wsComponent.resourceName = void 0;
      }
      wsComponent.fragment = void 0;
      return wsComponent;
    }
    function urnParse(urnComponent, options) {
      if (!urnComponent.path) {
        urnComponent.error = "URN can not be parsed";
        return urnComponent;
      }
      const matches = urnComponent.path.match(URN_REG);
      if (matches && matches[0] === urnComponent.path) {
        const scheme = options.scheme || urnComponent.scheme || "urn";
        urnComponent.nid = matches[1].toLowerCase();
        urnComponent.nss = matches[2];
        const urnScheme = `${scheme}:${options.nid || urnComponent.nid}`;
        const schemeHandler = getSchemeHandler(urnScheme);
        urnComponent.path = void 0;
        if (schemeHandler) {
          urnComponent = schemeHandler.parse(urnComponent, options);
        }
      } else {
        urnComponent.error = urnComponent.error || "URN can not be parsed.";
      }
      return urnComponent;
    }
    function urnSerialize(urnComponent, options) {
      if (urnComponent.nid === void 0) {
        throw new Error("URN without nid cannot be serialized");
      }
      const scheme = options.scheme || urnComponent.scheme || "urn";
      const nid = urnComponent.nid.toLowerCase();
      const urnScheme = `${scheme}:${options.nid || nid}`;
      const schemeHandler = getSchemeHandler(urnScheme);
      if (schemeHandler) {
        urnComponent = schemeHandler.serialize(urnComponent, options);
      }
      const uriComponent = urnComponent;
      const nss = urnComponent.nss;
      uriComponent.path = `${nid || options.nid}:${nss}`;
      options.skipEscape = true;
      return uriComponent;
    }
    function urnuuidParse(urnComponent, options) {
      const uuidComponent = urnComponent;
      uuidComponent.uuid = uuidComponent.nss;
      uuidComponent.nss = void 0;
      if (!options.tolerant && (!uuidComponent.uuid || !isUUID(uuidComponent.uuid))) {
        uuidComponent.error = uuidComponent.error || "UUID is not valid.";
      }
      return uuidComponent;
    }
    function urnuuidSerialize(uuidComponent) {
      const urnComponent = uuidComponent;
      urnComponent.nss = (uuidComponent.uuid || "").toLowerCase();
      return urnComponent;
    }
    var http = (
      /** @type {SchemeHandler} */
      {
        scheme: "http",
        domainHost: true,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var https = (
      /** @type {SchemeHandler} */
      {
        scheme: "https",
        domainHost: http.domainHost,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var ws = (
      /** @type {SchemeHandler} */
      {
        scheme: "ws",
        domainHost: true,
        parse: wsParse,
        serialize: wsSerialize
      }
    );
    var wss = (
      /** @type {SchemeHandler} */
      {
        scheme: "wss",
        domainHost: ws.domainHost,
        parse: ws.parse,
        serialize: ws.serialize
      }
    );
    var urn = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn",
        parse: urnParse,
        serialize: urnSerialize,
        skipNormalize: true
      }
    );
    var urnuuid = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn:uuid",
        parse: urnuuidParse,
        serialize: urnuuidSerialize,
        skipNormalize: true
      }
    );
    var SCHEMES = (
      /** @type {Record<SchemeName, SchemeHandler>} */
      {
        http,
        https,
        ws,
        wss,
        urn,
        "urn:uuid": urnuuid
      }
    );
    Object.setPrototypeOf(SCHEMES, null);
    function getSchemeHandler(scheme) {
      return scheme && (SCHEMES[
        /** @type {SchemeName} */
        scheme
      ] || SCHEMES[
        /** @type {SchemeName} */
        scheme.toLowerCase()
      ]) || void 0;
    }
    module.exports = {
      wsIsSecure,
      SCHEMES,
      isValidSchemeName,
      getSchemeHandler
    };
  }
});

// node_modules/fast-uri/index.js
var require_fast_uri = __commonJS({
  "node_modules/fast-uri/index.js"(exports, module) {
    "use strict";
    var { normalizeIPv6, removeDotSegments, removeDotSegmentsRelative, recomposeAuthority, normalizePercentEncoding, normalizePathEncoding, serializePathEncoding, normalizeQueryFragmentEncoding, encodeQuery, encodeFragment, reescapeHostDelimiters, isIPv4, nonSimpleDomain } = require_utils();
    var { SCHEMES, getSchemeHandler } = require_schemes();
    var VALID_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*$/u;
    var MALFORMED_SCHEME_ERROR = "URI scheme is malformed.";
    var MALFORMED_HOST_ERROR = "URI host is malformed.";
    var FORBIDDEN_DOMAIN_HOST_CHARACTER = /[\0-\x20"#/:<>?@[\\\]^`{|}\x7F]/u;
    function validateScheme(scheme) {
      const stringScheme = String(scheme);
      if (!VALID_SCHEME.test(stringScheme)) {
        throw new TypeError(MALFORMED_SCHEME_ERROR);
      }
      return stringScheme;
    }
    function normalize(uri, options) {
      if (typeof uri === "string") {
        uri = /** @type {T} */
        normalizeString(uri, options);
      } else if (typeof uri === "object") {
        uri = /** @type {T} */
        parse(serialize(uri, options), options);
      }
      return uri;
    }
    function resolve(baseURI, relativeURI, options) {
      const schemelessOptions = options ? Object.assign({ scheme: "null" }, options) : { scheme: "null" };
      const {
        parsed: baseParsed,
        malformedAuthorityOrPort: baseMalformed,
        malformedPercentEncoding: baseMalformedPercentEncoding,
        malformedSchemeSpecific: baseMalformedSchemeSpecific,
        malformedHost: baseMalformedHost,
        malformedScheme: baseMalformedScheme
      } = parseWithStatus(baseURI, schemelessOptions);
      const {
        parsed: relativeParsed,
        malformedAuthorityOrPort: relativeMalformed,
        malformedPercentEncoding: relativeMalformedPercentEncoding,
        malformedSchemeSpecific: relativeMalformedSchemeSpecific,
        malformedHost: relativeMalformedHost,
        malformedScheme: relativeMalformedScheme
      } = parseWithStatus(relativeURI, schemelessOptions);
      if (baseMalformed || relativeMalformed || baseMalformedPercentEncoding || relativeMalformedPercentEncoding || baseMalformedSchemeSpecific || relativeMalformedSchemeSpecific || baseMalformedHost || relativeMalformedHost || baseMalformedScheme || relativeMalformedScheme) {
        throw new Error(baseParsed.error || relativeParsed.error || "URI is malformed.");
      }
      const resolved = resolveComponent(baseParsed, relativeParsed, schemelessOptions, true);
      const resolvedSchemeHandler = getSchemeHandler(options && options.scheme || resolved.scheme);
      const resolvedHost = resolved.host;
      const resolvedHostIsIP = resolvedHost !== void 0 && resolvedHost !== "" && (isIPv4(resolvedHost) || normalizeIPv6(resolvedHost).isIPV6);
      if (hasForbiddenDomainHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP)) {
        throw new Error(MALFORMED_HOST_ERROR);
      }
      canonicalizeHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP);
      const encodedASCIIHost = resolvedHost && resolvedHost.indexOf("%") !== -1 && !new RegExp("\\P{ASCII}", "u").test(resolvedHost);
      if (resolved.error && !encodedASCIIHost) {
        throw new Error(resolved.error);
      }
      schemelessOptions.skipEscape = true;
      return serialize(resolved, schemelessOptions);
    }
    function resolveComponent(base, relative, options, skipNormalization) {
      const target = {};
      if (!skipNormalization) {
        base = parse(serialize(base, options), options);
        relative = parse(serialize(relative, options), options);
      }
      options = options || {};
      if (!options.tolerant && relative.scheme) {
        target.scheme = relative.scheme;
        target.userinfo = relative.userinfo;
        target.host = relative.host;
        target.port = relative.port;
        target.path = removeDotSegments(relative.path || "");
        target.query = relative.query;
      } else {
        if (relative.userinfo !== void 0 || relative.host !== void 0 || relative.port !== void 0) {
          target.userinfo = relative.userinfo;
          target.host = relative.host;
          target.port = relative.port;
          target.path = removeDotSegments(relative.path || "");
          target.query = relative.query;
        } else {
          if (!relative.path) {
            target.path = base.path;
            if (relative.query !== void 0) {
              target.query = relative.query;
            } else {
              target.query = base.query;
            }
          } else {
            if (relative.path[0] === "/") {
              target.path = removeDotSegments(relative.path);
            } else {
              const baseHasAuthority = base.userinfo !== void 0 || base.host !== void 0 || base.port !== void 0;
              if (baseHasAuthority && !base.path) {
                target.path = "/" + relative.path;
              } else if (!base.path) {
                target.path = relative.path;
              } else {
                target.path = base.path.slice(0, base.path.lastIndexOf("/") + 1) + relative.path;
              }
              target.path = base.scheme === void 0 && !baseHasAuthority && target.path[0] !== "/" ? removeDotSegmentsRelative(target.path) : removeDotSegments(target.path);
            }
            target.query = relative.query;
          }
          target.userinfo = base.userinfo;
          target.host = base.host;
          target.port = base.port;
        }
        target.scheme = base.scheme;
      }
      target.fragment = relative.fragment;
      return target;
    }
    function equal(uriA, uriB, options) {
      const normalizedA = normalizeComparableURI(uriA, options);
      const normalizedB = normalizeComparableURI(uriB, options);
      return normalizedA !== void 0 && normalizedB !== void 0 && normalizedA === normalizedB;
    }
    function serialize(cmpts, opts) {
      const component = {
        host: cmpts.host,
        scheme: cmpts.scheme,
        userinfo: cmpts.userinfo,
        port: cmpts.port,
        path: cmpts.path,
        query: cmpts.query,
        nid: cmpts.nid,
        nss: cmpts.nss,
        uuid: cmpts.uuid,
        fragment: cmpts.fragment,
        reference: cmpts.reference,
        resourceName: cmpts.resourceName,
        secure: cmpts.secure,
        error: ""
      };
      const options = Object.assign({}, opts);
      const uriTokens = [];
      if (component.scheme) {
        component.scheme = validateScheme(component.scheme);
      }
      const schemeHandler = getSchemeHandler(options.scheme || component.scheme);
      if (schemeHandler && schemeHandler.serialize) schemeHandler.serialize(component, options);
      const hasAuthority = component.userinfo !== void 0 || component.host !== void 0 || component.port !== void 0;
      const schemelessReference = (component.scheme === void 0 || options.reference === "suffix") && !hasAuthority;
      const pathNoScheme = !options.skipEscape && schemelessReference;
      if (component.path !== void 0) {
        if (!options.skipEscape) {
          component.path = serializePathEncoding(component.path, pathNoScheme);
        } else {
          component.path = normalizePercentEncoding(component.path);
        }
      }
      if (options.reference !== "suffix" && component.scheme) {
        component.scheme = validateScheme(component.scheme);
        uriTokens.push(component.scheme, ":");
      }
      const authority = recomposeAuthority(component);
      if (authority !== void 0) {
        if (options.reference !== "suffix") {
          uriTokens.push("//");
        }
        uriTokens.push(authority);
        if (component.path && component.path[0] !== "/") {
          uriTokens.push("/");
        }
      }
      if (component.path !== void 0) {
        let s = component.path;
        if (!options.absolutePath && (!schemeHandler || !schemeHandler.absolutePath)) {
          s = schemelessReference && s[0] !== "/" ? removeDotSegmentsRelative(s) : removeDotSegments(s);
        }
        if (schemelessReference) {
          s = serializePathEncoding(s, true);
        }
        if (authority === void 0 && s[0] === "/" && s[1] === "/") {
          s = "/%2F" + s.slice(2);
        }
        uriTokens.push(s);
      }
      if (component.query !== void 0) {
        uriTokens.push("?", encodeQuery(component.query));
      }
      if (component.fragment !== void 0) {
        uriTokens.push("#", encodeFragment(component.fragment));
      }
      return uriTokens.join("");
    }
    var URI_PARSE = /^(?:([^#/:?]+):)?(?:\/\/((?:([^#/?@]*)@)?(\[[^#/?\]]+\]|[^#/:?]*)(?::(\d*))?))?([^#?]*)(?:\?([^#]*))?(?:#((?:.|[\n\r])*))?/u;
    var AUTHORITY_PREFIX = /^(?:[^#/:?]+:)?\/\/([^/?#]*)/;
    var AUTHORITY_INTRODUCER_REGION = /^(?:[^#/:?]+:)?([/\\\t\n\r]*)/;
    function getParseError(parsed, matches) {
      if (matches[2] !== void 0 && parsed.path && parsed.path[0] !== "/") {
        return 'URI path must start with "/" when authority is present.';
      }
      if (typeof parsed.port === "number" && (parsed.port < 0 || parsed.port > 65535)) {
        return "URI port is malformed.";
      }
      return void 0;
    }
    function hasMalformedPercentEncoding(component) {
      if (component === void 0) return false;
      let percent = component.indexOf("%");
      while (percent !== -1) {
        if (percent + 2 >= component.length || !/^[\da-f]{2}$/iu.test(component.slice(percent + 1, percent + 3))) {
          return true;
        }
        percent = component.indexOf("%", percent + 3);
      }
      return false;
    }
    function isIPLiteral(host) {
      return host[0] === "[" && host[host.length - 1] === "]";
    }
    function hasMalformedComponentPercentEncoding(matches) {
      const host = matches[4];
      return hasMalformedPercentEncoding(matches[3]) || host !== void 0 && !isIPLiteral(host) && hasMalformedPercentEncoding(host) || hasMalformedPercentEncoding(matches[6]) || hasMalformedPercentEncoding(matches[7]) || hasMalformedPercentEncoding(matches[8]);
    }
    function canonicalizeHost(parsed, options, schemeHandler, isIP) {
      if (hasForbiddenDomainHost(parsed, options, schemeHandler, isIP)) {
        parsed.error = parsed.error || MALFORMED_HOST_ERROR;
        return true;
      }
      if (!options.unicodeSupport && (!schemeHandler || !schemeHandler.unicodeSupport) && parsed.host && !isIPLiteral(parsed.host) && (options.domainHost || schemeHandler && schemeHandler.domainHost) && isIP === false && nonSimpleDomain(parsed.host)) {
        let url;
        try {
          url = new URL("http://" + parsed.host);
        } catch (e) {
          parsed.error = parsed.error || "Host's domain name can not be converted to ASCII: " + e;
          return true;
        }
        if (!isHostOnlyURL(url)) {
          parsed.error = parsed.error || MALFORMED_HOST_ERROR;
          return true;
        }
        parsed.host = url.hostname;
      }
      return false;
    }
    function hasForbiddenDomainHost(parsed, options, schemeHandler, isIP) {
      return Boolean(
        parsed.host && isIP === false && !isIPLiteral(parsed.host) && (options.domainHost || schemeHandler && schemeHandler.domainHost) && FORBIDDEN_DOMAIN_HOST_CHARACTER.test(parsed.host)
      );
    }
    function isHostOnlyURL(url) {
      return url.username === "" && url.password === "" && url.port === "" && url.pathname === "/" && url.search === "" && url.hash === "" && url.hostname !== "";
    }
    function parseWithStatus(uri, opts) {
      const options = Object.assign({}, opts);
      const parsed = {
        scheme: void 0,
        userinfo: void 0,
        host: "",
        port: void 0,
        path: "",
        query: void 0,
        fragment: void 0
      };
      let malformedAuthorityOrPort = false;
      let malformedPercentEncoding = false;
      let malformedSchemeSpecific = false;
      let malformedHost = false;
      let malformedIPLiteral = false;
      let malformedScheme = false;
      let isIP = false;
      if (options.reference === "suffix") {
        if (options.scheme) {
          uri = options.scheme + ":" + uri;
        } else {
          uri = "//" + uri;
        }
      }
      const authorityMatch = uri.match(AUTHORITY_PREFIX);
      if (authorityMatch !== null && authorityMatch[1].indexOf("\\") !== -1) {
        parsed.error = "URI authority must not contain a literal backslash.";
        malformedAuthorityOrPort = true;
      }
      const introducerMatch = uri.match(AUTHORITY_INTRODUCER_REGION);
      if (introducerMatch !== null) {
        const region = introducerMatch[1];
        const normalizedRegion = region.replace(/[\t\n\r]/g, "");
        if (normalizedRegion.length >= 2) {
          if (normalizedRegion.slice(0, 2) !== "//") {
            parsed.error = parsed.error || "URI authority must not contain a literal backslash.";
            malformedAuthorityOrPort = true;
          } else if (region.length !== normalizedRegion.length) {
            parsed.error = parsed.error || "URI authority introducer must not contain whitespace.";
            malformedAuthorityOrPort = true;
          }
        }
      }
      const matches = uri.match(URI_PARSE);
      if (matches) {
        parsed.scheme = matches[1];
        parsed.userinfo = matches[3];
        parsed.host = matches[4];
        parsed.port = parseInt(matches[5], 10);
        parsed.path = matches[6] || "";
        parsed.query = matches[7];
        parsed.fragment = matches[8];
        if (parsed.scheme !== void 0) {
          if (VALID_SCHEME.test(parsed.scheme)) {
            parsed.scheme = parsed.scheme.toLowerCase();
          } else {
            parsed.error = parsed.error || MALFORMED_SCHEME_ERROR;
            malformedScheme = true;
          }
        }
        malformedPercentEncoding = hasMalformedComponentPercentEncoding(matches);
        if (malformedPercentEncoding) {
          parsed.error = parsed.error || "URI contains malformed percent-encoding.";
        }
        if (isNaN(parsed.port)) {
          parsed.port = matches[5];
        }
        const parseError = getParseError(parsed, matches);
        if (parseError !== void 0) {
          parsed.error = parsed.error || parseError;
          malformedAuthorityOrPort = true;
        }
        if (parsed.host) {
          const ipv4result = isIPv4(parsed.host);
          if (ipv4result === false) {
            const bracketedIPLiteral = isIPLiteral(parsed.host);
            const hasIPLiteralBracket = parsed.host.indexOf("[") !== -1 || parsed.host.indexOf("]") !== -1;
            const ipv6result = normalizeIPv6(parsed.host);
            isIP = ipv6result.isIPV6 || ipv6result.isIPVFuture === true;
            malformedIPLiteral = hasIPLiteralBracket && (!bracketedIPLiteral || ipv6result.error === true);
            parsed.host = isIP ? ipv6result.host : ipv6result.host.toLowerCase();
            if (malformedIPLiteral) {
              parsed.error = parsed.error || MALFORMED_HOST_ERROR;
              malformedAuthorityOrPort = true;
            }
          } else {
            isIP = true;
          }
        }
        if (parsed.scheme === void 0 && parsed.userinfo === void 0 && parsed.host === void 0 && parsed.port === void 0 && parsed.query === void 0 && !parsed.path) {
          parsed.reference = "same-document";
        } else if (parsed.scheme === void 0) {
          parsed.reference = "relative";
        } else if (parsed.fragment === void 0) {
          parsed.reference = "absolute";
        } else {
          parsed.reference = "uri";
        }
        if (options.reference && options.reference !== "suffix" && options.reference !== parsed.reference) {
          parsed.error = parsed.error || "URI is not a " + options.reference + " reference.";
        }
        const schemeHandler = getSchemeHandler(options.scheme || parsed.scheme);
        if (!malformedIPLiteral) {
          malformedHost = canonicalizeHost(parsed, options, schemeHandler, isIP);
        }
        if (uri.indexOf("%") !== -1 && parsed.host !== void 0 && !malformedIPLiteral) {
          let host = isIP ? parsed.host : normalizePercentEncoding(parsed.host, true);
          if (!isIP) {
            host = normalizePercentEncoding(host.toLowerCase());
          }
          parsed.host = isIP || options.scheme !== "null" ? reescapeHostDelimiters(host, isIP) : host;
        }
        if (!schemeHandler || schemeHandler && !schemeHandler.skipNormalize) {
          if (parsed.path) {
            parsed.path = normalizePathEncoding(parsed.path);
          }
          if (parsed.query) {
            parsed.query = normalizeQueryFragmentEncoding(parsed.query);
          }
          if (parsed.fragment) {
            parsed.fragment = normalizeQueryFragmentEncoding(parsed.fragment);
          }
        }
        if (schemeHandler && schemeHandler.parse) {
          schemeHandler.parse(parsed, options);
          if (schemeHandler === SCHEMES.urn && parsed.nid === void 0) {
            malformedSchemeSpecific = true;
          }
        }
      } else {
        parsed.error = parsed.error || "URI can not be parsed.";
      }
      return { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme };
    }
    function parse(uri, opts) {
      return parseWithStatus(uri, opts).parsed;
    }
    function normalizeString(uri, opts) {
      return normalizeStringWithStatus(uri, opts).normalized;
    }
    function normalizeStringWithStatus(uri, opts) {
      const { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = parseWithStatus(uri, opts);
      return {
        normalized: malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? uri : serialize(parsed, opts),
        malformedAuthorityOrPort,
        malformedPercentEncoding,
        malformedSchemeSpecific,
        malformedHost,
        malformedScheme
      };
    }
    function normalizeComparableURI(uri, opts) {
      if (typeof uri !== "string" && typeof uri !== "object") {
        return void 0;
      }
      let value;
      try {
        value = typeof uri === "string" ? uri : serialize(uri, opts);
      } catch {
        return void 0;
      }
      const { normalized, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = normalizeStringWithStatus(value, opts);
      return malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? void 0 : normalized;
    }
    var fastUri = {
      SCHEMES,
      normalize,
      resolve,
      resolveComponent,
      equal,
      serialize,
      parse
    };
    module.exports = fastUri;
    module.exports.default = fastUri;
    module.exports.fastUri = fastUri;
  }
});

// node_modules/ajv/dist/runtime/uri.js
var require_uri = __commonJS({
  "node_modules/ajv/dist/runtime/uri.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var uri = require_fast_uri();
    uri.code = 'require("ajv/dist/runtime/uri").default';
    exports.default = uri;
  }
});

// node_modules/ajv/dist/core.js
var require_core = __commonJS({
  "node_modules/ajv/dist/core.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = void 0;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    var ref_error_1 = require_ref_error();
    var rules_1 = require_rules();
    var compile_1 = require_compile();
    var codegen_2 = require_codegen();
    var resolve_1 = require_resolve();
    var dataType_1 = require_dataType();
    var util_1 = require_util();
    var $dataRefSchema = require_data();
    var uri_1 = require_uri();
    var defaultRegExp = (str, flags) => new RegExp(str, flags);
    defaultRegExp.code = "new RegExp";
    var META_IGNORE_OPTIONS = ["removeAdditional", "useDefaults", "coerceTypes"];
    var EXT_SCOPE_NAMES = /* @__PURE__ */ new Set([
      "validate",
      "serialize",
      "parse",
      "wrapper",
      "root",
      "schema",
      "keyword",
      "pattern",
      "formats",
      "validate$data",
      "func",
      "obj",
      "Error"
    ]);
    var removedOptions = {
      errorDataPath: "",
      format: "`validateFormats: false` can be used instead.",
      nullable: '"nullable" keyword is supported by default.',
      jsonPointers: "Deprecated jsPropertySyntax can be used instead.",
      extendRefs: "Deprecated ignoreKeywordsWithRef can be used instead.",
      missingRefs: "Pass empty schema with $id that should be ignored to ajv.addSchema.",
      processCode: "Use option `code: {process: (code, schemaEnv: object) => string}`",
      sourceCode: "Use option `code: {source: true}`",
      strictDefaults: "It is default now, see option `strict`.",
      strictKeywords: "It is default now, see option `strict`.",
      uniqueItems: '"uniqueItems" keyword is always validated.',
      unknownFormats: "Disable strict mode or pass `true` to `ajv.addFormat` (or `formats` option).",
      cache: "Map is used as cache, schema object as key.",
      serialize: "Map is used as cache, schema object as key.",
      ajvErrors: "It is default now."
    };
    var deprecatedOptions = {
      ignoreKeywordsWithRef: "",
      jsPropertySyntax: "",
      unicode: '"minLength"/"maxLength" account for unicode characters by default.'
    };
    var MAX_EXPRESSION = 200;
    function requiredOptions(o) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0;
      const s = o.strict;
      const _optz = (_a = o.code) === null || _a === void 0 ? void 0 : _a.optimize;
      const optimize = _optz === true || _optz === void 0 ? 1 : _optz || 0;
      const regExp = (_c = (_b = o.code) === null || _b === void 0 ? void 0 : _b.regExp) !== null && _c !== void 0 ? _c : defaultRegExp;
      const uriResolver = (_d = o.uriResolver) !== null && _d !== void 0 ? _d : uri_1.default;
      return {
        strictSchema: (_f = (_e = o.strictSchema) !== null && _e !== void 0 ? _e : s) !== null && _f !== void 0 ? _f : true,
        strictNumbers: (_h = (_g = o.strictNumbers) !== null && _g !== void 0 ? _g : s) !== null && _h !== void 0 ? _h : true,
        strictTypes: (_k = (_j = o.strictTypes) !== null && _j !== void 0 ? _j : s) !== null && _k !== void 0 ? _k : "log",
        strictTuples: (_m = (_l = o.strictTuples) !== null && _l !== void 0 ? _l : s) !== null && _m !== void 0 ? _m : "log",
        strictRequired: (_p = (_o = o.strictRequired) !== null && _o !== void 0 ? _o : s) !== null && _p !== void 0 ? _p : false,
        code: o.code ? { ...o.code, optimize, regExp } : { optimize, regExp },
        loopRequired: (_q = o.loopRequired) !== null && _q !== void 0 ? _q : MAX_EXPRESSION,
        loopEnum: (_r = o.loopEnum) !== null && _r !== void 0 ? _r : MAX_EXPRESSION,
        meta: (_s = o.meta) !== null && _s !== void 0 ? _s : true,
        messages: (_t = o.messages) !== null && _t !== void 0 ? _t : true,
        inlineRefs: (_u = o.inlineRefs) !== null && _u !== void 0 ? _u : true,
        schemaId: (_v = o.schemaId) !== null && _v !== void 0 ? _v : "$id",
        addUsedSchema: (_w = o.addUsedSchema) !== null && _w !== void 0 ? _w : true,
        validateSchema: (_x = o.validateSchema) !== null && _x !== void 0 ? _x : true,
        validateFormats: (_y = o.validateFormats) !== null && _y !== void 0 ? _y : true,
        unicodeRegExp: (_z = o.unicodeRegExp) !== null && _z !== void 0 ? _z : true,
        int32range: (_0 = o.int32range) !== null && _0 !== void 0 ? _0 : true,
        uriResolver
      };
    }
    var Ajv = class {
      constructor(opts = {}) {
        this.schemas = {};
        this.refs = {};
        this.formats = /* @__PURE__ */ Object.create(null);
        this._compilations = /* @__PURE__ */ new Set();
        this._loading = {};
        this._cache = /* @__PURE__ */ new Map();
        opts = this.opts = { ...opts, ...requiredOptions(opts) };
        const { es5, lines } = this.opts.code;
        this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines });
        this.logger = getLogger(opts.logger);
        const formatOpt = opts.validateFormats;
        opts.validateFormats = false;
        this.RULES = (0, rules_1.getRules)();
        checkOptions.call(this, removedOptions, opts, "NOT SUPPORTED");
        checkOptions.call(this, deprecatedOptions, opts, "DEPRECATED", "warn");
        this._metaOpts = getMetaSchemaOptions.call(this);
        if (opts.formats)
          addInitialFormats.call(this);
        this._addVocabularies();
        this._addDefaultMetaSchema();
        if (opts.keywords)
          addInitialKeywords.call(this, opts.keywords);
        if (typeof opts.meta == "object")
          this.addMetaSchema(opts.meta);
        addInitialSchemas.call(this);
        opts.validateFormats = formatOpt;
      }
      _addVocabularies() {
        this.addKeyword("$async");
      }
      _addDefaultMetaSchema() {
        const { $data, meta, schemaId } = this.opts;
        let _dataRefSchema = $dataRefSchema;
        if (schemaId === "id") {
          _dataRefSchema = { ...$dataRefSchema };
          _dataRefSchema.id = _dataRefSchema.$id;
          delete _dataRefSchema.$id;
        }
        if (meta && $data)
          this.addMetaSchema(_dataRefSchema, _dataRefSchema[schemaId], false);
      }
      defaultMeta() {
        const { meta, schemaId } = this.opts;
        return this.opts.defaultMeta = typeof meta == "object" ? meta[schemaId] || meta : void 0;
      }
      validate(schemaKeyRef, data) {
        let v;
        if (typeof schemaKeyRef == "string") {
          v = this.getSchema(schemaKeyRef);
          if (!v)
            throw new Error(`no schema with key or ref "${schemaKeyRef}"`);
        } else {
          v = this.compile(schemaKeyRef);
        }
        const valid = v(data);
        if (!("$async" in v))
          this.errors = v.errors;
        return valid;
      }
      compile(schema, _meta) {
        const sch = this._addSchema(schema, _meta);
        return sch.validate || this._compileSchemaEnv(sch);
      }
      compileAsync(schema, meta) {
        if (typeof this.opts.loadSchema != "function") {
          throw new Error("options.loadSchema should be a function");
        }
        const { loadSchema: loadSchema2 } = this.opts;
        return runCompileAsync.call(this, schema, meta);
        async function runCompileAsync(_schema, _meta) {
          await loadMetaSchema.call(this, _schema.$schema);
          const sch = this._addSchema(_schema, _meta);
          return sch.validate || _compileAsync.call(this, sch);
        }
        async function loadMetaSchema($ref) {
          if ($ref && !this.getSchema($ref)) {
            await runCompileAsync.call(this, { $ref }, true);
          }
        }
        async function _compileAsync(sch) {
          try {
            return this._compileSchemaEnv(sch);
          } catch (e) {
            if (!(e instanceof ref_error_1.default))
              throw e;
            checkLoaded.call(this, e);
            await loadMissingSchema.call(this, e.missingSchema);
            return _compileAsync.call(this, sch);
          }
        }
        function checkLoaded({ missingSchema: ref, missingRef }) {
          if (this.refs[ref]) {
            throw new Error(`AnySchema ${ref} is loaded but ${missingRef} cannot be resolved`);
          }
        }
        async function loadMissingSchema(ref) {
          const _schema = await _loadSchema.call(this, ref);
          if (!this.refs[ref])
            await loadMetaSchema.call(this, _schema.$schema);
          if (!this.refs[ref])
            this.addSchema(_schema, ref, meta);
        }
        async function _loadSchema(ref) {
          const p = this._loading[ref];
          if (p)
            return p;
          try {
            return await (this._loading[ref] = loadSchema2(ref));
          } finally {
            delete this._loading[ref];
          }
        }
      }
      // Adds schema to the instance
      addSchema(schema, key, _meta, _validateSchema = this.opts.validateSchema) {
        if (Array.isArray(schema)) {
          for (const sch of schema)
            this.addSchema(sch, void 0, _meta, _validateSchema);
          return this;
        }
        let id;
        if (typeof schema === "object") {
          const { schemaId } = this.opts;
          id = schema[schemaId];
          if (id !== void 0 && typeof id != "string") {
            throw new Error(`schema ${schemaId} must be string`);
          }
        }
        key = (0, resolve_1.normalizeId)(key || id);
        this._checkUnique(key);
        this.schemas[key] = this._addSchema(schema, _meta, key, _validateSchema, true);
        return this;
      }
      // Add schema that will be used to validate other schemas
      // options in META_IGNORE_OPTIONS are alway set to false
      addMetaSchema(schema, key, _validateSchema = this.opts.validateSchema) {
        this.addSchema(schema, key, true, _validateSchema);
        return this;
      }
      //  Validate schema against its meta-schema
      validateSchema(schema, throwOrLogError) {
        if (typeof schema == "boolean")
          return true;
        let $schema;
        $schema = schema.$schema;
        if ($schema !== void 0 && typeof $schema != "string") {
          throw new Error("$schema must be a string");
        }
        $schema = $schema || this.opts.defaultMeta || this.defaultMeta();
        if (!$schema) {
          this.logger.warn("meta-schema not available");
          this.errors = null;
          return true;
        }
        const valid = this.validate($schema, schema);
        if (!valid && throwOrLogError) {
          const message = "schema is invalid: " + this.errorsText();
          if (this.opts.validateSchema === "log")
            this.logger.error(message);
          else
            throw new Error(message);
        }
        return valid;
      }
      // Get compiled schema by `key` or `ref`.
      // (`key` that was passed to `addSchema` or full schema reference - `schema.$id` or resolved id)
      getSchema(keyRef) {
        let sch;
        while (typeof (sch = getSchEnv.call(this, keyRef)) == "string")
          keyRef = sch;
        if (sch === void 0) {
          const { schemaId } = this.opts;
          const root = new compile_1.SchemaEnv({ schema: {}, schemaId });
          sch = compile_1.resolveSchema.call(this, root, keyRef);
          if (!sch)
            return;
          this.refs[keyRef] = sch;
        }
        return sch.validate || this._compileSchemaEnv(sch);
      }
      // Remove cached schema(s).
      // If no parameter is passed all schemas but meta-schemas are removed.
      // If RegExp is passed all schemas with key/id matching pattern but meta-schemas are removed.
      // Even if schema is referenced by other schemas it still can be removed as other schemas have local references.
      removeSchema(schemaKeyRef) {
        if (schemaKeyRef instanceof RegExp) {
          this._removeAllSchemas(this.schemas, schemaKeyRef);
          this._removeAllSchemas(this.refs, schemaKeyRef);
          return this;
        }
        switch (typeof schemaKeyRef) {
          case "undefined":
            this._removeAllSchemas(this.schemas);
            this._removeAllSchemas(this.refs);
            this._cache.clear();
            return this;
          case "string": {
            const sch = getSchEnv.call(this, schemaKeyRef);
            if (typeof sch == "object")
              this._cache.delete(sch.schema);
            delete this.schemas[schemaKeyRef];
            delete this.refs[schemaKeyRef];
            return this;
          }
          case "object": {
            const cacheKey = schemaKeyRef;
            this._cache.delete(cacheKey);
            let id = schemaKeyRef[this.opts.schemaId];
            if (id) {
              id = (0, resolve_1.normalizeId)(id);
              delete this.schemas[id];
              delete this.refs[id];
            }
            return this;
          }
          default:
            throw new Error("ajv.removeSchema: invalid parameter");
        }
      }
      // add "vocabulary" - a collection of keywords
      addVocabulary(definitions) {
        for (const def of definitions)
          this.addKeyword(def);
        return this;
      }
      addKeyword(kwdOrDef, def) {
        let keyword;
        if (typeof kwdOrDef == "string") {
          keyword = kwdOrDef;
          if (typeof def == "object") {
            this.logger.warn("these parameters are deprecated, see docs for addKeyword");
            def.keyword = keyword;
          }
        } else if (typeof kwdOrDef == "object" && def === void 0) {
          def = kwdOrDef;
          keyword = def.keyword;
          if (Array.isArray(keyword) && !keyword.length) {
            throw new Error("addKeywords: keyword must be string or non-empty array");
          }
        } else {
          throw new Error("invalid addKeywords parameters");
        }
        checkKeyword.call(this, keyword, def);
        if (!def) {
          (0, util_1.eachItem)(keyword, (kwd) => addRule.call(this, kwd));
          return this;
        }
        keywordMetaschema.call(this, def);
        const definition = {
          ...def,
          type: (0, dataType_1.getJSONTypes)(def.type),
          schemaType: (0, dataType_1.getJSONTypes)(def.schemaType)
        };
        (0, util_1.eachItem)(keyword, definition.type.length === 0 ? (k) => addRule.call(this, k, definition) : (k) => definition.type.forEach((t) => addRule.call(this, k, definition, t)));
        return this;
      }
      getKeyword(keyword) {
        const rule = this.RULES.all[keyword];
        return typeof rule == "object" ? rule.definition : !!rule;
      }
      // Remove keyword
      removeKeyword(keyword) {
        const { RULES } = this;
        delete RULES.keywords[keyword];
        delete RULES.all[keyword];
        for (const group of RULES.rules) {
          const i = group.rules.findIndex((rule) => rule.keyword === keyword);
          if (i >= 0)
            group.rules.splice(i, 1);
        }
        return this;
      }
      // Add format
      addFormat(name, format) {
        if (typeof format == "string")
          format = new RegExp(format);
        this.formats[name] = format;
        return this;
      }
      errorsText(errors = this.errors, { separator = ", ", dataVar = "data" } = {}) {
        if (!errors || errors.length === 0)
          return "No errors";
        return errors.map((e) => `${dataVar}${e.instancePath} ${e.message}`).reduce((text, msg) => text + separator + msg);
      }
      $dataMetaSchema(metaSchema, keywordsJsonPointers) {
        const rules = this.RULES.all;
        metaSchema = JSON.parse(JSON.stringify(metaSchema));
        for (const jsonPointer of keywordsJsonPointers) {
          const segments = jsonPointer.split("/").slice(1);
          let keywords = metaSchema;
          for (const seg of segments)
            keywords = keywords[seg];
          for (const key in rules) {
            const rule = rules[key];
            if (typeof rule != "object")
              continue;
            const { $data } = rule.definition;
            const schema = keywords[key];
            if ($data && schema)
              keywords[key] = schemaOrData(schema);
          }
        }
        return metaSchema;
      }
      _removeAllSchemas(schemas, regex) {
        for (const keyRef in schemas) {
          const sch = schemas[keyRef];
          if (!regex || regex.test(keyRef)) {
            if (typeof sch == "string") {
              delete schemas[keyRef];
            } else if (sch && !sch.meta) {
              this._cache.delete(sch.schema);
              delete schemas[keyRef];
            }
          }
        }
      }
      _addSchema(schema, meta, baseId, validateSchema = this.opts.validateSchema, addSchema = this.opts.addUsedSchema) {
        let id;
        const { schemaId } = this.opts;
        if (typeof schema == "object") {
          id = schema[schemaId];
        } else {
          if (this.opts.jtd)
            throw new Error("schema must be object");
          else if (typeof schema != "boolean")
            throw new Error("schema must be object or boolean");
        }
        let sch = this._cache.get(schema);
        if (sch !== void 0)
          return sch;
        baseId = (0, resolve_1.normalizeId)(id || baseId);
        const localRefs = resolve_1.getSchemaRefs.call(this, schema, baseId);
        sch = new compile_1.SchemaEnv({ schema, schemaId, meta, baseId, localRefs });
        this._cache.set(sch.schema, sch);
        if (addSchema && !baseId.startsWith("#")) {
          if (baseId)
            this._checkUnique(baseId);
          this.refs[baseId] = sch;
        }
        if (validateSchema)
          this.validateSchema(schema, true);
        return sch;
      }
      _checkUnique(id) {
        if (this.schemas[id] || this.refs[id]) {
          throw new Error(`schema with key or id "${id}" already exists`);
        }
      }
      _compileSchemaEnv(sch) {
        if (sch.meta)
          this._compileMetaSchema(sch);
        else
          compile_1.compileSchema.call(this, sch);
        if (!sch.validate)
          throw new Error("ajv implementation error");
        return sch.validate;
      }
      _compileMetaSchema(sch) {
        const currentOpts = this.opts;
        this.opts = this._metaOpts;
        try {
          compile_1.compileSchema.call(this, sch);
        } finally {
          this.opts = currentOpts;
        }
      }
    };
    Ajv.ValidationError = validation_error_1.default;
    Ajv.MissingRefError = ref_error_1.default;
    exports.default = Ajv;
    function checkOptions(checkOpts, options, msg, log = "error") {
      for (const key in checkOpts) {
        const opt = key;
        if (opt in options)
          this.logger[log](`${msg}: option ${key}. ${checkOpts[opt]}`);
      }
    }
    function getSchEnv(keyRef) {
      keyRef = (0, resolve_1.normalizeId)(keyRef);
      return this.schemas[keyRef] || this.refs[keyRef];
    }
    function addInitialSchemas() {
      const optsSchemas = this.opts.schemas;
      if (!optsSchemas)
        return;
      if (Array.isArray(optsSchemas))
        this.addSchema(optsSchemas);
      else
        for (const key in optsSchemas)
          this.addSchema(optsSchemas[key], key);
    }
    function addInitialFormats() {
      for (const name in this.opts.formats) {
        const format = this.opts.formats[name];
        if (format)
          this.addFormat(name, format);
      }
    }
    function addInitialKeywords(defs) {
      if (Array.isArray(defs)) {
        this.addVocabulary(defs);
        return;
      }
      this.logger.warn("keywords option as map is deprecated, pass array");
      for (const keyword in defs) {
        const def = defs[keyword];
        if (!def.keyword)
          def.keyword = keyword;
        this.addKeyword(def);
      }
    }
    function getMetaSchemaOptions() {
      const metaOpts = { ...this.opts };
      for (const opt of META_IGNORE_OPTIONS)
        delete metaOpts[opt];
      return metaOpts;
    }
    var noLogs = { log() {
    }, warn() {
    }, error() {
    } };
    function getLogger(logger) {
      if (logger === false)
        return noLogs;
      if (logger === void 0)
        return console;
      if (logger.log && logger.warn && logger.error)
        return logger;
      throw new Error("logger must implement log, warn and error methods");
    }
    var KEYWORD_NAME = /^[a-z_$][a-z0-9_$:-]*$/i;
    function checkKeyword(keyword, def) {
      const { RULES } = this;
      (0, util_1.eachItem)(keyword, (kwd) => {
        if (RULES.keywords[kwd])
          throw new Error(`Keyword ${kwd} is already defined`);
        if (!KEYWORD_NAME.test(kwd))
          throw new Error(`Keyword ${kwd} has invalid name`);
      });
      if (!def)
        return;
      if (def.$data && !("code" in def || "validate" in def)) {
        throw new Error('$data keyword must have "code" or "validate" function');
      }
    }
    function addRule(keyword, definition, dataType) {
      var _a;
      const post = definition === null || definition === void 0 ? void 0 : definition.post;
      if (dataType && post)
        throw new Error('keyword with "post" flag cannot have "type"');
      const { RULES } = this;
      let ruleGroup = post ? RULES.post : RULES.rules.find(({ type: t }) => t === dataType);
      if (!ruleGroup) {
        ruleGroup = { type: dataType, rules: [] };
        RULES.rules.push(ruleGroup);
      }
      RULES.keywords[keyword] = true;
      if (!definition)
        return;
      const rule = {
        keyword,
        definition: {
          ...definition,
          type: (0, dataType_1.getJSONTypes)(definition.type),
          schemaType: (0, dataType_1.getJSONTypes)(definition.schemaType)
        }
      };
      if (definition.before)
        addBeforeRule.call(this, ruleGroup, rule, definition.before);
      else
        ruleGroup.rules.push(rule);
      RULES.all[keyword] = rule;
      (_a = definition.implements) === null || _a === void 0 ? void 0 : _a.forEach((kwd) => this.addKeyword(kwd));
    }
    function addBeforeRule(ruleGroup, rule, before) {
      const i = ruleGroup.rules.findIndex((_rule) => _rule.keyword === before);
      if (i >= 0) {
        ruleGroup.rules.splice(i, 0, rule);
      } else {
        ruleGroup.rules.push(rule);
        this.logger.warn(`rule ${before} is not defined`);
      }
    }
    function keywordMetaschema(def) {
      let { metaSchema } = def;
      if (metaSchema === void 0)
        return;
      if (def.$data && this.opts.$data)
        metaSchema = schemaOrData(metaSchema);
      def.validateSchema = this.compile(metaSchema, true);
    }
    var $dataRef = {
      $ref: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#"
    };
    function schemaOrData(schema) {
      return { anyOf: [schema, $dataRef] };
    }
  }
});

// node_modules/ajv/dist/vocabularies/core/id.js
var require_id = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/id.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var def = {
      keyword: "id",
      code() {
        throw new Error('NOT SUPPORTED: keyword "id", use "$id" for schema ID');
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/core/ref.js
var require_ref = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/ref.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.callRef = exports.getValidate = void 0;
    var ref_error_1 = require_ref_error();
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var util_1 = require_util();
    var def = {
      keyword: "$ref",
      schemaType: "string",
      code(cxt) {
        const { gen, schema: $ref, it } = cxt;
        const { baseId, schemaEnv: env, validateName, opts, self } = it;
        const { root } = env;
        if (($ref === "#" || $ref === "#/") && baseId === root.baseId)
          return callRootRef();
        const schOrEnv = compile_1.resolveRef.call(self, root, baseId, $ref);
        if (schOrEnv === void 0)
          throw new ref_error_1.default(it.opts.uriResolver, baseId, $ref);
        if (schOrEnv instanceof compile_1.SchemaEnv)
          return callValidate(schOrEnv);
        return inlineRefSchema(schOrEnv);
        function callRootRef() {
          if (env === root)
            return callRef(cxt, validateName, env, env.$async);
          const rootName = gen.scopeValue("root", { ref: root });
          return callRef(cxt, (0, codegen_1._)`${rootName}.validate`, root, root.$async);
        }
        function callValidate(sch) {
          const v = getValidate(cxt, sch);
          callRef(cxt, v, sch, sch.$async);
        }
        function inlineRefSchema(sch) {
          const schName = gen.scopeValue("schema", opts.code.source === true ? { ref: sch, code: (0, codegen_1.stringify)(sch) } : { ref: sch });
          const valid = gen.name("valid");
          const schCxt = cxt.subschema({
            schema: sch,
            dataTypes: [],
            schemaPath: codegen_1.nil,
            topSchemaRef: schName,
            errSchemaPath: $ref
          }, valid);
          cxt.mergeEvaluated(schCxt);
          cxt.ok(valid);
        }
      }
    };
    function getValidate(cxt, sch) {
      const { gen } = cxt;
      return sch.validate ? gen.scopeValue("validate", { ref: sch.validate }) : (0, codegen_1._)`${gen.scopeValue("wrapper", { ref: sch })}.validate`;
    }
    exports.getValidate = getValidate;
    function callRef(cxt, v, sch, $async) {
      const { gen, it } = cxt;
      const { allErrors, schemaEnv: env, opts } = it;
      const passCxt = opts.passContext ? names_1.default.this : codegen_1.nil;
      if ($async)
        callAsyncRef();
      else
        callSyncRef();
      function callAsyncRef() {
        if (!env.$async)
          throw new Error("async schema referenced by sync schema");
        const valid = gen.let("valid");
        gen.try(() => {
          gen.code((0, codegen_1._)`await ${(0, code_1.callValidateCode)(cxt, v, passCxt)}`);
          addEvaluatedFrom(v);
          if (!allErrors)
            gen.assign(valid, true);
        }, (e) => {
          gen.if((0, codegen_1._)`!(${e} instanceof ${it.ValidationError})`, () => gen.throw(e));
          addErrorsFrom(e);
          if (!allErrors)
            gen.assign(valid, false);
        });
        cxt.ok(valid);
      }
      function callSyncRef() {
        cxt.result((0, code_1.callValidateCode)(cxt, v, passCxt), () => addEvaluatedFrom(v), () => addErrorsFrom(v));
      }
      function addErrorsFrom(source) {
        const errs = (0, codegen_1._)`${source}.errors`;
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`);
        gen.assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
      }
      function addEvaluatedFrom(source) {
        var _a;
        if (!it.opts.unevaluated)
          return;
        const schEvaluated = (_a = sch === null || sch === void 0 ? void 0 : sch.validate) === null || _a === void 0 ? void 0 : _a.evaluated;
        if (it.props !== true) {
          if (schEvaluated && !schEvaluated.dynamicProps) {
            if (schEvaluated.props !== void 0) {
              it.props = util_1.mergeEvaluated.props(gen, schEvaluated.props, it.props);
            }
          } else {
            const props = gen.var("props", (0, codegen_1._)`${source}.evaluated.props`);
            it.props = util_1.mergeEvaluated.props(gen, props, it.props, codegen_1.Name);
          }
        }
        if (it.items !== true) {
          if (schEvaluated && !schEvaluated.dynamicItems) {
            if (schEvaluated.items !== void 0) {
              it.items = util_1.mergeEvaluated.items(gen, schEvaluated.items, it.items);
            }
          } else {
            const items = gen.var("items", (0, codegen_1._)`${source}.evaluated.items`);
            it.items = util_1.mergeEvaluated.items(gen, items, it.items, codegen_1.Name);
          }
        }
      }
    }
    exports.callRef = callRef;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/core/index.js
var require_core2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var id_1 = require_id();
    var ref_1 = require_ref();
    var core = [
      "$schema",
      "$id",
      "$defs",
      "$vocabulary",
      { keyword: "$comment" },
      "definitions",
      id_1.default,
      ref_1.default
    ];
    exports.default = core;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitNumber.js
var require_limitNumber = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitNumber.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      maximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      minimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      exclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      exclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`must be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    var def = {
      keyword: Object.keys(KWDs),
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        cxt.fail$data((0, codegen_1._)`${data} ${KWDs[keyword].fail} ${schemaCode} || isNaN(${data})`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/multipleOf.js
var require_multipleOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/multipleOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must be multiple of ${schemaCode}`,
      params: ({ schemaCode }) => (0, codegen_1._)`{multipleOf: ${schemaCode}}`
    };
    var def = {
      keyword: "multipleOf",
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, it } = cxt;
        const prec = it.opts.multipleOfPrecision;
        const res = gen.let("res");
        const invalid = prec ? (0, codegen_1._)`Math.abs(Math.round(${res}) - ${res}) > 1e-${prec}` : (0, codegen_1._)`${res} !== parseInt(${res})`;
        cxt.fail$data((0, codegen_1._)`(${schemaCode} === 0 || (${res} = ${data}/${schemaCode}, ${invalid}))`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitLength.js
var require_limitLength = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitLength.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var ucs2length_1 = require_ucs2length();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxLength" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} characters`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxLength", "minLength"],
      type: "string",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode, it } = cxt;
        const op = keyword === "maxLength" ? codegen_1.operators.GT : codegen_1.operators.LT;
        const len = it.opts.unicode === false ? (0, codegen_1._)`${data}.length` : (0, codegen_1._)`${(0, util_1.useFunc)(cxt.gen, ucs2length_1.default)}(${data})`;
        cxt.fail$data((0, codegen_1._)`${len} ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/pattern.js
var require_pattern = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/pattern.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var util_1 = require_util();
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match pattern "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{pattern: ${schemaCode}}`
    };
    var def = {
      keyword: "pattern",
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const u = it.opts.unicodeRegExp ? "u" : "";
        if ($data) {
          const { regExp } = it.opts.code;
          const regExpCode = regExp.code === "new RegExp" ? (0, codegen_1._)`new RegExp` : (0, util_1.useFunc)(gen, regExp);
          const valid = gen.let("valid");
          gen.try(() => gen.assign(valid, (0, codegen_1._)`${regExpCode}(${schemaCode}, ${u}).test(${data})`), () => gen.assign(valid, false));
          cxt.fail$data((0, codegen_1._)`!${valid}`);
        } else {
          const regExp = (0, code_1.usePattern)(cxt, schema);
          cxt.fail$data((0, codegen_1._)`!${regExp}.test(${data})`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitProperties.js
var require_limitProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxProperties" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} properties`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxProperties", "minProperties"],
      type: "object",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxProperties" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`Object.keys(${data}).length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/required.js
var require_required = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/required.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { missingProperty } }) => (0, codegen_1.str)`must have required property '${missingProperty}'`,
      params: ({ params: { missingProperty } }) => (0, codegen_1._)`{missingProperty: ${missingProperty}}`
    };
    var def = {
      keyword: "required",
      type: "object",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, schema, schemaCode, data, $data, it } = cxt;
        const { opts } = it;
        if (!$data && schema.length === 0)
          return;
        const useLoop = schema.length >= opts.loopRequired;
        if (it.allErrors)
          allErrorsMode();
        else
          exitOnErrorMode();
        if (opts.strictRequired) {
          const props = cxt.parentSchema.properties;
          const { definedProperties } = cxt.it;
          for (const requiredKey of schema) {
            if ((props === null || props === void 0 ? void 0 : props[requiredKey]) === void 0 && !definedProperties.has(requiredKey)) {
              const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
              const msg = `required property "${requiredKey}" is not defined at "${schemaPath}" (strictRequired)`;
              (0, util_1.checkStrictMode)(it, msg, it.opts.strictRequired);
            }
          }
        }
        function allErrorsMode() {
          if (useLoop || $data) {
            cxt.block$data(codegen_1.nil, loopAllRequired);
          } else {
            for (const prop of schema) {
              (0, code_1.checkReportMissingProp)(cxt, prop);
            }
          }
        }
        function exitOnErrorMode() {
          const missing = gen.let("missing");
          if (useLoop || $data) {
            const valid = gen.let("valid", true);
            cxt.block$data(valid, () => loopUntilMissing(missing, valid));
            cxt.ok(valid);
          } else {
            gen.if((0, code_1.checkMissingProp)(cxt, schema, missing));
            (0, code_1.reportMissingProp)(cxt, missing);
            gen.else();
          }
        }
        function loopAllRequired() {
          gen.forOf("prop", schemaCode, (prop) => {
            cxt.setParams({ missingProperty: prop });
            gen.if((0, code_1.noPropertyInData)(gen, data, prop, opts.ownProperties), () => cxt.error());
          });
        }
        function loopUntilMissing(missing, valid) {
          cxt.setParams({ missingProperty: missing });
          gen.forOf(missing, schemaCode, () => {
            gen.assign(valid, (0, code_1.propertyInData)(gen, data, missing, opts.ownProperties));
            gen.if((0, codegen_1.not)(valid), () => {
              cxt.error();
              gen.break();
            });
          }, codegen_1.nil);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitItems.js
var require_limitItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxItems" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} items`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxItems", "minItems"],
      type: "array",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxItems" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`${data}.length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// node_modules/ajv/dist/vocabularies/validation/uniqueItems.js
var require_uniqueItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/uniqueItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dataType_1 = require_dataType();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: ({ params: { i, j } }) => (0, codegen_1.str)`must NOT have duplicate items (items ## ${j} and ${i} are identical)`,
      params: ({ params: { i, j } }) => (0, codegen_1._)`{i: ${i}, j: ${j}}`
    };
    var def = {
      keyword: "uniqueItems",
      type: "array",
      schemaType: "boolean",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, parentSchema, schemaCode, it } = cxt;
        if (!$data && !schema)
          return;
        const valid = gen.let("valid");
        const itemTypes = parentSchema.items ? (0, dataType_1.getSchemaTypes)(parentSchema.items) : [];
        cxt.block$data(valid, validateUniqueItems, (0, codegen_1._)`${schemaCode} === false`);
        cxt.ok(valid);
        function validateUniqueItems() {
          const i = gen.let("i", (0, codegen_1._)`${data}.length`);
          const j = gen.let("j");
          cxt.setParams({ i, j });
          gen.assign(valid, true);
          gen.if((0, codegen_1._)`${i} > 1`, () => (canOptimize() ? loopN : loopN2)(i, j));
        }
        function canOptimize() {
          return itemTypes.length > 0 && !itemTypes.some((t) => t === "object" || t === "array");
        }
        function loopN(i, j) {
          const item = gen.name("item");
          const wrongType = (0, dataType_1.checkDataTypes)(itemTypes, item, it.opts.strictNumbers, dataType_1.DataType.Wrong);
          const indices = gen.const("indices", (0, codegen_1._)`{}`);
          gen.for((0, codegen_1._)`;${i}--;`, () => {
            gen.let(item, (0, codegen_1._)`${data}[${i}]`);
            gen.if(wrongType, (0, codegen_1._)`continue`);
            if (itemTypes.length > 1)
              gen.if((0, codegen_1._)`typeof ${item} == "string"`, (0, codegen_1._)`${item} += "_"`);
            gen.if((0, codegen_1._)`typeof ${indices}[${item}] == "number"`, () => {
              gen.assign(j, (0, codegen_1._)`${indices}[${item}]`);
              cxt.error();
              gen.assign(valid, false).break();
            }).code((0, codegen_1._)`${indices}[${item}] = ${i}`);
          });
        }
        function loopN2(i, j) {
          const eql = (0, util_1.useFunc)(gen, equal_1.default);
          const outer = gen.name("outer");
          gen.label(outer).for((0, codegen_1._)`;${i}--;`, () => gen.for((0, codegen_1._)`${j} = ${i}; ${j}--;`, () => gen.if((0, codegen_1._)`${eql}(${data}[${i}], ${data}[${j}])`, () => {
            cxt.error();
            gen.assign(valid, false).break(outer);
          })));
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/const.js
var require_const = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/const.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to constant",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValue: ${schemaCode}}`
    };
    var def = {
      keyword: "const",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schemaCode, schema } = cxt;
        if ($data || schema && typeof schema == "object") {
          cxt.fail$data((0, codegen_1._)`!${(0, util_1.useFunc)(gen, equal_1.default)}(${data}, ${schemaCode})`);
        } else {
          cxt.fail((0, codegen_1._)`${schema} !== ${data}`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/enum.js
var require_enum = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/enum.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to one of the allowed values",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValues: ${schemaCode}}`
    };
    var def = {
      keyword: "enum",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        if (!$data && schema.length === 0)
          throw new Error("enum must have non-empty array");
        const useLoop = schema.length >= it.opts.loopEnum;
        let eql;
        const getEql = () => eql !== null && eql !== void 0 ? eql : eql = (0, util_1.useFunc)(gen, equal_1.default);
        let valid;
        if (useLoop || $data) {
          valid = gen.let("valid");
          cxt.block$data(valid, loopEnum);
        } else {
          if (!Array.isArray(schema))
            throw new Error("ajv implementation error");
          const vSchema = gen.const("vSchema", schemaCode);
          valid = (0, codegen_1.or)(...schema.map((_x, i) => equalCode(vSchema, i)));
        }
        cxt.pass(valid);
        function loopEnum() {
          gen.assign(valid, false);
          gen.forOf("v", schemaCode, (v) => gen.if((0, codegen_1._)`${getEql()}(${data}, ${v})`, () => gen.assign(valid, true).break()));
        }
        function equalCode(vSchema, i) {
          const sch = schema[i];
          return typeof sch === "object" && sch !== null ? (0, codegen_1._)`${getEql()}(${data}, ${vSchema}[${i}])` : (0, codegen_1._)`${data} === ${sch}`;
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/index.js
var require_validation = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var limitNumber_1 = require_limitNumber();
    var multipleOf_1 = require_multipleOf();
    var limitLength_1 = require_limitLength();
    var pattern_1 = require_pattern();
    var limitProperties_1 = require_limitProperties();
    var required_1 = require_required();
    var limitItems_1 = require_limitItems();
    var uniqueItems_1 = require_uniqueItems();
    var const_1 = require_const();
    var enum_1 = require_enum();
    var validation = [
      // number
      limitNumber_1.default,
      multipleOf_1.default,
      // string
      limitLength_1.default,
      pattern_1.default,
      // object
      limitProperties_1.default,
      required_1.default,
      // array
      limitItems_1.default,
      uniqueItems_1.default,
      // any
      { keyword: "type", schemaType: ["string", "array"] },
      { keyword: "nullable", schemaType: "boolean" },
      const_1.default,
      enum_1.default
    ];
    exports.default = validation;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/additionalItems.js
var require_additionalItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/additionalItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateAdditionalItems = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "additionalItems",
      type: "array",
      schemaType: ["boolean", "object"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { parentSchema, it } = cxt;
        const { items } = parentSchema;
        if (!Array.isArray(items)) {
          (0, util_1.checkStrictMode)(it, '"additionalItems" is ignored when "items" is not an array of schemas');
          return;
        }
        validateAdditionalItems(cxt, items);
      }
    };
    function validateAdditionalItems(cxt, items) {
      const { gen, schema, data, keyword, it } = cxt;
      it.items = true;
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      if (schema === false) {
        cxt.setParams({ len: items.length });
        cxt.pass((0, codegen_1._)`${len} <= ${items.length}`);
      } else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
        const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items.length}`);
        gen.if((0, codegen_1.not)(valid), () => validateItems(valid));
        cxt.ok(valid);
      }
      function validateItems(valid) {
        gen.forRange("i", items.length, len, (i) => {
          cxt.subschema({ keyword, dataProp: i, dataPropType: util_1.Type.Num }, valid);
          if (!it.allErrors)
            gen.if((0, codegen_1.not)(valid), () => gen.break());
        });
      }
    }
    exports.validateAdditionalItems = validateAdditionalItems;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/items.js
var require_items = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/items.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateTuple = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "array", "boolean"],
      before: "uniqueItems",
      code(cxt) {
        const { schema, it } = cxt;
        if (Array.isArray(schema))
          return validateTuple(cxt, "additionalItems", schema);
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    function validateTuple(cxt, extraItems, schArr = cxt.schema) {
      const { gen, parentSchema, data, keyword, it } = cxt;
      checkStrictTuple(parentSchema);
      if (it.opts.unevaluated && schArr.length && it.items !== true) {
        it.items = util_1.mergeEvaluated.items(gen, schArr.length, it.items);
      }
      const valid = gen.name("valid");
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      schArr.forEach((sch, i) => {
        if ((0, util_1.alwaysValidSchema)(it, sch))
          return;
        gen.if((0, codegen_1._)`${len} > ${i}`, () => cxt.subschema({
          keyword,
          schemaProp: i,
          dataProp: i
        }, valid));
        cxt.ok(valid);
      });
      function checkStrictTuple(sch) {
        const { opts, errSchemaPath } = it;
        const l = schArr.length;
        const fullTuple = l === sch.minItems && (l === sch.maxItems || sch[extraItems] === false);
        if (opts.strictTuples && !fullTuple) {
          const msg = `"${keyword}" is ${l}-tuple, but minItems or maxItems/${extraItems} are not specified or different at path "${errSchemaPath}"`;
          (0, util_1.checkStrictMode)(it, msg, opts.strictTuples);
        }
      }
    }
    exports.validateTuple = validateTuple;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/prefixItems.js
var require_prefixItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/prefixItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var items_1 = require_items();
    var def = {
      keyword: "prefixItems",
      type: "array",
      schemaType: ["array"],
      before: "uniqueItems",
      code: (cxt) => (0, items_1.validateTuple)(cxt, "items")
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/items2020.js
var require_items2020 = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/items2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var additionalItems_1 = require_additionalItems();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { schema, parentSchema, it } = cxt;
        const { prefixItems } = parentSchema;
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        if (prefixItems)
          (0, additionalItems_1.validateAdditionalItems)(cxt, prefixItems);
        else
          cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/contains.js
var require_contains = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/contains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1.str)`must contain at least ${min} valid item(s)` : (0, codegen_1.str)`must contain at least ${min} and no more than ${max} valid item(s)`,
      params: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1._)`{minContains: ${min}}` : (0, codegen_1._)`{minContains: ${min}, maxContains: ${max}}`
    };
    var def = {
      keyword: "contains",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        let min;
        let max;
        const { minContains, maxContains } = parentSchema;
        if (it.opts.next) {
          min = minContains === void 0 ? 1 : minContains;
          max = maxContains;
        } else {
          min = 1;
        }
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        cxt.setParams({ min, max });
        if (max === void 0 && min === 0) {
          (0, util_1.checkStrictMode)(it, `"minContains" == 0 without "maxContains": "contains" keyword ignored`);
          return;
        }
        if (max !== void 0 && min > max) {
          (0, util_1.checkStrictMode)(it, `"minContains" > "maxContains" is always invalid`);
          cxt.fail();
          return;
        }
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          let cond = (0, codegen_1._)`${len} >= ${min}`;
          if (max !== void 0)
            cond = (0, codegen_1._)`${cond} && ${len} <= ${max}`;
          cxt.pass(cond);
          return;
        }
        it.items = true;
        const valid = gen.name("valid");
        if (max === void 0 && min === 1) {
          validateItems(valid, () => gen.if(valid, () => gen.break()));
        } else if (min === 0) {
          gen.let(valid, true);
          if (max !== void 0)
            gen.if((0, codegen_1._)`${data}.length > 0`, validateItemsWithCount);
        } else {
          gen.let(valid, false);
          validateItemsWithCount();
        }
        cxt.result(valid, () => cxt.reset());
        function validateItemsWithCount() {
          const schValid = gen.name("_valid");
          const count = gen.let("count", 0);
          validateItems(schValid, () => gen.if(schValid, () => checkLimits(count)));
        }
        function validateItems(_valid, block) {
          gen.forRange("i", 0, len, (i) => {
            cxt.subschema({
              keyword: "contains",
              dataProp: i,
              dataPropType: util_1.Type.Num,
              compositeRule: true
            }, _valid);
            block();
          });
        }
        function checkLimits(count) {
          gen.code((0, codegen_1._)`${count}++`);
          if (max === void 0) {
            gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true).break());
          } else {
            gen.if((0, codegen_1._)`${count} > ${max}`, () => gen.assign(valid, false).break());
            if (min === 1)
              gen.assign(valid, true);
            else
              gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true));
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/dependencies.js
var require_dependencies = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/dependencies.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateSchemaDeps = exports.validatePropertyDeps = exports.error = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    exports.error = {
      message: ({ params: { property, depsCount, deps } }) => {
        const property_ies = depsCount === 1 ? "property" : "properties";
        return (0, codegen_1.str)`must have ${property_ies} ${deps} when property ${property} is present`;
      },
      params: ({ params: { property, depsCount, deps, missingProperty } }) => (0, codegen_1._)`{property: ${property},
    missingProperty: ${missingProperty},
    depsCount: ${depsCount},
    deps: ${deps}}`
      // TODO change to reference
    };
    var def = {
      keyword: "dependencies",
      type: "object",
      schemaType: "object",
      error: exports.error,
      code(cxt) {
        const [propDeps, schDeps] = splitDependencies(cxt);
        validatePropertyDeps(cxt, propDeps);
        validateSchemaDeps(cxt, schDeps);
      }
    };
    function splitDependencies({ schema }) {
      const propertyDeps = {};
      const schemaDeps = {};
      for (const key in schema) {
        if (key === "__proto__")
          continue;
        const deps = Array.isArray(schema[key]) ? propertyDeps : schemaDeps;
        deps[key] = schema[key];
      }
      return [propertyDeps, schemaDeps];
    }
    function validatePropertyDeps(cxt, propertyDeps = cxt.schema) {
      const { gen, data, it } = cxt;
      if (Object.keys(propertyDeps).length === 0)
        return;
      const missing = gen.let("missing");
      for (const prop in propertyDeps) {
        const deps = propertyDeps[prop];
        if (deps.length === 0)
          continue;
        const hasProperty = (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties);
        cxt.setParams({
          property: prop,
          depsCount: deps.length,
          deps: deps.join(", ")
        });
        if (it.allErrors) {
          gen.if(hasProperty, () => {
            for (const depProp of deps) {
              (0, code_1.checkReportMissingProp)(cxt, depProp);
            }
          });
        } else {
          gen.if((0, codegen_1._)`${hasProperty} && (${(0, code_1.checkMissingProp)(cxt, deps, missing)})`);
          (0, code_1.reportMissingProp)(cxt, missing);
          gen.else();
        }
      }
    }
    exports.validatePropertyDeps = validatePropertyDeps;
    function validateSchemaDeps(cxt, schemaDeps = cxt.schema) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      for (const prop in schemaDeps) {
        if ((0, util_1.alwaysValidSchema)(it, schemaDeps[prop]))
          continue;
        gen.if(
          (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties),
          () => {
            const schCxt = cxt.subschema({ keyword, schemaProp: prop }, valid);
            cxt.mergeValidEvaluated(schCxt, valid);
          },
          () => gen.var(valid, true)
          // TODO var
        );
        cxt.ok(valid);
      }
    }
    exports.validateSchemaDeps = validateSchemaDeps;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/propertyNames.js
var require_propertyNames = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/propertyNames.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "property name must be valid",
      params: ({ params }) => (0, codegen_1._)`{propertyName: ${params.propertyName}}`
    };
    var def = {
      keyword: "propertyNames",
      type: "object",
      schemaType: ["object", "boolean"],
      error,
      code(cxt) {
        const { gen, schema, data, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        const valid = gen.name("valid");
        gen.forIn("key", data, (key) => {
          cxt.setParams({ propertyName: key });
          cxt.subschema({
            keyword: "propertyNames",
            data: key,
            dataTypes: ["string"],
            propertyName: key,
            compositeRule: true
          }, valid);
          gen.if((0, codegen_1.not)(valid), () => {
            cxt.error(true);
            if (!it.allErrors)
              gen.break();
          });
        });
        cxt.ok(valid);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js
var require_additionalProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var util_1 = require_util();
    var error = {
      message: "must NOT have additional properties",
      params: ({ params }) => (0, codegen_1._)`{additionalProperty: ${params.additionalProperty}}`
    };
    var def = {
      keyword: "additionalProperties",
      type: ["object"],
      schemaType: ["boolean", "object"],
      allowUndefined: true,
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, opts } = it;
        it.props = true;
        if (opts.removeAdditional !== "all" && (0, util_1.alwaysValidSchema)(it, schema))
          return;
        const props = (0, code_1.allSchemaProperties)(parentSchema.properties);
        const patProps = (0, code_1.allSchemaProperties)(parentSchema.patternProperties);
        checkAdditionalProperties();
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function checkAdditionalProperties() {
          gen.forIn("key", data, (key) => {
            if (!props.length && !patProps.length)
              additionalPropertyCode(key);
            else
              gen.if(isAdditional(key), () => additionalPropertyCode(key));
          });
        }
        function isAdditional(key) {
          let definedProp;
          if (props.length > 8) {
            const propsSchema = (0, util_1.schemaRefOrVal)(it, parentSchema.properties, "properties");
            definedProp = (0, code_1.isOwnProperty)(gen, propsSchema, key);
          } else if (props.length) {
            definedProp = (0, codegen_1.or)(...props.map((p) => (0, codegen_1._)`${key} === ${p}`));
          } else {
            definedProp = codegen_1.nil;
          }
          if (patProps.length) {
            definedProp = (0, codegen_1.or)(definedProp, ...patProps.map((p) => (0, codegen_1._)`${(0, code_1.usePattern)(cxt, p)}.test(${key})`));
          }
          return (0, codegen_1.not)(definedProp);
        }
        function deleteAdditional(key) {
          gen.code((0, codegen_1._)`delete ${data}[${key}]`);
        }
        function additionalPropertyCode(key) {
          if (opts.removeAdditional === "all" || opts.removeAdditional && schema === false) {
            deleteAdditional(key);
            return;
          }
          if (schema === false) {
            cxt.setParams({ additionalProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
            const valid = gen.name("valid");
            if (opts.removeAdditional === "failing") {
              applyAdditionalSchema(key, valid, false);
              gen.if((0, codegen_1.not)(valid), () => {
                cxt.reset();
                deleteAdditional(key);
              });
            } else {
              applyAdditionalSchema(key, valid);
              if (!allErrors)
                gen.if((0, codegen_1.not)(valid), () => gen.break());
            }
          }
        }
        function applyAdditionalSchema(key, valid, errors) {
          const subschema = {
            keyword: "additionalProperties",
            dataProp: key,
            dataPropType: util_1.Type.Str
          };
          if (errors === false) {
            Object.assign(subschema, {
              compositeRule: true,
              createErrors: false,
              allErrors: false
            });
          }
          cxt.subschema(subschema, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/properties.js
var require_properties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/properties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var validate_1 = require_validate();
    var code_1 = require_code2();
    var util_1 = require_util();
    var additionalProperties_1 = require_additionalProperties();
    var def = {
      keyword: "properties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        if (it.opts.removeAdditional === "all" && parentSchema.additionalProperties === void 0) {
          additionalProperties_1.default.code(new validate_1.KeywordCxt(it, additionalProperties_1.default, "additionalProperties"));
        }
        const allProps = (0, code_1.allSchemaProperties)(schema);
        for (const prop of allProps) {
          it.definedProperties.add(prop);
        }
        if (it.opts.unevaluated && allProps.length && it.props !== true) {
          it.props = util_1.mergeEvaluated.props(gen, (0, util_1.toHash)(allProps), it.props);
        }
        const properties = allProps.filter((p) => !(0, util_1.alwaysValidSchema)(it, schema[p]));
        if (properties.length === 0)
          return;
        const valid = gen.name("valid");
        for (const prop of properties) {
          if (hasDefault(prop)) {
            applyPropertySchema(prop);
          } else {
            gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties));
            applyPropertySchema(prop);
            if (!it.allErrors)
              gen.else().var(valid, true);
            gen.endIf();
          }
          cxt.it.definedProperties.add(prop);
          cxt.ok(valid);
        }
        function hasDefault(prop) {
          return it.opts.useDefaults && !it.compositeRule && schema[prop].default !== void 0;
        }
        function applyPropertySchema(prop) {
          cxt.subschema({
            keyword: "properties",
            schemaProp: prop,
            dataProp: prop
          }, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/patternProperties.js
var require_patternProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/patternProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var util_2 = require_util();
    var def = {
      keyword: "patternProperties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, data, parentSchema, it } = cxt;
        const { opts } = it;
        const patterns = (0, code_1.allSchemaProperties)(schema);
        const alwaysValidPatterns = patterns.filter((p) => (0, util_1.alwaysValidSchema)(it, schema[p]));
        if (patterns.length === 0 || alwaysValidPatterns.length === patterns.length && (!it.opts.unevaluated || it.props === true)) {
          return;
        }
        const checkProperties = opts.strictSchema && !opts.allowMatchingProperties && parentSchema.properties;
        const valid = gen.name("valid");
        if (it.props !== true && !(it.props instanceof codegen_1.Name)) {
          it.props = (0, util_2.evaluatedPropsToName)(gen, it.props);
        }
        const { props } = it;
        validatePatternProperties();
        function validatePatternProperties() {
          for (const pat of patterns) {
            if (checkProperties)
              checkMatchingProperties(pat);
            if (it.allErrors) {
              validateProperties(pat);
            } else {
              gen.var(valid, true);
              validateProperties(pat);
              gen.if(valid);
            }
          }
        }
        function checkMatchingProperties(pat) {
          for (const prop in checkProperties) {
            if (new RegExp(pat).test(prop)) {
              (0, util_1.checkStrictMode)(it, `property ${prop} matches pattern ${pat} (use allowMatchingProperties)`);
            }
          }
        }
        function validateProperties(pat) {
          gen.forIn("key", data, (key) => {
            gen.if((0, codegen_1._)`${(0, code_1.usePattern)(cxt, pat)}.test(${key})`, () => {
              const alwaysValid = alwaysValidPatterns.includes(pat);
              if (!alwaysValid) {
                cxt.subschema({
                  keyword: "patternProperties",
                  schemaProp: pat,
                  dataProp: key,
                  dataPropType: util_2.Type.Str
                }, valid);
              }
              if (it.opts.unevaluated && props !== true) {
                gen.assign((0, codegen_1._)`${props}[${key}]`, true);
              } else if (!alwaysValid && !it.allErrors) {
                gen.if((0, codegen_1.not)(valid), () => gen.break());
              }
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/not.js
var require_not = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/not.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "not",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      code(cxt) {
        const { gen, schema, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          cxt.fail();
          return;
        }
        const valid = gen.name("valid");
        cxt.subschema({
          keyword: "not",
          compositeRule: true,
          createErrors: false,
          allErrors: false
        }, valid);
        cxt.failResult(valid, () => cxt.reset(), () => cxt.error());
      },
      error: { message: "must NOT be valid" }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/anyOf.js
var require_anyOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/anyOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var def = {
      keyword: "anyOf",
      schemaType: "array",
      trackErrors: true,
      code: code_1.validateUnion,
      error: { message: "must match a schema in anyOf" }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/oneOf.js
var require_oneOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/oneOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "must match exactly one schema in oneOf",
      params: ({ params }) => (0, codegen_1._)`{passingSchemas: ${params.passing}}`
    };
    var def = {
      keyword: "oneOf",
      schemaType: "array",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        if (it.opts.discriminator && parentSchema.discriminator)
          return;
        const schArr = schema;
        const valid = gen.let("valid", false);
        const passing = gen.let("passing", null);
        const schValid = gen.name("_valid");
        cxt.setParams({ passing });
        gen.block(validateOneOf);
        cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
        function validateOneOf() {
          schArr.forEach((sch, i) => {
            let schCxt;
            if ((0, util_1.alwaysValidSchema)(it, sch)) {
              gen.var(schValid, true);
            } else {
              schCxt = cxt.subschema({
                keyword: "oneOf",
                schemaProp: i,
                compositeRule: true
              }, schValid);
            }
            if (i > 0) {
              gen.if((0, codegen_1._)`${schValid} && ${valid}`).assign(valid, false).assign(passing, (0, codegen_1._)`[${passing}, ${i}]`).else();
            }
            gen.if(schValid, () => {
              gen.assign(valid, true);
              gen.assign(passing, i);
              if (schCxt)
                cxt.mergeEvaluated(schCxt, codegen_1.Name);
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/allOf.js
var require_allOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/allOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "allOf",
      schemaType: "array",
      code(cxt) {
        const { gen, schema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        const valid = gen.name("valid");
        schema.forEach((sch, i) => {
          if ((0, util_1.alwaysValidSchema)(it, sch))
            return;
          const schCxt = cxt.subschema({ keyword: "allOf", schemaProp: i }, valid);
          cxt.ok(valid);
          cxt.mergeEvaluated(schCxt);
        });
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/if.js
var require_if = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/if.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params }) => (0, codegen_1.str)`must match "${params.ifClause}" schema`,
      params: ({ params }) => (0, codegen_1._)`{failingKeyword: ${params.ifClause}}`
    };
    var def = {
      keyword: "if",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, parentSchema, it } = cxt;
        if (parentSchema.then === void 0 && parentSchema.else === void 0) {
          (0, util_1.checkStrictMode)(it, '"if" without "then" and "else" is ignored');
        }
        const hasThen = hasSchema(it, "then");
        const hasElse = hasSchema(it, "else");
        if (!hasThen && !hasElse)
          return;
        const valid = gen.let("valid", true);
        const schValid = gen.name("_valid");
        validateIf();
        cxt.reset();
        if (hasThen && hasElse) {
          const ifClause = gen.let("ifClause");
          cxt.setParams({ ifClause });
          gen.if(schValid, validateClause("then", ifClause), validateClause("else", ifClause));
        } else if (hasThen) {
          gen.if(schValid, validateClause("then"));
        } else {
          gen.if((0, codegen_1.not)(schValid), validateClause("else"));
        }
        cxt.pass(valid, () => cxt.error(true));
        function validateIf() {
          const schCxt = cxt.subschema({
            keyword: "if",
            compositeRule: true,
            createErrors: false,
            allErrors: false
          }, schValid);
          cxt.mergeEvaluated(schCxt);
        }
        function validateClause(keyword, ifClause) {
          return () => {
            const schCxt = cxt.subschema({ keyword }, schValid);
            gen.assign(valid, schValid);
            cxt.mergeValidEvaluated(schCxt, valid);
            if (ifClause)
              gen.assign(ifClause, (0, codegen_1._)`${keyword}`);
            else
              cxt.setParams({ ifClause: keyword });
          };
        }
      }
    };
    function hasSchema(it, keyword) {
      const schema = it.schema[keyword];
      return schema !== void 0 && !(0, util_1.alwaysValidSchema)(it, schema);
    }
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/thenElse.js
var require_thenElse = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/thenElse.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["then", "else"],
      schemaType: ["object", "boolean"],
      code({ keyword, parentSchema, it }) {
        if (parentSchema.if === void 0)
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "if" is ignored`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/index.js
var require_applicator = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var additionalItems_1 = require_additionalItems();
    var prefixItems_1 = require_prefixItems();
    var items_1 = require_items();
    var items2020_1 = require_items2020();
    var contains_1 = require_contains();
    var dependencies_1 = require_dependencies();
    var propertyNames_1 = require_propertyNames();
    var additionalProperties_1 = require_additionalProperties();
    var properties_1 = require_properties();
    var patternProperties_1 = require_patternProperties();
    var not_1 = require_not();
    var anyOf_1 = require_anyOf();
    var oneOf_1 = require_oneOf();
    var allOf_1 = require_allOf();
    var if_1 = require_if();
    var thenElse_1 = require_thenElse();
    function getApplicator(draft2020 = false) {
      const applicator = [
        // any
        not_1.default,
        anyOf_1.default,
        oneOf_1.default,
        allOf_1.default,
        if_1.default,
        thenElse_1.default,
        // object
        propertyNames_1.default,
        additionalProperties_1.default,
        dependencies_1.default,
        properties_1.default,
        patternProperties_1.default
      ];
      if (draft2020)
        applicator.push(prefixItems_1.default, items2020_1.default);
      else
        applicator.push(additionalItems_1.default, items_1.default);
      applicator.push(contains_1.default);
      return applicator;
    }
    exports.default = getApplicator;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/dynamicAnchor.js
var require_dynamicAnchor = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/dynamicAnchor.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.dynamicAnchor = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var ref_1 = require_ref();
    var def = {
      keyword: "$dynamicAnchor",
      schemaType: "string",
      code: (cxt) => dynamicAnchor(cxt, cxt.schema)
    };
    function dynamicAnchor(cxt, anchor) {
      const { gen, it } = cxt;
      it.schemaEnv.root.dynamicAnchors[anchor] = true;
      const v = (0, codegen_1._)`${names_1.default.dynamicAnchors}${(0, codegen_1.getProperty)(anchor)}`;
      const validate = it.errSchemaPath === "#" ? it.validateName : _getValidate(cxt);
      gen.if((0, codegen_1._)`!${v}`, () => gen.assign(v, validate));
    }
    exports.dynamicAnchor = dynamicAnchor;
    function _getValidate(cxt) {
      const { schemaEnv, schema, self } = cxt.it;
      const { root, baseId, localRefs, meta } = schemaEnv.root;
      const { schemaId } = self.opts;
      const sch = new compile_1.SchemaEnv({ schema, schemaId, root, baseId, localRefs, meta });
      compile_1.compileSchema.call(self, sch);
      return (0, ref_1.getValidate)(cxt, sch);
    }
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/dynamicRef.js
var require_dynamicRef = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/dynamicRef.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.dynamicRef = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var ref_1 = require_ref();
    var def = {
      keyword: "$dynamicRef",
      schemaType: "string",
      code: (cxt) => dynamicRef(cxt, cxt.schema)
    };
    function dynamicRef(cxt, ref) {
      const { gen, keyword, it } = cxt;
      if (ref[0] !== "#")
        throw new Error(`"${keyword}" only supports hash fragment reference`);
      const anchor = ref.slice(1);
      if (it.allErrors) {
        _dynamicRef();
      } else {
        const valid = gen.let("valid", false);
        _dynamicRef(valid);
        cxt.ok(valid);
      }
      function _dynamicRef(valid) {
        if (it.schemaEnv.root.dynamicAnchors[anchor]) {
          const v = gen.let("_v", (0, codegen_1._)`${names_1.default.dynamicAnchors}${(0, codegen_1.getProperty)(anchor)}`);
          gen.if(v, _callRef(v, valid), _callRef(it.validateName, valid));
        } else {
          _callRef(it.validateName, valid)();
        }
      }
      function _callRef(validate, valid) {
        return valid ? () => gen.block(() => {
          (0, ref_1.callRef)(cxt, validate);
          gen.let(valid, true);
        }) : () => (0, ref_1.callRef)(cxt, validate);
      }
    }
    exports.dynamicRef = dynamicRef;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/recursiveAnchor.js
var require_recursiveAnchor = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/recursiveAnchor.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicAnchor_1 = require_dynamicAnchor();
    var util_1 = require_util();
    var def = {
      keyword: "$recursiveAnchor",
      schemaType: "boolean",
      code(cxt) {
        if (cxt.schema)
          (0, dynamicAnchor_1.dynamicAnchor)(cxt, "");
        else
          (0, util_1.checkStrictMode)(cxt.it, "$recursiveAnchor: false is ignored");
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/recursiveRef.js
var require_recursiveRef = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/recursiveRef.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicRef_1 = require_dynamicRef();
    var def = {
      keyword: "$recursiveRef",
      schemaType: "string",
      code: (cxt) => (0, dynamicRef_1.dynamicRef)(cxt, cxt.schema)
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/index.js
var require_dynamic = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicAnchor_1 = require_dynamicAnchor();
    var dynamicRef_1 = require_dynamicRef();
    var recursiveAnchor_1 = require_recursiveAnchor();
    var recursiveRef_1 = require_recursiveRef();
    var dynamic = [dynamicAnchor_1.default, dynamicRef_1.default, recursiveAnchor_1.default, recursiveRef_1.default];
    exports.default = dynamic;
  }
});

// node_modules/ajv/dist/vocabularies/validation/dependentRequired.js
var require_dependentRequired = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/dependentRequired.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependencies_1 = require_dependencies();
    var def = {
      keyword: "dependentRequired",
      type: "object",
      schemaType: "object",
      error: dependencies_1.error,
      code: (cxt) => (0, dependencies_1.validatePropertyDeps)(cxt)
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/dependentSchemas.js
var require_dependentSchemas = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/dependentSchemas.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependencies_1 = require_dependencies();
    var def = {
      keyword: "dependentSchemas",
      type: "object",
      schemaType: "object",
      code: (cxt) => (0, dependencies_1.validateSchemaDeps)(cxt)
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitContains.js
var require_limitContains = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitContains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["maxContains", "minContains"],
      type: "array",
      schemaType: "number",
      code({ keyword, parentSchema, it }) {
        if (parentSchema.contains === void 0) {
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "contains" is ignored`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/next.js
var require_next = __commonJS({
  "node_modules/ajv/dist/vocabularies/next.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependentRequired_1 = require_dependentRequired();
    var dependentSchemas_1 = require_dependentSchemas();
    var limitContains_1 = require_limitContains();
    var next = [dependentRequired_1.default, dependentSchemas_1.default, limitContains_1.default];
    exports.default = next;
  }
});

// node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedProperties.js
var require_unevaluatedProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var error = {
      message: "must NOT have unevaluated properties",
      params: ({ params }) => (0, codegen_1._)`{unevaluatedProperty: ${params.unevaluatedProperty}}`
    };
    var def = {
      keyword: "unevaluatedProperties",
      type: "object",
      schemaType: ["boolean", "object"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, props } = it;
        if (props instanceof codegen_1.Name) {
          gen.if((0, codegen_1._)`${props} !== true`, () => gen.forIn("key", data, (key) => gen.if(unevaluatedDynamic(props, key), () => unevaluatedPropCode(key))));
        } else if (props !== true) {
          gen.forIn("key", data, (key) => props === void 0 ? unevaluatedPropCode(key) : gen.if(unevaluatedStatic(props, key), () => unevaluatedPropCode(key)));
        }
        it.props = true;
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function unevaluatedPropCode(key) {
          if (schema === false) {
            cxt.setParams({ unevaluatedProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (!(0, util_1.alwaysValidSchema)(it, schema)) {
            const valid = gen.name("valid");
            cxt.subschema({
              keyword: "unevaluatedProperties",
              dataProp: key,
              dataPropType: util_1.Type.Str
            }, valid);
            if (!allErrors)
              gen.if((0, codegen_1.not)(valid), () => gen.break());
          }
        }
        function unevaluatedDynamic(evaluatedProps, key) {
          return (0, codegen_1._)`!${evaluatedProps} || !${evaluatedProps}[${key}]`;
        }
        function unevaluatedStatic(evaluatedProps, key) {
          const ps = [];
          for (const p in evaluatedProps) {
            if (evaluatedProps[p] === true)
              ps.push((0, codegen_1._)`${key} !== ${p}`);
          }
          return (0, codegen_1.and)(...ps);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedItems.js
var require_unevaluatedItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "unevaluatedItems",
      type: "array",
      schemaType: ["boolean", "object"],
      error,
      code(cxt) {
        const { gen, schema, data, it } = cxt;
        const items = it.items || 0;
        if (items === true)
          return;
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        if (schema === false) {
          cxt.setParams({ len: items });
          cxt.fail((0, codegen_1._)`${len} > ${items}`);
        } else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
          const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items}`);
          gen.if((0, codegen_1.not)(valid), () => validateItems(valid, items));
          cxt.ok(valid);
        }
        it.items = true;
        function validateItems(valid, from) {
          gen.forRange("i", from, len, (i) => {
            cxt.subschema({ keyword: "unevaluatedItems", dataProp: i, dataPropType: util_1.Type.Num }, valid);
            if (!it.allErrors)
              gen.if((0, codegen_1.not)(valid), () => gen.break());
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/unevaluated/index.js
var require_unevaluated = __commonJS({
  "node_modules/ajv/dist/vocabularies/unevaluated/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var unevaluatedProperties_1 = require_unevaluatedProperties();
    var unevaluatedItems_1 = require_unevaluatedItems();
    var unevaluated = [unevaluatedProperties_1.default, unevaluatedItems_1.default];
    exports.default = unevaluated;
  }
});

// node_modules/ajv/dist/vocabularies/format/format.js
var require_format = __commonJS({
  "node_modules/ajv/dist/vocabularies/format/format.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match format "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{format: ${schemaCode}}`
    };
    var def = {
      keyword: "format",
      type: ["number", "string"],
      schemaType: "string",
      $data: true,
      error,
      code(cxt, ruleType) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const { opts, errSchemaPath, schemaEnv, self } = it;
        if (!opts.validateFormats)
          return;
        if ($data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fDef = gen.const("fDef", (0, codegen_1._)`${fmts}[${schemaCode}]`);
          const fType = gen.let("fType");
          const format = gen.let("format");
          gen.if((0, codegen_1._)`typeof ${fDef} == "object" && !(${fDef} instanceof RegExp)`, () => gen.assign(fType, (0, codegen_1._)`${fDef}.type || "string"`).assign(format, (0, codegen_1._)`${fDef}.validate`), () => gen.assign(fType, (0, codegen_1._)`"string"`).assign(format, fDef));
          cxt.fail$data((0, codegen_1.or)(unknownFmt(), invalidFmt()));
          function unknownFmt() {
            if (opts.strictSchema === false)
              return codegen_1.nil;
            return (0, codegen_1._)`${schemaCode} && !${format}`;
          }
          function invalidFmt() {
            const callFormat = schemaEnv.$async ? (0, codegen_1._)`(${fDef}.async ? await ${format}(${data}) : ${format}(${data}))` : (0, codegen_1._)`${format}(${data})`;
            const validData = (0, codegen_1._)`(typeof ${format} == "function" ? ${callFormat} : ${format}.test(${data}))`;
            return (0, codegen_1._)`${format} && ${format} !== true && ${fType} === ${ruleType} && !${validData}`;
          }
        }
        function validateFormat() {
          const formatDef = self.formats[schema];
          if (!formatDef) {
            unknownFormat();
            return;
          }
          if (formatDef === true)
            return;
          const [fmtType, format, fmtRef] = getFormat(formatDef);
          if (fmtType === ruleType)
            cxt.pass(validCondition());
          function unknownFormat() {
            if (opts.strictSchema === false) {
              self.logger.warn(unknownMsg());
              return;
            }
            throw new Error(unknownMsg());
            function unknownMsg() {
              return `unknown format "${schema}" ignored in schema at path "${errSchemaPath}"`;
            }
          }
          function getFormat(fmtDef) {
            const code = fmtDef instanceof RegExp ? (0, codegen_1.regexpCode)(fmtDef) : opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(schema)}` : void 0;
            const fmt = gen.scopeValue("formats", { key: schema, ref: fmtDef, code });
            if (typeof fmtDef == "object" && !(fmtDef instanceof RegExp)) {
              return [fmtDef.type || "string", fmtDef.validate, (0, codegen_1._)`${fmt}.validate`];
            }
            return ["string", fmtDef, fmt];
          }
          function validCondition() {
            if (typeof formatDef == "object" && !(formatDef instanceof RegExp) && formatDef.async) {
              if (!schemaEnv.$async)
                throw new Error("async format in sync schema");
              return (0, codegen_1._)`await ${fmtRef}(${data})`;
            }
            return typeof format == "function" ? (0, codegen_1._)`${fmtRef}(${data})` : (0, codegen_1._)`${fmtRef}.test(${data})`;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/format/index.js
var require_format2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/format/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var format_1 = require_format();
    var format = [format_1.default];
    exports.default = format;
  }
});

// node_modules/ajv/dist/vocabularies/metadata.js
var require_metadata = __commonJS({
  "node_modules/ajv/dist/vocabularies/metadata.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.contentVocabulary = exports.metadataVocabulary = void 0;
    exports.metadataVocabulary = [
      "title",
      "description",
      "default",
      "deprecated",
      "readOnly",
      "writeOnly",
      "examples"
    ];
    exports.contentVocabulary = [
      "contentMediaType",
      "contentEncoding",
      "contentSchema"
    ];
  }
});

// node_modules/ajv/dist/vocabularies/draft2020.js
var require_draft2020 = __commonJS({
  "node_modules/ajv/dist/vocabularies/draft2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var dynamic_1 = require_dynamic();
    var next_1 = require_next();
    var unevaluated_1 = require_unevaluated();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft2020Vocabularies = [
      dynamic_1.default,
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(true),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary,
      next_1.default,
      unevaluated_1.default
    ];
    exports.default = draft2020Vocabularies;
  }
});

// node_modules/ajv/dist/vocabularies/discriminator/types.js
var require_types = __commonJS({
  "node_modules/ajv/dist/vocabularies/discriminator/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiscrError = void 0;
    var DiscrError;
    (function(DiscrError2) {
      DiscrError2["Tag"] = "tag";
      DiscrError2["Mapping"] = "mapping";
    })(DiscrError || (exports.DiscrError = DiscrError = {}));
  }
});

// node_modules/ajv/dist/vocabularies/discriminator/index.js
var require_discriminator = __commonJS({
  "node_modules/ajv/dist/vocabularies/discriminator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var types_1 = require_types();
    var compile_1 = require_compile();
    var ref_error_1 = require_ref_error();
    var util_1 = require_util();
    var error = {
      message: ({ params: { discrError, tagName } }) => discrError === types_1.DiscrError.Tag ? `tag "${tagName}" must be string` : `value of tag "${tagName}" must be in oneOf`,
      params: ({ params: { discrError, tag, tagName } }) => (0, codegen_1._)`{error: ${discrError}, tag: ${tagName}, tagValue: ${tag}}`
    };
    var def = {
      keyword: "discriminator",
      type: "object",
      schemaType: "object",
      error,
      code(cxt) {
        const { gen, data, schema, parentSchema, it } = cxt;
        const { oneOf } = parentSchema;
        if (!it.opts.discriminator) {
          throw new Error("discriminator: requires discriminator option");
        }
        const tagName = schema.propertyName;
        if (typeof tagName != "string")
          throw new Error("discriminator: requires propertyName");
        if (schema.mapping)
          throw new Error("discriminator: mapping is not supported");
        if (!oneOf)
          throw new Error("discriminator: requires oneOf keyword");
        const valid = gen.let("valid", false);
        const tag = gen.const("tag", (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(tagName)}`);
        gen.if((0, codegen_1._)`typeof ${tag} == "string"`, () => validateMapping(), () => cxt.error(false, { discrError: types_1.DiscrError.Tag, tag, tagName }));
        cxt.ok(valid);
        function validateMapping() {
          const mapping = getMapping();
          gen.if(false);
          for (const tagValue in mapping) {
            gen.elseIf((0, codegen_1._)`${tag} === ${tagValue}`);
            gen.assign(valid, applyTagSchema(mapping[tagValue]));
          }
          gen.else();
          cxt.error(false, { discrError: types_1.DiscrError.Mapping, tag, tagName });
          gen.endIf();
        }
        function applyTagSchema(schemaProp) {
          const _valid = gen.name("valid");
          const schCxt = cxt.subschema({ keyword: "oneOf", schemaProp }, _valid);
          cxt.mergeEvaluated(schCxt, codegen_1.Name);
          return _valid;
        }
        function getMapping() {
          var _a;
          const oneOfMapping = {};
          const topRequired = hasRequired(parentSchema);
          let tagRequired = true;
          for (let i = 0; i < oneOf.length; i++) {
            let sch = oneOf[i];
            if ((sch === null || sch === void 0 ? void 0 : sch.$ref) && !(0, util_1.schemaHasRulesButRef)(sch, it.self.RULES)) {
              const ref = sch.$ref;
              sch = compile_1.resolveRef.call(it.self, it.schemaEnv.root, it.baseId, ref);
              if (sch instanceof compile_1.SchemaEnv)
                sch = sch.schema;
              if (sch === void 0)
                throw new ref_error_1.default(it.opts.uriResolver, it.baseId, ref);
            }
            const propSch = (_a = sch === null || sch === void 0 ? void 0 : sch.properties) === null || _a === void 0 ? void 0 : _a[tagName];
            if (typeof propSch != "object") {
              throw new Error(`discriminator: oneOf subschemas (or referenced schemas) must have "properties/${tagName}"`);
            }
            tagRequired = tagRequired && (topRequired || hasRequired(sch));
            addMappings(propSch, i);
          }
          if (!tagRequired)
            throw new Error(`discriminator: "${tagName}" must be required`);
          return oneOfMapping;
          function hasRequired({ required }) {
            return Array.isArray(required) && required.includes(tagName);
          }
          function addMappings(sch, i) {
            if (sch.const) {
              addMapping(sch.const, i);
            } else if (sch.enum) {
              for (const tagValue of sch.enum) {
                addMapping(tagValue, i);
              }
            } else {
              throw new Error(`discriminator: "properties/${tagName}" must have "const" or "enum"`);
            }
          }
          function addMapping(tagValue, i) {
            if (typeof tagValue != "string" || tagValue in oneOfMapping) {
              throw new Error(`discriminator: "${tagName}" values must be unique strings`);
            }
            oneOfMapping[tagValue] = i;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/schema.json
var require_schema = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/schema.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/schema",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/core": true,
        "https://json-schema.org/draft/2020-12/vocab/applicator": true,
        "https://json-schema.org/draft/2020-12/vocab/unevaluated": true,
        "https://json-schema.org/draft/2020-12/vocab/validation": true,
        "https://json-schema.org/draft/2020-12/vocab/meta-data": true,
        "https://json-schema.org/draft/2020-12/vocab/format-annotation": true,
        "https://json-schema.org/draft/2020-12/vocab/content": true
      },
      $dynamicAnchor: "meta",
      title: "Core and Validation specifications meta-schema",
      allOf: [
        { $ref: "meta/core" },
        { $ref: "meta/applicator" },
        { $ref: "meta/unevaluated" },
        { $ref: "meta/validation" },
        { $ref: "meta/meta-data" },
        { $ref: "meta/format-annotation" },
        { $ref: "meta/content" }
      ],
      type: ["object", "boolean"],
      $comment: "This meta-schema also defines keywords that have appeared in previous drafts in order to prevent incompatible extensions as they remain in common use.",
      properties: {
        definitions: {
          $comment: '"definitions" has been replaced by "$defs".',
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          deprecated: true,
          default: {}
        },
        dependencies: {
          $comment: '"dependencies" has been split and replaced by "dependentSchemas" and "dependentRequired" in order to serve their differing semantics.',
          type: "object",
          additionalProperties: {
            anyOf: [{ $dynamicRef: "#meta" }, { $ref: "meta/validation#/$defs/stringArray" }]
          },
          deprecated: true,
          default: {}
        },
        $recursiveAnchor: {
          $comment: '"$recursiveAnchor" has been replaced by "$dynamicAnchor".',
          $ref: "meta/core#/$defs/anchorString",
          deprecated: true
        },
        $recursiveRef: {
          $comment: '"$recursiveRef" has been replaced by "$dynamicRef".',
          $ref: "meta/core#/$defs/uriReferenceString",
          deprecated: true
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/applicator.json
var require_applicator2 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/applicator.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/applicator",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/applicator": true
      },
      $dynamicAnchor: "meta",
      title: "Applicator vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        prefixItems: { $ref: "#/$defs/schemaArray" },
        items: { $dynamicRef: "#meta" },
        contains: { $dynamicRef: "#meta" },
        additionalProperties: { $dynamicRef: "#meta" },
        properties: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependentSchemas: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          default: {}
        },
        propertyNames: { $dynamicRef: "#meta" },
        if: { $dynamicRef: "#meta" },
        then: { $dynamicRef: "#meta" },
        else: { $dynamicRef: "#meta" },
        allOf: { $ref: "#/$defs/schemaArray" },
        anyOf: { $ref: "#/$defs/schemaArray" },
        oneOf: { $ref: "#/$defs/schemaArray" },
        not: { $dynamicRef: "#meta" }
      },
      $defs: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $dynamicRef: "#meta" }
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/unevaluated.json
var require_unevaluated2 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/unevaluated.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/unevaluated",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/unevaluated": true
      },
      $dynamicAnchor: "meta",
      title: "Unevaluated applicator vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        unevaluatedItems: { $dynamicRef: "#meta" },
        unevaluatedProperties: { $dynamicRef: "#meta" }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/content.json
var require_content = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/content.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/content",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/content": true
      },
      $dynamicAnchor: "meta",
      title: "Content vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        contentEncoding: { type: "string" },
        contentMediaType: { type: "string" },
        contentSchema: { $dynamicRef: "#meta" }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/core.json
var require_core3 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/core.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/core",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/core": true
      },
      $dynamicAnchor: "meta",
      title: "Core vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        $id: {
          $ref: "#/$defs/uriReferenceString",
          $comment: "Non-empty fragments not allowed.",
          pattern: "^[^#]*#?$"
        },
        $schema: { $ref: "#/$defs/uriString" },
        $ref: { $ref: "#/$defs/uriReferenceString" },
        $anchor: { $ref: "#/$defs/anchorString" },
        $dynamicRef: { $ref: "#/$defs/uriReferenceString" },
        $dynamicAnchor: { $ref: "#/$defs/anchorString" },
        $vocabulary: {
          type: "object",
          propertyNames: { $ref: "#/$defs/uriString" },
          additionalProperties: {
            type: "boolean"
          }
        },
        $comment: {
          type: "string"
        },
        $defs: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" }
        }
      },
      $defs: {
        anchorString: {
          type: "string",
          pattern: "^[A-Za-z_][-A-Za-z0-9._]*$"
        },
        uriString: {
          type: "string",
          format: "uri"
        },
        uriReferenceString: {
          type: "string",
          format: "uri-reference"
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/format-annotation.json
var require_format_annotation = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/format-annotation.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/format-annotation",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/format-annotation": true
      },
      $dynamicAnchor: "meta",
      title: "Format vocabulary meta-schema for annotation results",
      type: ["object", "boolean"],
      properties: {
        format: { type: "string" }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/meta-data.json
var require_meta_data = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/meta-data.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/meta-data",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/meta-data": true
      },
      $dynamicAnchor: "meta",
      title: "Meta-data vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        deprecated: {
          type: "boolean",
          default: false
        },
        readOnly: {
          type: "boolean",
          default: false
        },
        writeOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/validation.json
var require_validation2 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/validation.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/validation",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/validation": true
      },
      $dynamicAnchor: "meta",
      title: "Validation vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        type: {
          anyOf: [
            { $ref: "#/$defs/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/$defs/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        const: true,
        enum: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/$defs/nonNegativeInteger" },
        minLength: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        maxItems: { $ref: "#/$defs/nonNegativeInteger" },
        minItems: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        maxContains: { $ref: "#/$defs/nonNegativeInteger" },
        minContains: {
          $ref: "#/$defs/nonNegativeInteger",
          default: 1
        },
        maxProperties: { $ref: "#/$defs/nonNegativeInteger" },
        minProperties: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        required: { $ref: "#/$defs/stringArray" },
        dependentRequired: {
          type: "object",
          additionalProperties: {
            $ref: "#/$defs/stringArray"
          }
        }
      },
      $defs: {
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          $ref: "#/$defs/nonNegativeInteger",
          default: 0
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/index.js
var require_json_schema_2020_12 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var metaSchema = require_schema();
    var applicator = require_applicator2();
    var unevaluated = require_unevaluated2();
    var content = require_content();
    var core = require_core3();
    var format = require_format_annotation();
    var metadata = require_meta_data();
    var validation = require_validation2();
    var META_SUPPORT_DATA = ["/properties"];
    function addMetaSchema2020($data) {
      ;
      [
        metaSchema,
        applicator,
        unevaluated,
        content,
        core,
        with$data(this, format),
        metadata,
        with$data(this, validation)
      ].forEach((sch) => this.addMetaSchema(sch, void 0, false));
      return this;
      function with$data(ajv, sch) {
        return $data ? ajv.$dataMetaSchema(sch, META_SUPPORT_DATA) : sch;
      }
    }
    exports.default = addMetaSchema2020;
  }
});

// node_modules/ajv/dist/2020.js
var require__ = __commonJS({
  "node_modules/ajv/dist/2020.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv2020 = void 0;
    var core_1 = require_core();
    var draft2020_1 = require_draft2020();
    var discriminator_1 = require_discriminator();
    var json_schema_2020_12_1 = require_json_schema_2020_12();
    var META_SCHEMA_ID = "https://json-schema.org/draft/2020-12/schema";
    var Ajv20202 = class extends core_1.default {
      constructor(opts = {}) {
        super({
          ...opts,
          dynamicRef: true,
          next: true,
          unevaluated: true
        });
      }
      _addVocabularies() {
        super._addVocabularies();
        draft2020_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        const { $data, meta } = this.opts;
        if (!meta)
          return;
        json_schema_2020_12_1.default.call(this, $data);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv2020 = Ajv20202;
    module.exports = exports = Ajv20202;
    module.exports.Ajv2020 = Ajv20202;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv20202;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// node_modules/ajv-formats/dist/formats.js
var require_formats = __commonJS({
  "node_modules/ajv-formats/dist/formats.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
    function fmtDef(validate, compare) {
      return { validate, compare };
    }
    exports.fullFormats = {
      // date: http://tools.ietf.org/html/rfc3339#section-5.6
      date: fmtDef(date, compareDate),
      // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
      time: fmtDef(getTime(true), compareTime),
      "date-time": fmtDef(getDateTime(true), compareDateTime),
      "iso-time": fmtDef(getTime(), compareIsoTime),
      "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
      // duration: https://tools.ietf.org/html/rfc3339#appendix-A
      duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
      uri,
      "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
      // uri-template: https://tools.ietf.org/html/rfc6570
      "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
      // For the source: https://gist.github.com/dperini/729294
      // For test cases: https://mathiasbynens.be/demo/url-regex
      url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
      email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
      hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
      // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
      ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
      ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
      regex,
      // uuid: http://tools.ietf.org/html/rfc4122
      uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
      // JSON-pointer: https://tools.ietf.org/html/rfc6901
      // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
      "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
      "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
      // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
      "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
      // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
      // byte: https://github.com/miguelmota/is-base64
      byte,
      // signed 32 bit integer
      int32: { type: "number", validate: validateInt32 },
      // signed 64 bit integer
      int64: { type: "number", validate: validateInt64 },
      // C-type float
      float: { type: "number", validate: validateNumber },
      // C-type double
      double: { type: "number", validate: validateNumber },
      // hint to the UI to hide input strings
      password: true,
      // unchecked string payload
      binary: true
    };
    exports.fastFormats = {
      ...exports.fullFormats,
      date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
      time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
      "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
      "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
      "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
      // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
      uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
      "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
      // email (sources from jsen validator):
      // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
      // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
      email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
    };
    exports.formatNames = Object.keys(exports.fullFormats);
    function isLeapYear(year) {
      return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    }
    var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
    var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function date(str) {
      const matches = DATE.exec(str);
      if (!matches)
        return false;
      const year = +matches[1];
      const month = +matches[2];
      const day = +matches[3];
      return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
    }
    function compareDate(d1, d2) {
      if (!(d1 && d2))
        return void 0;
      if (d1 > d2)
        return 1;
      if (d1 < d2)
        return -1;
      return 0;
    }
    var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
    function getTime(strictTimeZone) {
      return function time(str) {
        const matches = TIME.exec(str);
        if (!matches)
          return false;
        const hr = +matches[1];
        const min = +matches[2];
        const sec = +matches[3];
        const tz = matches[4];
        const tzSign = matches[5] === "-" ? -1 : 1;
        const tzH = +(matches[6] || 0);
        const tzM = +(matches[7] || 0);
        if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
          return false;
        if (hr <= 23 && min <= 59 && sec < 60)
          return true;
        const utcMin = min - tzM * tzSign;
        const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
        return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
      };
    }
    function compareTime(s1, s2) {
      if (!(s1 && s2))
        return void 0;
      const t1 = (/* @__PURE__ */ new Date("2020-01-01T" + s1)).valueOf();
      const t2 = (/* @__PURE__ */ new Date("2020-01-01T" + s2)).valueOf();
      if (!(t1 && t2))
        return void 0;
      return t1 - t2;
    }
    function compareIsoTime(t1, t2) {
      if (!(t1 && t2))
        return void 0;
      const a1 = TIME.exec(t1);
      const a2 = TIME.exec(t2);
      if (!(a1 && a2))
        return void 0;
      t1 = a1[1] + a1[2] + a1[3];
      t2 = a2[1] + a2[2] + a2[3];
      if (t1 > t2)
        return 1;
      if (t1 < t2)
        return -1;
      return 0;
    }
    var DATE_TIME_SEPARATOR = /t|\s/i;
    function getDateTime(strictTimeZone) {
      const time = getTime(strictTimeZone);
      return function date_time(str) {
        const dateTime = str.split(DATE_TIME_SEPARATOR);
        return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
      };
    }
    function compareDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const d1 = new Date(dt1).valueOf();
      const d2 = new Date(dt2).valueOf();
      if (!(d1 && d2))
        return void 0;
      return d1 - d2;
    }
    function compareIsoDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
      const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
      const res = compareDate(d1, d2);
      if (res === void 0)
        return void 0;
      return res || compareTime(t1, t2);
    }
    var NOT_URI_FRAGMENT = /\/|:/;
    var URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
    function uri(str) {
      return NOT_URI_FRAGMENT.test(str) && URI.test(str);
    }
    var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
    function byte(str) {
      BYTE.lastIndex = 0;
      return BYTE.test(str);
    }
    var MIN_INT32 = -(2 ** 31);
    var MAX_INT32 = 2 ** 31 - 1;
    function validateInt32(value) {
      return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
    }
    function validateInt64(value) {
      return Number.isInteger(value);
    }
    function validateNumber() {
      return true;
    }
    var Z_ANCHOR = /[^\\]\\Z/;
    function regex(str) {
      if (Z_ANCHOR.test(str))
        return false;
      try {
        new RegExp(str);
        return true;
      } catch (e) {
        return false;
      }
    }
  }
});

// node_modules/ajv/dist/vocabularies/draft7.js
var require_draft7 = __commonJS({
  "node_modules/ajv/dist/vocabularies/draft7.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft7Vocabularies = [
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary
    ];
    exports.default = draft7Vocabularies;
  }
});

// node_modules/ajv/dist/refs/json-schema-draft-07.json
var require_json_schema_draft_07 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-draft-07.json"(exports, module) {
    module.exports = {
      $schema: "http://json-schema.org/draft-07/schema#",
      $id: "http://json-schema.org/draft-07/schema#",
      title: "Core schema meta-schema",
      definitions: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $ref: "#" }
        },
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          allOf: [{ $ref: "#/definitions/nonNegativeInteger" }, { default: 0 }]
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      },
      type: ["object", "boolean"],
      properties: {
        $id: {
          type: "string",
          format: "uri-reference"
        },
        $schema: {
          type: "string",
          format: "uri"
        },
        $ref: {
          type: "string",
          format: "uri-reference"
        },
        $comment: {
          type: "string"
        },
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        readOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/definitions/nonNegativeInteger" },
        minLength: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        additionalItems: { $ref: "#" },
        items: {
          anyOf: [{ $ref: "#" }, { $ref: "#/definitions/schemaArray" }],
          default: true
        },
        maxItems: { $ref: "#/definitions/nonNegativeInteger" },
        minItems: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        contains: { $ref: "#" },
        maxProperties: { $ref: "#/definitions/nonNegativeInteger" },
        minProperties: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        required: { $ref: "#/definitions/stringArray" },
        additionalProperties: { $ref: "#" },
        definitions: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        properties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependencies: {
          type: "object",
          additionalProperties: {
            anyOf: [{ $ref: "#" }, { $ref: "#/definitions/stringArray" }]
          }
        },
        propertyNames: { $ref: "#" },
        const: true,
        enum: {
          type: "array",
          items: true,
          minItems: 1,
          uniqueItems: true
        },
        type: {
          anyOf: [
            { $ref: "#/definitions/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/definitions/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        format: { type: "string" },
        contentMediaType: { type: "string" },
        contentEncoding: { type: "string" },
        if: { $ref: "#" },
        then: { $ref: "#" },
        else: { $ref: "#" },
        allOf: { $ref: "#/definitions/schemaArray" },
        anyOf: { $ref: "#/definitions/schemaArray" },
        oneOf: { $ref: "#/definitions/schemaArray" },
        not: { $ref: "#" }
      },
      default: true
    };
  }
});

// node_modules/ajv/dist/ajv.js
var require_ajv = __commonJS({
  "node_modules/ajv/dist/ajv.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv = void 0;
    var core_1 = require_core();
    var draft7_1 = require_draft7();
    var discriminator_1 = require_discriminator();
    var draft7MetaSchema = require_json_schema_draft_07();
    var META_SUPPORT_DATA = ["/properties"];
    var META_SCHEMA_ID = "http://json-schema.org/draft-07/schema";
    var Ajv = class extends core_1.default {
      _addVocabularies() {
        super._addVocabularies();
        draft7_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        if (!this.opts.meta)
          return;
        const metaSchema = this.opts.$data ? this.$dataMetaSchema(draft7MetaSchema, META_SUPPORT_DATA) : draft7MetaSchema;
        this.addMetaSchema(metaSchema, META_SCHEMA_ID, false);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv = Ajv;
    module.exports = exports = Ajv;
    module.exports.Ajv = Ajv;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// node_modules/ajv-formats/dist/limit.js
var require_limit = __commonJS({
  "node_modules/ajv-formats/dist/limit.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatLimitDefinition = void 0;
    var ajv_1 = require_ajv();
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      formatMaximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      formatMinimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      formatExclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      formatExclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`should be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    exports.formatLimitDefinition = {
      keyword: Object.keys(KWDs),
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, keyword, it } = cxt;
        const { opts, self } = it;
        if (!opts.validateFormats)
          return;
        const fCxt = new ajv_1.KeywordCxt(it, self.RULES.all.format.definition, "format");
        if (fCxt.$data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fmt = gen.const("fmt", (0, codegen_1._)`${fmts}[${fCxt.schemaCode}]`);
          cxt.fail$data((0, codegen_1.or)((0, codegen_1._)`typeof ${fmt} != "object"`, (0, codegen_1._)`${fmt} instanceof RegExp`, (0, codegen_1._)`typeof ${fmt}.compare != "function"`, compareCode(fmt)));
        }
        function validateFormat() {
          const format = fCxt.schema;
          const fmtDef = self.formats[format];
          if (!fmtDef || fmtDef === true)
            return;
          if (typeof fmtDef != "object" || fmtDef instanceof RegExp || typeof fmtDef.compare != "function") {
            throw new Error(`"${keyword}": format "${format}" does not define "compare" function`);
          }
          const fmt = gen.scopeValue("formats", {
            key: format,
            ref: fmtDef,
            code: opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(format)}` : void 0
          });
          cxt.fail$data(compareCode(fmt));
        }
        function compareCode(fmt) {
          return (0, codegen_1._)`${fmt}.compare(${data}, ${schemaCode}) ${KWDs[keyword].fail} 0`;
        }
      },
      dependencies: ["format"]
    };
    var formatLimitPlugin = (ajv) => {
      ajv.addKeyword(exports.formatLimitDefinition);
      return ajv;
    };
    exports.default = formatLimitPlugin;
  }
});

// node_modules/ajv-formats/dist/index.js
var require_dist = __commonJS({
  "node_modules/ajv-formats/dist/index.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var formats_1 = require_formats();
    var limit_1 = require_limit();
    var codegen_1 = require_codegen();
    var fullName = new codegen_1.Name("fullFormats");
    var fastName = new codegen_1.Name("fastFormats");
    var formatsPlugin = (ajv, opts = { keywords: true }) => {
      if (Array.isArray(opts)) {
        addFormats2(ajv, opts, formats_1.fullFormats, fullName);
        return ajv;
      }
      const [formats, exportName] = opts.mode === "fast" ? [formats_1.fastFormats, fastName] : [formats_1.fullFormats, fullName];
      const list = opts.formats || formats_1.formatNames;
      addFormats2(ajv, list, formats, exportName);
      if (opts.keywords)
        (0, limit_1.default)(ajv);
      return ajv;
    };
    formatsPlugin.get = (name, mode = "full") => {
      const formats = mode === "fast" ? formats_1.fastFormats : formats_1.fullFormats;
      const f = formats[name];
      if (!f)
        throw new Error(`Unknown format "${name}"`);
      return f;
    };
    function addFormats2(ajv, list, fs9, exportName) {
      var _a;
      var _b;
      (_a = (_b = ajv.opts.code).formats) !== null && _a !== void 0 ? _a : _b.formats = (0, codegen_1._)`require("ajv-formats/dist/formats").${exportName}`;
      for (const f of list)
        ajv.addFormat(f, fs9[f]);
    }
    module.exports = exports = formatsPlugin;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = formatsPlugin;
  }
});

// tools/scripts/assessment-action-register.mjs
import { spawnSync } from "node:child_process";
import { createHash as createHash5 } from "node:crypto";
import fs8 from "node:fs";
import path8 from "node:path";
import { fileURLToPath as fileURLToPath7 } from "node:url";
import { isDeepStrictEqual as isDeepStrictEqual2, parseArgs as parseArgs5 } from "node:util";

// tools/scripts/_lib/ajv-validator.mjs
var import__ = __toESM(require__(), 1);
var import_ajv_formats = __toESM(require_dist(), 1);

// tools/scripts/_lib/json.mjs
import fs from "node:fs";
var jsonCache = /* @__PURE__ */ new Map();
function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}
function canonicalJson(value) {
  return JSON.stringify(
    value,
    (_key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : item
  );
}
function readJsonCached(filePath) {
  if (!jsonCache.has(filePath)) {
    jsonCache.set(filePath, readJson(filePath));
  }
  return jsonCache.get(filePath);
}
function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}
`);
  jsonCache.delete(filePath);
}

// tools/scripts/_lib/ajv-validator.mjs
var validatorCache = /* @__PURE__ */ new Map();
function createAjv(options = {}) {
  const ajv = new import__.default({ allErrors: true, strict: false, ...options });
  (0, import_ajv_formats.default)(ajv);
  return ajv;
}
function loadValidator(schemaOrPath) {
  if (schemaOrPath && typeof schemaOrPath === "object") {
    return createAjv().compile(schemaOrPath);
  }
  if (!validatorCache.has(schemaOrPath)) {
    validatorCache.set(schemaOrPath, createAjv().compile(readJsonCached(schemaOrPath)));
  }
  return validatorCache.get(schemaOrPath);
}

// tools/scripts/assessment-cost.mjs
import { createHash as createHash4 } from "node:crypto";
import fs7 from "node:fs";
import path7 from "node:path";
import { fileURLToPath as fileURLToPath6 } from "node:url";
import { isDeepStrictEqual, parseArgs as parseArgs4 } from "node:util";

// tools/scripts/_lib/project-paths.mjs
import fs2 from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
var LAYOUT_SUBDIRS = ["assets", "contracts", "reviews", "_meta"];
var KNOWN_SUBDIRS = /* @__PURE__ */ new Set([...LAYOUT_SUBDIRS, "inputs", "pricing", "previews", "scratch"]);
var SEARCH_SUBDIRS = [
  "contracts",
  "reviews",
  "_meta",
  "assets",
  path.join("_meta", "pricing"),
  path.join("_meta", "previews"),
  path.join("_meta", "scratch"),
  path.join("_meta", "inputs")
];
function projectDirFromPath(fileOrDirPath) {
  const normalized = path.resolve(fileOrDirPath);
  const parts = normalized.split(path.sep);
  const aoIdx = parts.lastIndexOf("agent-output");
  if (aoIdx >= 0 && aoIdx + 1 < parts.length) {
    return parts.slice(0, aoIdx + 2).join(path.sep) || path.sep;
  }
  let dir = normalized;
  try {
    if (fs2.existsSync(normalized) && fs2.statSync(normalized).isFile()) {
      dir = path.dirname(normalized);
    } else if (path.extname(normalized)) {
      dir = path.dirname(normalized);
    }
  } catch {
    if (path.extname(normalized)) dir = path.dirname(normalized);
  }
  while (KNOWN_SUBDIRS.has(path.basename(dir))) {
    dir = path.dirname(dir);
  }
  return dir;
}
function isLayoutV2(projectDir) {
  return fs2.existsSync(path.join(projectDir, "_meta", "00-session-state.json")) || fs2.existsSync(path.join(projectDir, "contracts")) || fs2.existsSync(path.join(projectDir, "reviews"));
}
function resolveSessionStatePath(projectDir) {
  const pdir = projectDirFromPath(projectDir);
  const v2 = path.join(pdir, "_meta", "00-session-state.json");
  const v1 = path.join(pdir, "00-session-state.json");
  if (fs2.existsSync(v2)) return v2;
  if (fs2.existsSync(v1)) return v1;
  return isLayoutV2(pdir) ? v2 : v1;
}
function resolveInSubdir(projectDir, subdir, filename) {
  const pdir = projectDirFromPath(projectDir);
  const name = path.basename(filename);
  const v2 = path.join(pdir, subdir, name);
  const v1 = path.join(pdir, name);
  if (fs2.existsSync(v2)) return v2;
  if (fs2.existsSync(v1)) return v1;
  return isLayoutV2(pdir) ? v2 : v1;
}
var POLICY_FILE = /^(?:(?:04-(?:governance-constraints|policy-feasibility)|subscription-[1-9][0-9]*)\.json|assessment-step-(?:[1-9][0-9]*|3_5)\.(?:json|md))$/;
function privatePolicyContext(projectDir, filename, options = {}) {
  if (POLICY_FILE.test(filename)) {
    const pdir = projectDirFromPath(projectDir);
    const stateFile = resolveSessionStatePath(pdir);
    if (fs2.existsSync(stateFile)) {
      const state = readJson(stateFile);
      const record = state.decisions?.material_inputs?.azure_read_scope;
      if (record?.value?.scope_ref) {
        const reference = record.value.scope_ref;
        if (!/^[a-f0-9]{32}$/.test(reference)) throw new Error("Invalid private policy scope reference");
        const workspace = fs2.realpathSync(path.dirname(path.dirname(pdir)));
        const stateHome = options?.stateHome || process.env.XDG_STATE_HOME || path.join(os.homedir(), ".local", "state");
        if (!path.isAbsolute(stateHome)) throw new Error("Private policy state home must be absolute");
        const hash = (value) => crypto.createHash("sha256").update(canonicalJson(value)).digest("hex");
        const directory = path.join(stateHome, "apex", "policy", hash(workspace), reference);
        const inside = (parent, target2) => {
          const relative = path.relative(parent, target2);
          return relative === "" || !relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative);
        };
        if (inside(workspace, path.resolve(directory)) || fs2.realpathSync(directory) !== path.resolve(directory)) {
          throw new Error("Private policy storage must be outside the repository without symlinks");
        }
        const scopeFile = path.join(directory, "scope.json");
        const privateFile = (file) => {
          const metadata = fs2.lstatSync(file);
          if (!metadata.isFile() || process.platform !== "win32" && (metadata.mode & 63) !== 0) {
            throw new Error("Private policy evidence requires an owner-only regular file");
          }
        };
        privateFile(scopeFile);
        const scope = readJson(scopeFile);
        if (scope.project !== path.basename(pdir) || scope.workspace !== hash(workspace) || hash(scope) !== record.value.scope_sha256 || scope.authorized !== true || scope.policy_read_scope !== "subscription-and-inherited" || scope.request_id !== record.request_id || scope.owner !== record.owner || JSON.stringify(scope.environments) !== JSON.stringify(record.environments)) {
          throw new Error("Private policy scope is changed or differently authorized");
        }
        const target = path.join(directory, filename);
        if (fs2.existsSync(target)) privateFile(target);
        return { target, reference, scope, state, record };
      }
    }
  }
  return null;
}
function resolveContractPath(projectDir, filename, options = {}) {
  if (["04-governance-constraints.json", "04-policy-feasibility.json"].includes(filename)) {
    const context = privatePolicyContext(projectDir, filename, options);
    if (context) return context.target;
  }
  return resolveInSubdir(projectDir, "contracts", filename);
}
function resolveProjectFile(projectDir, relOrName) {
  const pdir = projectDirFromPath(projectDir);
  let rel = String(relOrName);
  const aoPrefixMatch = rel.match(/(?:^|[\\/])agent-output[\\/][^\\/]+[\\/](.+)$/);
  if (aoPrefixMatch) rel = aoPrefixMatch[1];
  const direct = path.resolve(pdir, rel);
  if (fs2.existsSync(direct)) return direct;
  for (const prefix of [
    path.join(pdir, "_meta", "inputs", rel),
    path.join(pdir, "_meta", rel),
    path.join(pdir, "_meta", "scratch", rel),
    path.join(pdir, "_meta", "pricing", rel),
    path.join(pdir, "_meta", "previews", rel)
  ]) {
    if (fs2.existsSync(prefix)) return prefix;
  }
  const name = path.basename(rel);
  for (const sub of SEARCH_SUBDIRS) {
    const candidate = path.join(pdir, sub, name);
    if (fs2.existsSync(candidate)) return candidate;
  }
  const rootCandidate = path.join(pdir, name);
  if (fs2.existsSync(rootCandidate)) return rootCandidate;
  return direct;
}
function projectRelativeEvidencePath(projectRoot, reference, workspaceRoot = path.resolve(import.meta.dirname, "../../..")) {
  if (typeof reference !== "string" || !reference.trim() || reference.includes("\0")) {
    throw new Error("Evidence reference must be a nonempty path string");
  }
  const project = fs2.realpathSync(projectRoot);
  let base = reference.startsWith("agent-output/") && path.basename(path.dirname(project)) === "agent-output" ? path.dirname(path.dirname(project)) : project;
  const workspaceReference = path.resolve(workspaceRoot, reference);
  const workspaceRelative = path.relative(project, workspaceReference);
  if (["agent-output/", "tools/", ".github/"].some((prefix) => reference.startsWith(prefix)) && workspaceRelative && workspaceRelative !== ".." && !workspaceRelative.startsWith(`..${path.sep}`) && !path.isAbsolute(workspaceRelative)) {
    base = workspaceRoot;
  }
  const relative = path.relative(project, path.resolve(base, reference));
  if (!relative || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error("Evidence must remain project-relative to the approved project root");
  }
  return relative.split(path.sep).join("/");
}

// tools/scripts/_lib/schema-loader.mjs
import fs3 from "node:fs";
import path2 from "node:path";
import { fileURLToPath } from "node:url";
var HERE = path2.dirname(fileURLToPath(import.meta.url));
var DEFAULT_SCHEMAS_DIRS = [
  path2.resolve(HERE, "../schemas"),
  path2.resolve(HERE, "../../schemas")
];
function resolveSchemaPath(schemaFileName, options = {}) {
  if (options.schemaPath) return path2.resolve(options.schemaPath);
  if (options.schemaDir) return path2.resolve(options.schemaDir, schemaFileName);
  const pluginRoot = (process.env.APEX_PLUGIN_ROOT || process.env.PLUGIN_ROOT || "").trim();
  if (pluginRoot) {
    for (const relDir of ["server/schemas", "tools/schemas"]) {
      const candidate = path2.resolve(pluginRoot, relDir, schemaFileName);
      if (fs3.existsSync(candidate)) return candidate;
    }
  }
  for (const dir of DEFAULT_SCHEMAS_DIRS) {
    const candidate = path2.resolve(dir, schemaFileName);
    if (fs3.existsSync(candidate)) return candidate;
  }
  return path2.resolve(DEFAULT_SCHEMAS_DIRS[1], schemaFileName);
}
function loadSchema(schemaFileName, options = {}) {
  if (options.schema && typeof options.schema === "object") {
    return options.schema;
  }
  const fullPath = resolveSchemaPath(schemaFileName, options);
  return JSON.parse(fs3.readFileSync(fullPath, "utf8"));
}

// tools/scripts/cost-estimate.mjs
import { createHash as createHash3, randomUUID as randomUUID2 } from "node:crypto";
import fs6 from "node:fs";
import path6 from "node:path";
import { fileURLToPath as fileURLToPath5 } from "node:url";
import { parseArgs as parseArgs3 } from "node:util";

// tools/scripts/fetch-retail-price-evidence.mjs
import { lstatSync, readFileSync, existsSync, readdirSync } from "node:fs";
import path4 from "node:path";
import { fileURLToPath as fileURLToPath3 } from "node:url";
import { createHash as createHash2 } from "node:crypto";
import { parseArgs } from "node:util";

// tools/scripts/_lib/pricing-evidence.mjs
import fs4 from "node:fs";
import os2 from "node:os";
import path3 from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath as fileURLToPath2 } from "node:url";
var PRICING_ROOT = path3.resolve(path3.dirname(fileURLToPath2(import.meta.url)), "../../..");
var sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
var stableJson = (value) => JSON.stringify(
  value,
  (_, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(
    Object.keys(item).sort().map((key) => [key, item[key]])
  ) : item
);
var digestObject = (value) => sha256(stableJson(value));
function rawPageBytes(page) {
  const bytes = page.raw_response_base64 === void 0 ? Buffer.from(page.raw_response, "utf8") : Buffer.from(page.raw_response_base64, "base64");
  if (page.raw_response_base64 !== void 0 && bytes.toString("base64") !== page.raw_response_base64 || bytes.toString("utf8") !== page.raw_response)
    throw new Error("Raw page byte encoding mismatch");
  return bytes;
}
var SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4));
function renameSyncAtomic(src, dst, maxAttempts = 8) {
  let lastErr;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      fs4.renameSync(src, dst);
      return;
    } catch (error) {
      lastErr = error;
      if (process.platform !== "win32" || !["EPERM", "EACCES", "EBUSY"].includes(error?.code)) {
        throw error;
      }
      Atomics.wait(SLEEP_BUF, 0, 0, Math.min(200, 15 * (attempt + 1)));
    }
  }
  throw lastErr;
}
function syncDirectory(directory) {
  if (process.platform === "win32") return;
  const fd = fs4.openSync(directory, "r");
  try {
    fs4.fsyncSync(fd);
  } catch (error) {
    if (!["EINVAL", "EPERM", "EBADF"].includes(error?.code)) throw error;
  } finally {
    fs4.closeSync(fd);
  }
}
function safePath(target) {
  const resolved = path3.resolve(target);
  let current = path3.parse(resolved).root;
  for (const part of resolved.slice(current.length).split(path3.sep)) {
    current = path3.join(current, part);
    try {
      if (fs4.lstatSync(current).isSymbolicLink()) throw new Error("Pricing paths must not contain symlinks");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return resolved;
}
function resolvePricingWorkspacePath(target, cwd = process.cwd()) {
  const directory = path3.resolve(cwd);
  const reference = target.replaceAll("\\", "/");
  if (path3.isAbsolute(target)) return path3.normalize(target);
  if (reference.startsWith("agent-output/")) {
    let ancestor = directory;
    while (path3.dirname(ancestor) !== ancestor) {
      if (path3.basename(ancestor) === "agent-output") return path3.resolve(path3.dirname(ancestor), target);
      ancestor = path3.dirname(ancestor);
    }
  }
  if (!path3.isAbsolute(target) && (directory === PRICING_ROOT || directory.startsWith(`${PRICING_ROOT}${path3.sep}`)) && /^(tools|\.github)\//.test(reference))
    return path3.resolve(PRICING_ROOT, target);
  return path3.resolve(directory, target);
}
function readSnapshot(target, reader2, cwd = process.cwd()) {
  const filename = safePath(resolvePricingWorkspacePath(target, cwd));
  if (reader2) {
    const bytes = Buffer.from(reader2(target));
    return { path: filename, reference: target, bytes, sha256: sha256(bytes), reader: reader2, cwd };
  }
  const fd = fs4.openSync(filename, fs4.constants.O_RDONLY | fs4.constants.O_NOFOLLOW);
  try {
    if (!fs4.fstatSync(fd).isFile()) throw new Error("Pricing input must be a regular file");
    const bytes = fs4.readFileSync(fd);
    return { path: filename, bytes, sha256: sha256(bytes) };
  } finally {
    fs4.closeSync(fd);
  }
}
function assertSnapshots(snapshots) {
  for (const snapshot of snapshots) {
    if (readSnapshot(snapshot.reference ?? snapshot.path, snapshot.reader, snapshot.cwd).sha256 !== snapshot.sha256)
      throw new Error("Pricing source changed during validation");
  }
}
function writeExclusive(target, bytes) {
  const filename = safePath(target);
  fs4.mkdirSync(path3.dirname(filename), { recursive: true });
  const staging = `${filename}.${randomUUID()}.pending`;
  const fd = fs4.openSync(staging, "wx", 384);
  try {
    fs4.writeFileSync(fd, bytes);
    fs4.fsyncSync(fd);
    fs4.closeSync(fd);
    fs4.linkSync(staging, filename);
    syncDirectory(path3.dirname(filename));
  } catch (error) {
    try {
      fs4.closeSync(fd);
    } catch {
    }
    throw error;
  } finally {
    fs4.unlinkSync(staging);
  }
}
function evidenceDirectoryPath(output) {
  const parent = path3.dirname(path3.resolve(output));
  const target = path3.basename(parent) === "pricing-evidence" ? parent : path3.join(parent, "pricing-evidence");
  return safePath(target);
}
function evidenceDirectory(output) {
  const directory = evidenceDirectoryPath(output);
  fs4.mkdirSync(directory, { recursive: true });
  return directory;
}
function acquirePricingLock(target) {
  const filename = safePath(target);
  let fd;
  try {
    fd = fs4.openSync(filename, "wx", 384);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const snapshot = readSnapshot(filename);
    let owner2;
    try {
      owner2 = JSON.parse(snapshot.bytes);
    } catch (cause) {
      throw new Error("Unrecognized pricing lock; preserve it for owner recovery", { cause });
    }
    if (owner2.schema_version !== "pricing-lock-v1" || !Number.isInteger(owner2.pid) || owner2.pid <= 0 || !owner2.token)
      throw new Error("Invalid pricing lock owner; existing file preserved", { cause: error });
    try {
      process.kill(owner2.pid, 0);
      throw new Error("Pricing operation already has a live owner", { cause: error });
    } catch (probe) {
      if (probe.code !== "ESRCH") throw probe;
    }
    const recoveryPath = `${filename}.recover`;
    const recovery = fs4.openSync(recoveryPath, "wx", 384);
    try {
      if (readSnapshot(filename).sha256 !== snapshot.sha256)
        throw new Error("Pricing lock ownership changed", { cause: error });
      fs4.unlinkSync(filename);
      fd = fs4.openSync(filename, "wx", 384);
    } finally {
      fs4.closeSync(recovery);
      fs4.unlinkSync(recoveryPath);
    }
  }
  const owner = {
    schema_version: "pricing-lock-v1",
    pid: process.pid,
    token: randomUUID(),
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  fs4.writeFileSync(fd, JSON.stringify(owner));
  fs4.fsyncSync(fd);
  return { fd, filename, token: owner.token };
}
function releasePricingLock(lock) {
  if (process.platform === "win32") {
    let shouldUnlink = false;
    try {
      const owner = JSON.parse(readSnapshot(lock.filename).bytes);
      shouldUnlink = owner.schema_version === "pricing-lock-v1" && owner.token === lock.token && owner.pid === process.pid;
    } finally {
      fs4.closeSync(lock.fd);
    }
    if (shouldUnlink) {
      try {
        fs4.unlinkSync(lock.filename);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
    return;
  }
  try {
    const owner = JSON.parse(readSnapshot(lock.filename).bytes);
    if (owner.schema_version === "pricing-lock-v1" && owner.token === lock.token && owner.pid === process.pid)
      fs4.unlinkSync(lock.filename);
  } finally {
    fs4.closeSync(lock.fd);
  }
}
function withLedger(output, operation) {
  const directory = evidenceDirectory(output);
  const filename = path3.join(directory, "request-ledger.json");
  const lock = `${filename}.lock`;
  const ownership = acquirePricingLock(lock);
  try {
    const ledger = fs4.existsSync(filename) ? JSON.parse(readSnapshot(filename).bytes) : { schema_version: "pricing-request-ledger-v1", attempts: [] };
    if (ledger.schema_version !== "pricing-request-ledger-v1" || !Array.isArray(ledger.attempts))
      throw new Error("Invalid pricing request ledger");
    const result = operation(ledger, directory);
    const staging = `${filename}.${randomUUID()}.pending`;
    const fd = fs4.openSync(staging, "wx", 384);
    try {
      fs4.writeFileSync(fd, `${JSON.stringify(ledger, null, 2)}
`);
      fs4.fsyncSync(fd);
    } catch (error) {
      try {
        fs4.closeSync(fd);
      } catch {
      }
      try {
        fs4.unlinkSync(staging);
      } catch {
      }
      throw error;
    }
    fs4.closeSync(fd);
    try {
      renameSyncAtomic(staging, filename);
    } catch (error) {
      try {
        fs4.unlinkSync(staging);
      } catch {
      }
      throw error;
    }
    syncDirectory(directory);
    return result;
  } finally {
    releasePricingLock(ownership);
  }
}
function isFailedOffloadNoticeAttempt(attempt, cwd) {
  if (!attempt?.evidence_path || attempt.state !== "error") return false;
  try {
    const saved = JSON.parse(readSnapshot(attempt.evidence_path, void 0, cwd).bytes);
    if (saved.status !== "FAILED" || saved.failure !== "INVALID_OR_ERROR_RESPONSE" || !saved.raw_path) return false;
    const savedRaw = readSnapshot(saved.raw_path, void 0, cwd).bytes.toString("utf8");
    return Boolean(parseOffloadPath(savedRaw));
  } catch {
    return false;
  }
}
function reserveQuery({
  output,
  query,
  call_id,
  source = "mcp",
  retry_of = null,
  remaining_requests = 20,
  request_binding_path,
  cwd = process.cwd()
}) {
  if (!call_id || typeof call_id !== "string" || !["mcp", "direct"].includes(source))
    throw new Error("Native call identity and supported source are required");
  return withLedger(output, (ledger) => {
    let binding;
    let maxBudget = 20;
    if (request_binding_path) {
      const snapshot = readSnapshot(request_binding_path, void 0, cwd);
      const record = JSON.parse(snapshot.bytes);
      if (record.schema_version !== "pricing-request-binding-v1" || digestObject(record.request_snapshot) !== record.request_sha256)
        throw new Error("Invalid immutable preflight request binding");
      binding = { request_binding_path, request_binding_sha256: snapshot.sha256 };
      if (record.request_snapshot?.budget_tier === "portfolio") maxBudget = 60;
    }
    if (ledger.budget_tier === "portfolio") maxBudget = 60;
    else if (maxBudget === 60) ledger.budget_tier = "portfolio";
    if (!Number.isInteger(remaining_requests) || remaining_requests < 1 || remaining_requests > maxBudget)
      throw new Error("Invalid remaining pricing request allowance");
    ledger.external_requests_used ??= maxBudget - remaining_requests;
    const query_hash = digestObject(query);
    const existing = ledger.attempts.find((attempt2) => attempt2.call_id === call_id);
    if (existing) {
      if (existing.query_hash !== query_hash || existing.source !== source || binding && (existing.request_binding_path !== binding.request_binding_path || existing.request_binding_sha256 !== binding.request_binding_sha256))
        throw new Error("Call identity or authoritative request binding conflict");
      return structuredClone(existing);
    }
    const prior = ledger.attempts.filter((attempt2) => attempt2.query_hash === query_hash && attempt2.source === source);
    if (prior.length) {
      const previous = prior.at(-1);
      const retryableError = previous.state === "error" && ([408, 429, 500, 502, 503, 504].includes(previous.http_status) || isFailedOffloadNoticeAttempt(previous, cwd));
      const maxRetriesForSource = source === "direct" && [429, 503].includes(previous.http_status) ? 2 : 1;
      if (!retry_of || previous.call_id !== retry_of || prior.length > maxRetriesForSource || !retryableError)
        throw new Error("Unchanged query already reserved; replay evidence or resolve its existing reservation");
    }
    const outboundCount = ledger.attempts.filter((a) => a.source !== "cache").length;
    if (outboundCount + ledger.external_requests_used >= maxBudget)
      throw new Error("Shared pricing request budget exhausted");
    const attempt = {
      call_id,
      source,
      query,
      query_hash,
      state: "planned",
      planned_at: (/* @__PURE__ */ new Date()).toISOString(),
      ...retry_of ? { retry_of } : {},
      ...binding
    };
    ledger.attempts.push(attempt);
    return structuredClone(attempt);
  });
}
function updateAttempt(output, callId, changes) {
  return withLedger(output, (ledger) => {
    const attempt = ledger.attempts.find((entry) => entry.call_id === callId);
    if (!attempt) throw new Error("Query must be reserved before issue/capture");
    if (changes.state === "issued" && attempt.state !== "planned") throw new Error("Query already issued");
    Object.assign(attempt, changes);
    return structuredClone(attempt);
  });
}
var DISPATCH_FILTER_FIELDS = [
  "serviceName",
  "armRegionName",
  "armSkuName",
  "productName",
  "skuName",
  "meterName",
  "priceType"
];
function parseConjunctiveFilterClauses(filter) {
  if (typeof filter !== "string" || !filter.trim() || filter.length > 500 || [...filter].some((c) => c.charCodeAt(0) < 32)) {
    throw new Error("Invalid query field: filter");
  }
  const parsed = {};
  for (const rawClause of filter.split(/\s+and\s+/i)) {
    const clause = rawClause.trim();
    const match = clause.match(/^([A-Za-z][A-Za-z0-9]*)\s+eq\s+'((?:''|[^'])*)'$/i);
    if (!match) {
      throw new Error(`Unsupported or unsafe OData filter clause: ${clause}`);
    }
    const [, field, rawVal] = match;
    if (!DISPATCH_FILTER_FIELDS.includes(field)) {
      throw new Error(`Unsupported OData filter field: ${field}`);
    }
    const value = rawVal.replaceAll("''", "'");
    if (Object.hasOwn(parsed, field) && parsed[field] !== value) {
      throw new Error(`Contradictory OData filter field: ${field}`);
    }
    parsed[field] = value;
  }
  return parsed;
}
function buildCanonicalDispatchParameters(query) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw new Error("query must be an object");
  }
  const effective = {};
  for (const field of DISPATCH_FILTER_FIELDS) {
    if (typeof query[field] === "string" && query[field].trim()) {
      effective[field] = query[field].trim();
    }
  }
  if (Object.hasOwn(query, "filter") && query.filter !== void 0) {
    const parsedFilter = parseConjunctiveFilterClauses(query.filter);
    for (const [field, value] of Object.entries(parsedFilter)) {
      if (Object.hasOwn(effective, field) && effective[field] !== value) {
        throw new Error(`Query field '${field}' contradicts filter clause`);
      }
      effective[field] = value;
    }
  }
  const filter = DISPATCH_FILTER_FIELDS.filter((field) => Object.hasOwn(effective, field)).map((field) => `${field} eq '${effective[field].replaceAll("'", "''")}'`).join(" and ");
  const currency = typeof query.currencyCode === "string" && query.currencyCode.trim() ? query.currencyCode.trim() : "USD";
  return {
    canonicalFilter: filter,
    dispatchParameters: { currency, filter }
  };
}
function ledgerCounts(ledger) {
  const outbound = ledger.attempts.filter((attempt) => attempt.source !== "cache");
  return {
    issued_requests: outbound.filter((attempt) => attempt.issued_confirmed).length,
    unknown_reservations: outbound.filter((attempt) => !attempt.issued_confirmed).length,
    reserved_requests: outbound.length,
    cache_imports: ledger.attempts.filter((attempt) => attempt.source === "cache").length
  };
}
function decodePricingResponse(bytes) {
  const buffer = Buffer.from(bytes);
  const text = buffer.toString("utf8");
  if (!Buffer.from(text, "utf8").equals(buffer)) throw new Error("Invalid native response UTF-8 bytes");
  let value = JSON.parse(text);
  for (let depth = 0; depth < 6; depth++) {
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error("Invalid pricing response wrapper");
    if (value.isError || value.error || value.status !== void 0 && value.status !== 200)
      throw new Error("Native pricing response reports an error");
    if (value.truncated || value.isTruncated || value.partial || value.hasMore || value.NextPageLink)
      throw new Error("Incomplete pricing response");
    if (Array.isArray(value.Items)) return value.Items;
    if (Array.isArray(value.prices)) return value.prices;
    if (value.results) {
      value = value.results;
      continue;
    }
    if (value.result) {
      value = value.result;
      continue;
    }
    if (Array.isArray(value.content)) {
      const texts = value.content.filter((part) => part.type === "text");
      if (texts.length !== 1 || value.content.length !== 1) throw new Error("Ambiguous native response content");
      value = JSON.parse(texts[0].text);
      continue;
    }
    throw new Error("Unsupported pricing response wrapper");
  }
  throw new Error("Pricing response wrapper nesting exceeds limit");
}
function capturedPricingEnvelope(bytes) {
  const buffer = Buffer.from(bytes);
  const text = buffer.toString("utf8");
  if (!Buffer.from(text, "utf8").equals(buffer)) throw new Error("Invalid native response UTF-8 bytes");
  let value = JSON.parse(text);
  for (let depth = 0; depth < 6; depth++) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid native pricing envelope");
    if (Array.isArray(value.content)) {
      if (value.content.length !== 1 || value.content[0]?.type !== "text")
        throw new Error("Ambiguous native pricing response content");
      value = JSON.parse(value.content[0].text);
      continue;
    }
    if (value.result) {
      value = value.result;
      continue;
    }
    if (value.status !== void 0 || value.results || Array.isArray(value.Items) || Array.isArray(value.prices))
      return value;
    throw new Error("Unsupported native pricing failure envelope");
  }
  throw new Error("Native pricing envelope nesting exceeds limit");
}
var METER_FIELDS = [
  "meterId",
  "meterName",
  "serviceName",
  "productName",
  "skuName",
  "armSkuName",
  "armRegionName",
  "currencyCode",
  "type",
  "unitOfMeasure",
  "tierMinimumUnits",
  "effectiveStartDate",
  "retailPrice"
];
function normalizeMeter(row) {
  const normalized = { ...row, armRegionName: row.armRegionName ?? row.region, type: row.type ?? row.priceType };
  if (normalized.tierMinimumUnits === void 0 && /^(1\s*\/?\s*)?hours?$/i.test(row.unitOfMeasure ?? ""))
    normalized.tierMinimumUnits = null;
  for (const field of METER_FIELDS) {
    if (["retailPrice", "tierMinimumUnits"].includes(field)) {
      if (field === "tierMinimumUnits" && normalized[field] === null && /^(1\s*\/?\s*)?hours?$/i.test(row.unitOfMeasure ?? ""))
        continue;
      if (typeof normalized[field] !== "number" || !Number.isFinite(normalized[field]) || normalized[field] < 0)
        throw new Error(`Missing or invalid native meter ${field}`);
    } else if (typeof normalized[field] !== "string" || !normalized[field] && !["armRegionName", "armSkuName"].includes(field)) {
      throw new Error(`Missing native meter ${field}`);
    }
  }
  if (!Number.isFinite(Date.parse(normalized.effectiveStartDate))) throw new Error("Invalid meter effective date");
  const base = Object.fromEntries(METER_FIELDS.map((field) => [field, normalized[field]]));
  if (normalized.type === "Reservation" && typeof row.reservationTerm === "string" && row.reservationTerm.trim()) {
    base.reservationTerm = row.reservationTerm.trim();
  }
  return base;
}
var OFFLOAD_NOTICE_RE = /^Output too large to read at once \([^)]+\)\. Saved to:\s*([^\r\n]+)/;
function isContainedTempOffloadFile(candidatePath) {
  if (typeof candidatePath !== "string" || !candidatePath.trim()) return null;
  try {
    const resolved = path3.resolve(candidatePath.trim());
    if (!fs4.existsSync(resolved)) return null;
    const realTarget = fs4.realpathSync(resolved);
    const realTmp = fs4.realpathSync(os2.tmpdir());
    const norm = (p) => process.platform === "win32" ? p.toLowerCase() : p;
    const tmpPrefix = norm(realTmp.endsWith(path3.sep) ? realTmp : `${realTmp}${path3.sep}`);
    if (!norm(realTarget).startsWith(tmpPrefix)) return null;
    if (!fs4.statSync(realTarget).isFile()) return null;
    if (!/copilot-tool-output/i.test(path3.basename(realTarget))) return null;
    return realTarget;
  } catch {
    return null;
  }
}
function parseOffloadPath(text) {
  if (typeof text !== "string") return null;
  const match = OFFLOAD_NOTICE_RE.exec(text);
  return match ? match[1].trim() : null;
}
function resolveOffloadedContent(content) {
  const offloadPath = parseOffloadPath(content);
  if (!offloadPath) return content;
  const safeTmp = isContainedTempOffloadFile(offloadPath);
  if (!safeTmp) return content;
  return fs4.readFileSync(safeTmp, "utf8");
}
function discoverEventFiles(eventsDir) {
  const resolved = path3.resolve(eventsDir || path3.join(os2.homedir(), ".copilot", "session-state"));
  if (!fs4.existsSync(resolved)) throw new Error(`Events directory does not exist: ${resolved}`);
  const stat = fs4.statSync(resolved);
  if (stat.isFile()) return [{ file: resolved, mtimeMs: stat.mtimeMs }];
  const found = [];
  const direct = path3.join(resolved, "events.jsonl");
  if (fs4.existsSync(direct) && fs4.statSync(direct).isFile()) {
    found.push({ file: direct, mtimeMs: fs4.statSync(direct).mtimeMs });
  }
  for (const entry of fs4.readdirSync(resolved, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = path3.join(resolved, entry.name, "events.jsonl");
    if (fs4.existsSync(candidate)) {
      const s = fs4.statSync(candidate);
      if (s.isFile()) found.push({ file: candidate, mtimeMs: s.mtimeMs });
    }
  }
  return found.sort((a, b) => b.mtimeMs - a.mtimeMs);
}
function matchesPricingQuery(content, toolArgs, query, { requireArgs = false } = {}) {
  if (!query || typeof query !== "object") return true;
  const params = toolArgs?.parameters ?? toolArgs ?? null;
  if (requireArgs && (!params || typeof params !== "object")) return false;
  const p = params && typeof params === "object" ? params : {};
  const filterStr = typeof p.filter === "string" ? p.filter : "";
  const filterLower = filterStr.toLowerCase();
  const hasArg = (val) => typeof val === "string" && val.trim().length > 0;
  const matchField = (expectedRaw, dedicatedVal, { allowFilter = true } = {}) => {
    const expected = String(expectedRaw).toLowerCase();
    const hasDedicated = hasArg(dedicatedVal);
    const dedicatedMatch = hasDedicated && dedicatedVal.trim().toLowerCase() === expected;
    const filterMatch = allowFilter && Boolean(filterLower) && filterLower.includes(expected);
    if (hasDedicated && !dedicatedMatch) return false;
    if (requireArgs) return dedicatedMatch || filterMatch;
    if (filterLower && !hasDedicated && !filterMatch) return false;
    return true;
  };
  if (query.currencyCode) {
    const expected = String(query.currencyCode).toUpperCase();
    const hasCur = hasArg(p.currency);
    const inFilter = Boolean(filterLower) && filterLower.includes(expected.toLowerCase());
    if (hasCur && p.currency.trim().toUpperCase() !== expected) return false;
    if (requireArgs && !hasCur && !inFilter) return false;
  }
  if (query.priceType) {
    const expected = String(query.priceType).toLowerCase();
    const hasPt = hasArg(p["price-type"]);
    const inFilter = Boolean(filterLower) && filterLower.includes(expected);
    if (hasPt && p["price-type"].trim().toLowerCase() !== expected) return false;
    if (requireArgs && !hasPt && !inFilter) return false;
  }
  if (query.serviceName && !matchField(query.serviceName, p.service)) return false;
  if (query.armRegionName && !matchField(query.armRegionName, p.region)) return false;
  if (query.armSkuName && !matchField(query.armSkuName, p.sku)) return false;
  if (query.skuName && !matchField(query.skuName, null)) return false;
  if (query.productName && !matchField(query.productName, null)) return false;
  if (query.meterName && !matchField(query.meterName, null)) return false;
  if (query.filter) {
    const normFilter = (s) => String(s).trim().replace(/\s+/g, " ").toLowerCase();
    if (filterLower) {
      let canonicalFilterLower = null;
      try {
        canonicalFilterLower = normFilter(buildCanonicalDispatchParameters(query).canonicalFilter);
      } catch {
        canonicalFilterLower = null;
      }
      const actualLower = normFilter(filterStr);
      if (actualLower !== normFilter(query.filter) && actualLower !== canonicalFilterLower) return false;
    } else if (requireArgs) {
      return false;
    }
  }
  try {
    const parsed = JSON.parse(content);
    const rows = parsed?.results?.prices ?? parsed?.prices ?? parsed?.Items;
    if (Array.isArray(rows) && rows.length > 0) {
      const rowMatches = (row) => {
        if (query.serviceName && row.serviceName && row.serviceName !== query.serviceName) return false;
        const rowRegion = row.armRegionName ?? row.region;
        if (query.armRegionName && rowRegion && rowRegion !== query.armRegionName) return false;
        if (query.currencyCode && row.currencyCode && row.currencyCode !== query.currencyCode) return false;
        if (query.armSkuName && row.armSkuName && row.armSkuName.toLowerCase() !== String(query.armSkuName).toLowerCase())
          return false;
        if (query.skuName && row.skuName && row.skuName.toLowerCase() !== String(query.skuName).toLowerCase())
          return false;
        if (query.productName && row.productName && row.productName.toLowerCase() !== String(query.productName).toLowerCase())
          return false;
        if (query.meterName && row.meterName && row.meterName.toLowerCase() !== String(query.meterName).toLowerCase())
          return false;
        return true;
      };
      if (!rows.some(rowMatches)) return false;
    }
  } catch {
  }
  return true;
}
function extractPricingResponseFromEvents({
  eventsDir,
  nativeCallId = null,
  query = null,
  issuedAt = null,
  strictQueryMatch = false
} = {}) {
  const files = discoverEventFiles(eventsDir);
  if (!files.length) throw new Error("No events.jsonl files found under events directory");
  const minTs = issuedAt && Number.isFinite(Date.parse(issuedAt)) ? Date.parse(issuedAt) - 5e3 : -Infinity;
  let best = null;
  for (const { file } of files) {
    const raw = fs4.readFileSync(file, "utf8");
    const callMeta = /* @__PURE__ */ new Map();
    for (const line of raw.split(/\r?\n/)) {
      if (!line) continue;
      if (!line.includes("tool.execution_complete") && !line.includes("pricing")) continue;
      let ev;
      try {
        ev = JSON.parse(line);
      } catch {
        continue;
      }
      if (ev.type === "hook.start" && ev.data?.input?.toolCallId) {
        callMeta.set(ev.data.input.toolCallId, {
          toolName: ev.data.input.toolName ?? "",
          toolArgs: ev.data.input.toolArgs ?? null
        });
      } else if (ev.type === "tool.execution_start" && ev.data?.toolCallId) {
        callMeta.set(ev.data.toolCallId, {
          toolName: ev.data.toolName ?? "",
          toolArgs: ev.data.arguments ?? ev.data.toolArgs ?? null
        });
      } else if (ev.type === "tool.execution_complete" && ev.data?.toolCallId) {
        const callId = ev.data.toolCallId;
        const rawContent = ev.data?.result?.content;
        if (typeof rawContent !== "string" || !rawContent.length) continue;
        const content = resolveOffloadedContent(rawContent);
        const meta = callMeta.get(callId);
        if (nativeCallId) {
          if (callId === nativeCallId) {
            if (strictQueryMatch) {
              const isPricingTool2 = Boolean(meta?.toolName && /pricing/i.test(meta.toolName));
              if (!isPricingTool2) {
                throw new Error(
                  `Native call ID '${nativeCallId}' is missing pricing tool metadata (toolName=${meta?.toolName ?? "unknown"})`
                );
              }
              if (query && !matchesPricingQuery(content, meta?.toolArgs, query, { requireArgs: true })) {
                throw new Error(
                  `Native call ID '${nativeCallId}' arguments or response do not match canonical query`
                );
              }
            }
            return { native_call_id: callId, content, event_file: file, timestamp: ev.timestamp ?? ev.occurredAt ?? null };
          }
          continue;
        }
        const isPricingTool = Boolean(meta?.toolName && /pricing/i.test(meta.toolName));
        if (!isPricingTool) continue;
        const evTs = Date.parse(ev.timestamp ?? ev.occurredAt ?? "");
        if (Number.isFinite(evTs) && evTs < minTs) continue;
        if (!matchesPricingQuery(content, meta?.toolArgs, query)) continue;
        if (!best || Number.isFinite(evTs) && evTs >= best.ts) {
          best = {
            native_call_id: callId,
            content,
            event_file: file,
            timestamp: ev.timestamp ?? ev.occurredAt ?? null,
            ts: Number.isFinite(evTs) ? evTs : 0
          };
        }
      }
    }
    if (best) return best;
  }
  throw new Error(
    nativeCallId ? `No tool.execution_complete event found for native call ID '${nativeCallId}'` : "No matching pricing tool.execution_complete event found in events directory"
  );
}
function captureMcpResponse({
  output,
  query,
  call_id,
  native_call_id = call_id,
  response_path,
  response_bytes = null,
  cwd = process.cwd()
}) {
  if (typeof native_call_id !== "string" || !native_call_id.trim())
    throw new Error("Actual native call identity is required");
  const snapshot = response_bytes !== null ? (() => {
    const bytes = Buffer.isBuffer(response_bytes) ? response_bytes : Buffer.from(String(response_bytes), "utf8");
    return { path: null, bytes, sha256: sha256(bytes) };
  })() : readSnapshot(response_path);
  const directory = evidenceDirectory(output);
  const filename = path3.join(directory, `${snapshot.sha256}.raw`);
  const attempt = withLedger(output, (ledger) => {
    const entry = ledger.attempts.find((item) => item.call_id === call_id);
    if (!entry || entry.source !== "mcp" || entry.query_hash !== digestObject(query) || !entry.issued_at)
      throw new Error("Matching issued native query reservation required");
    if (ledger.attempts.some((item) => item.call_id !== call_id && item.native_call_id === native_call_id))
      throw new Error("Native tool call is already captured under another reservation");
    return structuredClone(entry);
  });
  if (attempt.request_binding_path && readSnapshot(attempt.request_binding_path, void 0, cwd).sha256 !== attempt.request_binding_sha256)
    throw new Error("Immutable preflight request binding changed before capture");
  let recoveredFromOffloadSha256 = null;
  let upgradedNativeCallId = false;
  if (attempt.evidence_path) {
    const saved = JSON.parse(readSnapshot(attempt.evidence_path, void 0, cwd).bytes);
    if (saved.response_sha256 === snapshot.sha256 && saved.native_call_id === native_call_id) {
      return saved;
    }
    if (saved.response_sha256 === snapshot.sha256 && saved.native_call_id === call_id && native_call_id !== call_id) {
      upgradedNativeCallId = true;
    } else {
      const isRecoverableOffloadNotice = saved.status === "FAILED" && saved.failure === "INVALID_OR_ERROR_RESPONSE" && saved.native_call_id === native_call_id && saved.raw_path && (() => {
        try {
          const savedRaw = readSnapshot(saved.raw_path, void 0, cwd).bytes.toString("utf8");
          return Boolean(parseOffloadPath(savedRaw));
        } catch {
          return false;
        }
      })();
      if (!isRecoverableOffloadNotice) {
        throw new Error("Native call identity cannot capture different bytes");
      }
      recoveredFromOffloadSha256 = saved.response_sha256;
    }
  }
  if (fs4.existsSync(filename)) {
    if (readSnapshot(filename).sha256 !== snapshot.sha256) throw new Error("Existing evidence hash conflict");
  } else writeExclusive(filename, snapshot.bytes);
  let rows = [];
  let status = "FAILED";
  let failure = null;
  try {
    rows = decodePricingResponse(snapshot.bytes);
    status = rows.length ? "COMPLETE" : "EMPTY";
  } catch {
    failure = "INVALID_OR_ERROR_RESPONSE";
  }
  const evidencePath = path3.join(directory, `${digestObject({ call_id, query })}.json`);
  const portablePath = (filename2) => path3.relative(cwd, filename2).replaceAll(path3.sep, "/");
  const evidence = {
    schema_version: "pricing-response-evidence-v1",
    status,
    source: "mcp",
    provenance: "caller-supplied-native-call",
    call_id,
    native_call_id,
    ...attempt.request_binding_path ? {
      request_binding_path: attempt.request_binding_path,
      request_binding_sha256: attempt.request_binding_sha256
    } : {},
    query,
    query_hash: digestObject(query),
    queried_at: attempt.issued_at,
    captured_at: (/* @__PURE__ */ new Date()).toISOString(),
    evidence_path: portablePath(evidencePath),
    raw_path: portablePath(filename),
    response_sha256: snapshot.sha256,
    normalized_rows: rows,
    meter_rows: rows.flatMap((row) => {
      try {
        const meter = normalizeMeter(row);
        return [{ row_sha256: digestObject(meter), meter }];
      } catch {
        return [];
      }
    }),
    failure,
    ...recoveredFromOffloadSha256 ? { recovered_from_offload_notice_sha256: recoveredFromOffloadSha256 } : {}
  };
  if (fs4.existsSync(evidencePath)) {
    const saved = JSON.parse(readSnapshot(evidencePath).bytes);
    if (recoveredFromOffloadSha256 && saved.response_sha256 === recoveredFromOffloadSha256 || upgradedNativeCallId && saved.response_sha256 === evidence.response_sha256 && saved.native_call_id === call_id) {
      if (upgradedNativeCallId) evidence.captured_at = saved.captured_at;
      const staging = `${evidencePath}.${randomUUID()}.pending`;
      writeExclusive(staging, `${JSON.stringify(evidence, null, 2)}
`);
      renameSyncAtomic(staging, evidencePath);
      syncDirectory(path3.dirname(evidencePath));
    } else if (saved.response_sha256 !== evidence.response_sha256 || saved.query_hash !== evidence.query_hash || saved.call_id !== call_id || saved.native_call_id !== native_call_id) {
      throw new Error("Existing capture must be preserved");
    } else {
      evidence.captured_at = saved.captured_at;
    }
  } else writeExclusive(evidencePath, `${JSON.stringify(evidence, null, 2)}
`);
  let http_status;
  try {
    http_status = capturedPricingEnvelope(snapshot.bytes).status;
  } catch {
  }
  updateAttempt(output, call_id, {
    state: status === "FAILED" ? "error" : "completed",
    issued_confirmed: true,
    native_call_id,
    evidence_path: portablePath(evidencePath),
    response_sha256: snapshot.sha256,
    http_status
  });
  return evidence;
}
function captureMcpResponseFromEvents({
  output,
  query,
  call_id,
  events_dir = null,
  native_call_id = null,
  cwd = process.cwd()
}) {
  const attempt = withLedger(output, (ledger) => {
    const entry = ledger.attempts.find((item) => item.call_id === call_id);
    if (!entry || entry.source !== "mcp" || entry.query_hash !== digestObject(query) || !entry.issued_at)
      throw new Error("Matching issued native query reservation required");
    return structuredClone(entry);
  });
  const extracted = extractPricingResponseFromEvents({
    eventsDir: events_dir,
    nativeCallId: native_call_id,
    query,
    issuedAt: attempt.issued_at,
    strictQueryMatch: Boolean(native_call_id)
  });
  return captureMcpResponse({
    output,
    query,
    call_id,
    native_call_id: extracted.native_call_id,
    response_bytes: Buffer.from(extracted.content, "utf8"),
    cwd
  });
}
function verifyCapturedFailure(failure, readEvidenceFile, cwd = process.cwd(), expectedLedgerPath) {
  const snapshots = [];
  const derivedAttempts = [];
  let latestQueriedAt = -Infinity;
  for (const attempt of failure?.attempts ?? []) {
    if (!attempt.evidence_path) throw new Error("Fallback requires exact captured native failure evidence");
    const read = (reference) => readSnapshot(reference, readEvidenceFile, cwd);
    const metadata = read(attempt.evidence_path);
    snapshots.push(metadata);
    const capture = JSON.parse(metadata.bytes);
    if (capture.schema_version !== "pricing-response-evidence-v1" || capture.source !== "mcp" || capture.provenance !== "caller-supplied-native-call" || !capture.call_id || !capture.native_call_id || capture.query_hash !== digestObject(capture.query))
      throw new Error("Invalid captured native failure provenance");
    const isCompleteMcpFailureKind = failure.kind === "missing_tier_metadata" || failure.kind === "single_non_hourly_missing_tier_metadata";
    if (failure.kind === "empty_result" && capture.status !== "EMPTY" || isCompleteMcpFailureKind && capture.status !== "COMPLETE" || failure.kind !== "empty_result" && !isCompleteMcpFailureKind && capture.status !== "FAILED")
      throw new Error("Captured native result does not establish the claimed failure kind");
    const raw = read(capture.raw_path);
    snapshots.push(raw);
    if (raw.sha256 !== capture.response_sha256) throw new Error("Captured failure byte hash mismatch");
    const envelope = capturedPricingEnvelope(raw.bytes);
    if (attempt.response !== void 0 && stableJson(JSON.parse(raw.bytes)) !== stableJson(attempt.response) && stableJson(envelope) !== stableJson(attempt.response) || (attempt.query !== void 0 || attempt.parameters !== void 0) && digestObject(attempt.query ?? attempt.parameters) !== capture.query_hash)
      throw new Error("Fallback failure differs from actual captured native response/query");
    const ledgerReference = path3.join(path3.dirname(attempt.evidence_path), "request-ledger.json");
    if (expectedLedgerPath && resolvePricingWorkspacePath(ledgerReference, cwd) !== resolvePricingWorkspacePath(expectedLedgerPath, cwd))
      throw new Error("Native failure and direct fallback must share one request ledger scope");
    const ledgerSnapshot = read(ledgerReference);
    snapshots.push(ledgerSnapshot);
    const ledger = JSON.parse(ledgerSnapshot.bytes);
    const issued = ledger.attempts?.find((item) => item.call_id === capture.call_id);
    if (!issued?.issued_at || issued.query_hash !== capture.query_hash || issued.native_call_id !== capture.native_call_id || issued.response_sha256 !== capture.response_sha256 || issued.issued_at !== capture.queried_at || !["completed", "error"].includes(issued.state))
      throw new Error("Captured failure lacks matching issued ledger entry");
    const queried = Date.parse(capture.queried_at);
    if (!Number.isFinite(queried) || !Number.isFinite(Date.parse(capture.captured_at)) || Date.parse(capture.captured_at) < queried || queried > Date.now() || Date.parse(capture.captured_at) > Date.now())
      throw new Error("Captured failure timestamps are invalid or future-dated");
    latestQueriedAt = Math.max(latestQueriedAt, queried);
    const canonicalQuery = Object.hasOwn(capture.query, "serviceName") && Object.hasOwn(capture.query, "currencyCode") && Object.hasOwn(capture.query, "priceType");
    const nativeStatus = envelope.status ?? issued.http_status;
    if (attempt.http_status !== void 0 && attempt.http_status !== nativeStatus)
      throw new Error(
        "Claimed HTTP status contradicts captured native response; authentication failures cannot authorize fallback"
      );
    derivedAttempts.push({
      evidence_path: attempt.evidence_path,
      ...canonicalQuery ? { query: capture.query } : { parameters: capture.query },
      response: envelope,
      ...nativeStatus === void 0 ? {} : { http_status: nativeStatus },
      ...failure.kind === "transient_exhausted" ? {
        error: typeof envelope.message === "string" ? envelope.message : typeof envelope.error === "string" ? envelope.error : "Captured retryable native pricing failure"
      } : {}
    });
  }
  if (!snapshots.length) throw new Error("Captured MCP failure is required");
  snapshots.failure = {
    ...failure,
    recorded_at: failure.recorded_at ?? new Date(latestQueriedAt).toISOString(),
    captured_recorded_at: new Date(latestQueriedAt).toISOString(),
    attempts: derivedAttempts
  };
  return snapshots;
}

// tools/scripts/fetch-retail-price-evidence.mjs
var ENDPOINT = "https://prices.azure.com/api/retail/prices";
var FILTERS = ["serviceName", "armSkuName", "armRegionName", "productName", "skuName", "meterName", "priceType"];
var QUERY_KEYS = [...FILTERS, "currencyCode"];
var SERVICE_FAMILY_PARSER_KINDS = /* @__PURE__ */ new Set([
  "service_family_unsupported",
  "mcp_catalog_parser_error",
  "mcp_deserialization_error"
]);
var AI_SERVICE_ALIASES = /* @__PURE__ */ new Set(["Foundry Models", "Azure OpenAI", "Cognitive Services"]);
function isServiceFamilyParserError(attempt) {
  const response = attempt?.response ?? attempt;
  if (!response || typeof response !== "object") return false;
  const status = response.status ?? attempt?.http_status;
  const errType = response.results?.type ?? response.type ?? attempt?.type ?? "";
  const errMessage = [response.message, response.results?.message, response.error, attempt?.error].filter((part) => typeof part === "string").join("\n");
  return status === 400 && (errType === "ArgumentOutOfRangeException" || /ArgumentOutOfRangeException/i.test(errMessage)) && /Unknown ServiceFamily value/i.test(errMessage);
}
function parseStrictOdataFilter(filter) {
  if (typeof filter !== "string" || !filter.trim() || filter.length > 500 || [...filter].some((c) => c.charCodeAt(0) < 32)) {
    throw new Error("Invalid query field: filter");
  }
  const clauses = filter.split(/\s+and\s+/i);
  const parsed = {};
  for (const rawClause of clauses) {
    const clause = rawClause.trim();
    const match = clause.match(/^([A-Za-z][A-Za-z0-9]*)\s+eq\s+'((?:''|[^'])*)'$/i);
    if (!match) {
      throw new Error(`Unsupported or unsafe OData filter clause: ${clause}`);
    }
    const [, field, rawVal] = match;
    if (!FILTERS.includes(field)) {
      throw new Error(`Unsupported OData filter field: ${field}`);
    }
    const value = rawVal.replaceAll("''", "'");
    if (Object.hasOwn(parsed, field) && parsed[field] !== value) {
      throw new Error(`Contradictory OData filter field: ${field}`);
    }
    parsed[field] = value;
  }
  return parsed;
}
function normalizeCapturedAttemptQuery(attemptQuery, options = {}) {
  if (!attemptQuery || typeof attemptQuery !== "object" || Array.isArray(attemptQuery)) {
    throw new Error("query must be an object");
  }
  const effective = {};
  for (const [key, value] of Object.entries(attemptQuery)) {
    if (key === "filter") continue;
    effective[key] = value;
  }
  if (Object.hasOwn(attemptQuery, "filter")) {
    const filterFields = parseStrictOdataFilter(attemptQuery.filter);
    for (const [field, value] of Object.entries(filterFields)) {
      if (Object.hasOwn(effective, field) && effective[field] !== value) {
        throw new Error(`Captured query field '${field}' contradicts filter clause`);
      }
      effective[field] = value;
    }
  }
  validateQuery(effective, options);
  return effective;
}
function validateQuery(query, options = {}) {
  if (!query || typeof query !== "object" || Array.isArray(query)) throw new Error("query must be an object");
  for (const [key, value] of Object.entries(query)) {
    if (!QUERY_KEYS.includes(key) || typeof value !== "string" || value.length > 200 || [...value].some((character) => character.charCodeAt(0) < 32)) {
      throw new Error(`Invalid query field: ${key}`);
    }
  }
  const allowedPriceTypes = options.allowReservation ? ["Consumption", "Reservation"] : ["Consumption"];
  if (!query.serviceName?.trim() || !allowedPriceTypes.includes(query.priceType) || !/^[A-Z]{3}$/.test(query.currencyCode ?? "")) {
    throw new Error("Explicit serviceName, Consumption priceType and currencyCode are required");
  }
}
function retailQueryUrl(query, options = {}) {
  validateQuery(query, options);
  const url = new URL(ENDPOINT);
  url.searchParams.set(
    "$filter",
    FILTERS.filter((key) => Object.hasOwn(query, key)).map((key) => `${key} eq '${query[key].replaceAll("'", "''")}'`).join(" and ")
  );
  url.searchParams.set("currencyCode", query.currencyCode);
  return url;
}
function validateFailure(request, options = {}) {
  const allowReservation = Boolean(options.allowReservation ?? request.allow_reservation);
  const queryOpts = { allowReservation };
  validateQuery(request.query, queryOpts);
  const expectedPriceType = request.query.priceType;
  const failure = request.mcp_failure;
  if (!failure || !Array.isArray(failure.attempts) || failure.attempts.length === 0) {
    throw new Error("Documented MCP failure attempts are required");
  }
  const now = options.now ?? Date.now();
  const timestamp2 = Date.parse(failure.recorded_at);
  if (!Number.isFinite(now) || !Number.isFinite(timestamp2) || timestamp2 > now || now - timestamp2 > 24 * 60 * 60 * 1e3) {
    throw new Error("MCP failure evidence must be current (within 24 hours, not future-dated)");
  }
  if (failure.captured_recorded_at !== void 0) {
    const captured = Date.parse(failure.captured_recorded_at);
    if (!Number.isFinite(captured) || captured > now || now - captured > 24 * 60 * 60 * 1e3)
      throw new Error("Actual captured native failure must be current (within 24 hours, not future-dated)");
  }
  let matching = false;
  for (const attempt of failure.attempts) {
    if (SERVICE_FAMILY_PARSER_KINDS.has(failure.kind)) {
      if (!isServiceFamilyParserError(attempt)) {
        throw new Error(
          "Service-family parser fallback requires a status-400 ArgumentOutOfRangeException ('Unknown ServiceFamily value') from pricing_get"
        );
      }
      const rawParams = attempt?.query ?? attempt?.parameters;
      if (!rawParams || typeof rawParams !== "object" || Array.isArray(rawParams)) {
        throw new Error("MCP failure attempt must include query or parameters");
      }
      const currency = rawParams.currencyCode ?? rawParams.currency;
      const priceType = rawParams.priceType ?? rawParams["price-type"];
      if (currency !== request.query.currencyCode || priceType !== expectedPriceType) {
        throw new Error(`MCP evidence must target the same ${expectedPriceType} priceType and currency`);
      }
      const filterText = typeof rawParams.filter === "string" ? rawParams.filter : "";
      const filterService = filterText.match(/serviceName\s+eq\s+'([^']+)'/)?.[1];
      const service = rawParams.serviceName ?? rawParams.service ?? filterService;
      if (!AI_SERVICE_ALIASES.has(request.query.serviceName) || service && service !== request.query.serviceName && !(AI_SERVICE_ALIASES.has(service) && AI_SERVICE_ALIASES.has(request.query.serviceName))) {
        throw new Error("MCP evidence must target the same service and currency");
      }
      const regionMatch = filterText ? filterText.match(/armRegionName\s+eq\s+'([^']+)'/) : null;
      const attemptRegion = rawParams.armRegionName ?? rawParams.region ?? regionMatch?.[1];
      if (attemptRegion && request.query.armRegionName && attemptRegion !== request.query.armRegionName) {
        throw new Error("MCP evidence must target the same region");
      }
      for (const field of ["productName", "skuName", "meterName", "armSkuName"]) {
        const filterVal = filterText ? filterText.match(new RegExp(`${field}\\s+eq\\s+'([^']+)'`))?.[1] : void 0;
        const attemptVal = rawParams[field] ?? filterVal;
        if (attemptVal && request.query[field] && attemptVal !== request.query[field]) {
          throw new Error(`MCP evidence field '${field}' does not match request.query`);
        }
      }
      matching = true;
      continue;
    }
    if (failure.kind === "missing_tier_metadata" || failure.kind === "single_non_hourly_missing_tier_metadata") {
      const rawParams = attempt?.query ?? attempt?.parameters;
      if (!rawParams || typeof rawParams !== "object" || Array.isArray(rawParams)) {
        throw new Error("MCP failure attempt must include query or parameters");
      }
      if (attempt.query) {
        const effectiveAttemptQuery2 = normalizeCapturedAttemptQuery(attempt.query, queryOpts);
        if (effectiveAttemptQuery2.serviceName !== request.query.serviceName || effectiveAttemptQuery2.currencyCode !== request.query.currencyCode || effectiveAttemptQuery2.priceType !== expectedPriceType) {
          throw new Error(`MCP evidence must target the same service, ${expectedPriceType} priceType, and currency`);
        }
        for (const key of ["armRegionName", "armSkuName", "productName", "skuName", "meterName"]) {
          if (effectiveAttemptQuery2[key] && effectiveAttemptQuery2[key] !== request.query[key]) {
            throw new Error(`MCP evidence query field '${key}' does not match request.query`);
          }
        }
      } else {
        const currency = rawParams.currencyCode ?? rawParams.currency;
        const priceType = rawParams.priceType ?? rawParams["price-type"];
        if (currency !== request.query.currencyCode || priceType !== expectedPriceType) {
          throw new Error(`MCP evidence must target the same ${expectedPriceType} priceType and currency`);
        }
      }
      const prices = attempt.response?.results?.prices;
      const matchingRows = Array.isArray(prices) ? prices.filter(
        (r) => r && typeof r === "object" && r.serviceName === request.query.serviceName && (!request.query.armRegionName || !r.region || r.region === request.query.armRegionName) && (!request.query.armSkuName || r.armSkuName === request.query.armSkuName) && (!request.query.productName || r.productName === request.query.productName) && (!request.query.skuName || r.skuName === request.query.skuName) && (!request.query.meterName || r.meterName === request.query.meterName) && Number.isFinite(r.retailPrice)
      ) : [];
      if (failure.kind === "single_non_hourly_missing_tier_metadata") {
        const singleNonHourlyUnpaged = Array.isArray(prices) && prices.length < 100 && matchingRows.length === 1 && Boolean(request.query.productName && request.query.skuName && request.query.meterName) && typeof matchingRows[0].unitOfMeasure === "string" && matchingRows[0].unitOfMeasure.trim().length > 0 && !/^(1\s*\/?\s*)?hours?$/i.test(matchingRows[0].unitOfMeasure) && !Object.hasOwn(matchingRows[0], "tierMinimumUnits");
        if (attempt.response?.status !== 200 || attempt.response?.error || attempt.response?.isError || !singleNonHourlyUnpaged) {
          throw new Error(
            "Single-non-hourly missing-tier-metadata fallback requires an unpaged (<100 rows) status-200 pricing_get response with 1 exact non-hourly meter omitting tierMinimumUnits"
          );
        }
      } else {
        const distinctPrices = new Set(matchingRows.map((r) => r.retailPrice));
        const omitsTierMinimum = matchingRows.length >= 2 && matchingRows.every((r) => !Object.hasOwn(r, "tierMinimumUnits"));
        if (attempt.response?.status !== 200 || attempt.response?.error || attempt.response?.isError || !omitsTierMinimum || distinctPrices.size < 2) {
          throw new Error(
            "Missing-tier-metadata fallback requires a status-200 pricing_get response with multiple rate rows that omit tierMinimumUnits"
          );
        }
      }
      matching = true;
      continue;
    }
    const effectiveAttemptQuery = normalizeCapturedAttemptQuery(attempt.query, queryOpts);
    if (effectiveAttemptQuery.serviceName !== request.query.serviceName || effectiveAttemptQuery.currencyCode !== request.query.currencyCode || effectiveAttemptQuery.priceType !== expectedPriceType) {
      throw new Error(`MCP evidence must target the same service, ${expectedPriceType} priceType, and currency`);
    }
    if (retailQueryUrl(effectiveAttemptQuery, queryOpts).href === retailQueryUrl(request.query, queryOpts).href)
      matching = true;
    const response = attempt.response?.result ?? attempt.response;
    if (failure.kind === "empty_result") {
      const emptyPricingGet = attempt.response?.status === 200 && Array.isArray(attempt.response?.results?.prices) && attempt.response.results.prices.length === 0;
      const emptyRetailPage = Array.isArray(response?.Items) && response.Items.length === 0 && response.Count === 0 && response.NextPageLink === null;
      if (attempt.response?.error || attempt.response?.isError || response?.error || !response || !(emptyPricingGet || emptyRetailPage)) {
        throw new Error("Empty-result fallback requires actual empty, exhausted MCP responses");
      }
    } else if (failure.kind === "transient_exhausted") {
      const nativeStatus = attempt.response?.status ?? attempt.response?.http_status;
      if (![408, 429, 500, 502, 503, 504].includes(attempt.http_status) || nativeStatus !== void 0 && nativeStatus !== attempt.http_status || typeof attempt.error !== "string" || !attempt.error.trim()) {
        throw new Error("Transient fallback requires recorded retryable HTTP errors, not authentication failures");
      }
    } else throw new Error("Unsupported MCP failure kind");
  }
  if (!matching) throw new Error("Direct query must match a recorded failed MCP query");
  if (failure.kind === "transient_exhausted" && failure.attempts.length !== 2) {
    throw new Error("Transient failure requires original attempt and the single exhausted retry");
  }
}
function validatePage(page, query) {
  if (!page || !Array.isArray(page.Items) || page.BillingCurrency !== query.currencyCode || !Object.hasOwn(page, "NextPageLink") || page.NextPageLink !== null && typeof page.NextPageLink !== "string") {
    throw new Error("Malformed or wrong-currency retail response");
  }
  for (const row of page.Items) {
    if (!row || typeof row !== "object" || row.currencyCode !== query.currencyCode || row.type !== query.priceType || !Number.isFinite(row.retailPrice) || row.retailPrice < 0 || !Number.isFinite(row.tierMinimumUnits) || row.tierMinimumUnits < 0) {
      throw new Error("Invalid retail meter value or currency/type");
    }
    for (const key of ["meterId", "productName", "skuName", "meterName", "unitOfMeasure", "effectiveStartDate"]) {
      if (typeof row[key] !== "string" || !row[key]) throw new Error(`Missing meter field: ${key}`);
    }
    for (const key of FILTERS.filter((key2) => key2 !== "priceType" && Object.hasOwn(query, key2))) {
      if (row[key] !== query[key]) throw new Error(`Returned meter does not match ${key}`);
    }
  }
}
function validateNextPageLink(link, query, previous, options = {}) {
  const initial = retailQueryUrl(query, options);
  const candidate = new URL(link);
  const prior = new URL(previous);
  if (candidate.origin !== initial.origin || candidate.pathname !== initial.pathname || candidate.username || candidate.password || candidate.hash || candidate.searchParams.get("$filter") !== initial.searchParams.get("$filter") || candidate.searchParams.get("currencyCode") !== query.currencyCode || [...candidate.searchParams.keys()].some((key) => !["$filter", "currencyCode", "$skip", "$top"].includes(key)) || [...candidate.searchParams.keys()].some((key) => candidate.searchParams.getAll(key).length !== 1) || !/^\d+$/.test(candidate.searchParams.get("$skip") ?? "") || Number(candidate.searchParams.get("$skip")) <= Number(prior.searchParams.get("$skip") ?? 0) || candidate.searchParams.has("$top") && !/^\d+$/.test(candidate.searchParams.get("$top")))
    throw new Error("Unsafe or query-changing pagination link");
  return candidate;
}
async function fetchRetailEvidence(request, fetcher = fetch, options = {}) {
  const allowReservation = Boolean(request.allow_reservation);
  const queryOpts = { allowReservation };
  const minDelayMs = Number(options.minDelayMs ?? (fetcher === fetch ? 400 : 0));
  const initial = retailQueryUrl(request.query, queryOpts);
  const cwd = options.cwd ?? process.cwd();
  const output = options.outputPath ?? request.output_path;
  if (!output) throw new Error("Durable output_path is required before issuing a direct request");
  safePath(output);
  const evidenceDir = evidenceDirectoryPath(output);
  const ledgerPath = path4.join(evidenceDir, "request-ledger.json");
  const failureSnapshots = verifyCapturedFailure(request.mcp_failure, void 0, cwd, ledgerPath);
  let failureReferenceTime = Date.now();
  if (existsSync(ledgerPath)) {
    const ledger = JSON.parse(readSnapshot(ledgerPath).bytes);
    const prior = ledger.attempts?.find(
      (attempt) => attempt.source === "direct" && attempt.state === "completed" && attempt.query?.page_url === initial.href && attempt.query_hash === digestObject({ ...request.query, page_url: initial.href })
    );
    if (prior && Date.parse(failureSnapshots.failure.recorded_at) <= Date.parse(prior.issued_at))
      failureReferenceTime = Date.parse(prior.issued_at);
  }
  validateFailure(
    { ...request, mcp_failure: failureSnapshots.failure },
    { now: failureReferenceTime, allowReservation }
  );
  const sharedLedger = JSON.parse(readSnapshot(ledgerPath).bytes);
  const ledgerTier = sharedLedger.budget_tier === "portfolio" ? "portfolio" : "standard";
  if (request.budget_tier === "portfolio" && ledgerTier !== "portfolio") {
    throw new Error("Fallback request cannot escalate a standard ledger to portfolio budget_tier");
  }
  const ledgerCap = ledgerTier === "portfolio" ? 60 : 20;
  if (!Number.isInteger(request.remaining_requests) || request.remaining_requests < 1 || request.remaining_requests > ledgerCap) {
    throw new Error(`remaining_requests must reflect 1-${ledgerCap} unused requests in the shared pricing budget`);
  }
  const limit = Math.min(4, request.remaining_requests);
  if (!Number.isInteger(sharedLedger.external_requests_used ?? 0) || (sharedLedger.external_requests_used ?? 0) < 0 || sharedLedger.attempts.length + (sharedLedger.external_requests_used ?? 0) > ledgerCap)
    throw new Error("Invalid or exhausted shared pricing request accounting");
  const nativeCaptures = failureSnapshots.flatMap((snapshot) => {
    try {
      const record = JSON.parse(snapshot.bytes);
      return record.schema_version === "pricing-response-evidence-v1" ? [record] : [];
    } catch {
      return [];
    }
  });
  const requestBinding = nativeCaptures[0]?.request_binding_path;
  if (nativeCaptures.some(
    (capture) => capture.request_binding_path !== requestBinding || capture.request_binding_sha256 !== nativeCaptures[0]?.request_binding_sha256
  ))
    throw new Error("Fallback attempts must belong to the same immutable original request");
  if (existsSync(output)) {
    const saved = JSON.parse(readSnapshot(output).bytes);
    if (saved.status === "COMPLETE" && digestObject(saved.query) === digestObject(request.query)) {
      const savedFailure = verifyCapturedFailure(saved.mcp_failure, void 0, cwd, ledgerPath);
      validateFailure(
        { query: saved.query, allow_reservation: allowReservation, mcp_failure: savedFailure.failure },
        { now: Date.parse(saved.pages?.[0]?.queried_at), allowReservation }
      );
      if (saved.request_binding_path !== requestBinding || saved.request_binding_sha256 !== nativeCaptures[0]?.request_binding_sha256)
        throw new Error("Saved direct evidence belongs to a different original request binding");
      if (!Array.isArray(saved.attempts) || !saved.pages.length || saved.requests_used !== saved.attempts.length)
        throw new Error("Saved evidence incomplete");
      for (const savedAttempt of saved.attempts) {
        const ledgerEntry = sharedLedger.attempts.find((entry) => entry.call_id === savedAttempt?.call_id);
        if (!ledgerEntry || ledgerEntry.source !== "direct" || !ledgerEntry.issued_confirmed || ledgerEntry.state !== savedAttempt.state || !ledgerEntry.evidence_path)
          throw new Error("Saved attempt lacks durable ledger provenance");
        const durableAttemptPage = JSON.parse(
          readSnapshot(path4.resolve(cwd, ledgerEntry.evidence_path)).bytes
        );
        if (createHash2("sha256").update(rawPageBytes(durableAttemptPage)).digest("hex") !== durableAttemptPage.response_sha256)
          throw new Error("Saved durable attempt byte hash mismatch");
        if (savedAttempt.state !== "completed" && !(savedAttempt.state === "error" && [429, 503].includes(savedAttempt.http_status)))
          throw new Error("Saved evidence contains non-retryable failed attempt");
      }
      const completedAttempts = saved.attempts.filter((a) => a.state === "completed");
      if (completedAttempts.length !== saved.pages.length) throw new Error("Saved evidence page/attempt mismatch");
      for (const [index, page] of saved.pages.entries()) {
        if (createHash2("sha256").update(rawPageBytes(page)).digest("hex") !== page.response_sha256)
          throw new Error("Saved evidence byte hash mismatch");
        const parsed = JSON.parse(page.raw_response);
        validatePage(parsed, request.query);
        if (index === 0 && page.url !== initial.href) throw new Error("Saved evidence query URL mismatch");
        if (index < saved.pages.length - 1 && parsed.NextPageLink !== saved.pages[index + 1].url)
          throw new Error("Saved evidence pagination chain mismatch");
        if (parsed.NextPageLink !== null) validateNextPageLink(parsed.NextPageLink, request.query, page.url, queryOpts);
        const issued = sharedLedger.attempts.find((attempt) => attempt.call_id === completedAttempts[index]?.call_id);
        if (issued?.state !== "completed" || issued.source !== "direct" || issued.query?.page_url !== page.url || issued.issued_at !== page.queried_at)
          throw new Error("Saved page is not a completed durable request");
        const durable = JSON.parse(readSnapshot(path4.resolve(cwd, issued.evidence_path)).bytes);
        if (createHash2("sha256").update(rawPageBytes(durable)).digest("hex") !== page.response_sha256)
          throw new Error("Saved page differs from current durable raw evidence");
        if (index === saved.pages.length - 1 && parsed.NextPageLink !== null)
          throw new Error("Saved evidence incomplete");
        const age = Date.now() - Date.parse(page.queried_at);
        if (!Number.isFinite(age) || age < 0 || age > 30 * 864e5) throw new Error("Saved evidence stale");
      }
      return { ...saved, requests_issued_this_run: 0 };
    }
    throw new Error("Existing evidence must be preserved");
  }
  const evidence = {
    schema_version: "retail-price-evidence-v1",
    status: "IN_PROGRESS",
    data_source: "Azure Retail Prices API (direct fallback)",
    query: request.query,
    mcp_failure: { ...request.mcp_failure, recorded_at: failureSnapshots.failure.recorded_at },
    requests_used: 0,
    pages: [],
    attempts: [],
    ledger_path: path4.relative(cwd, path4.join(evidenceDir, "request-ledger.json")).replaceAll(path4.sep, "/"),
    ...requestBinding ? { request_binding_path: requestBinding, request_binding_sha256: nativeCaptures[0].request_binding_sha256 } : {}
  };
  const pages = [];
  const seen = /* @__PURE__ */ new Set();
  let next = initial;
  let stage = "reservation";
  try {
    while (next) {
      stage = "budget";
      if (evidence.requests_used >= limit)
        throw new Error("Pagination exceeds remaining budget or four-page fallback limit");
      stage = "pagination";
      if (seen.has(next.href)) throw new Error("Repeated pagination URL");
      seen.add(next.href);
      const baseCallId = `direct-${digestObject({ query: request.query, page_url: next.href })}`;
      const maxRetryPasses = options.retryTransient === true ? 1 : 0;
      let pageBody = null;
      for (let retryPass = 0; retryPass <= maxRetryPasses; retryPass++) {
        if (retryPass > 0) {
          stage = "budget";
          if (evidence.requests_used >= limit)
            throw new Error("Retry exceeds remaining budget or four-request fallback limit");
        }
        const callId = retryPass === 0 ? baseCallId : `${baseCallId}-retry-${retryPass}`;
        const retryOf = retryPass === 0 ? void 0 : baseCallId;
        stage = "reservation";
        const reservation = reserveQuery({
          output,
          query: { ...request.query, page_url: next.href },
          call_id: callId,
          retry_of: retryOf,
          source: "direct",
          request_binding_path: requestBinding,
          remaining_requests: request.remaining_requests,
          cwd
        });
        const issued = (/* @__PURE__ */ new Date()).toISOString();
        if (retryPass === 0 && maxRetryPasses > 0 && reservation.state === "error" && [429, 503].includes(reservation.http_status) && reservation.evidence_path) {
          const failedReplay = JSON.parse(readSnapshot(path4.resolve(cwd, reservation.evidence_path)).bytes);
          if (createHash2("sha256").update(rawPageBytes(failedReplay)).digest("hex") !== failedReplay.response_sha256)
            throw new Error("Saved direct page hash mismatch");
          evidence.requests_used++;
          evidence.attempts.push({
            call_id: callId,
            url: next.href,
            state: "error",
            http_status: reservation.http_status,
            issued_at: reservation.issued_at ?? issued,
            evidence_path: reservation.evidence_path
          });
          continue;
        }
        if (!["planned", "completed"].includes(reservation.state))
          throw new Error("Previously issued/failed direct query cannot be repeated");
        const replay = reservation.state === "completed" ? JSON.parse(readSnapshot(path4.resolve(cwd, reservation.evidence_path)).bytes) : null;
        if (replay && createHash2("sha256").update(rawPageBytes(replay)).digest("hex") !== replay.response_sha256)
          throw new Error("Saved direct page hash mismatch");
        if (replay) {
          const age = Date.now() - Date.parse(replay.queried_at);
          if (!Number.isFinite(age) || age < 0 || age > 30 * 864e5) throw new Error("Saved direct page stale");
        }
        if (!replay) updateAttempt(output, callId, { state: "issued", issued_at: issued });
        evidence.requests_used++;
        const attempt = {
          call_id: callId,
          url: next.href,
          state: "issued",
          ...retryOf ? { retry_of: retryOf } : {},
          issued_at: reservation.issued_at ?? issued
        };
        evidence.attempts.push(attempt);
        stage = "fetch";
        let response;
        let raw;
        try {
          if (!replay && pages.length > 0 && retryPass === 0 && minDelayMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, minDelayMs));
          }
          evidence.requests_issued_this_run = (evidence.requests_issued_this_run ?? 0) + (replay ? 0 : 1);
          response = replay ? { ok: true, status: 200, arrayBuffer: async () => rawPageBytes(replay) } : await fetcher(next, { redirect: "error", signal: AbortSignal.timeout(15e3) });
          attempt.http_status = response.status ?? 200;
          stage = "http";
          const rawBytes = response.arrayBuffer ? Buffer.from(await response.arrayBuffer()) : Buffer.from(await response.text(), "utf8");
          raw = rawBytes.toString("utf8");
          const pageRecord = {
            url: next.href,
            queried_at: replay?.queried_at ?? issued,
            response_sha256: createHash2("sha256").update(rawBytes).digest("hex"),
            raw_response: raw,
            raw_response_base64: rawBytes.toString("base64")
          };
          evidence.pages.push(pageRecord);
          const pagePath = path4.join(evidenceDir, `${callId}.page.json`);
          if (!replay) writeExclusive(pagePath, `${JSON.stringify(pageRecord, null, 2)}
`);
          attempt.evidence_path = path4.relative(cwd, pagePath).replaceAll(path4.sep, "/");
          if (!replay && retryPass < maxRetryPasses && (response.status === 429 || response.status === 503)) {
            attempt.state = "error";
            updateAttempt(output, callId, {
              state: "error",
              issued_confirmed: true,
              failure_stage: stage,
              http_status: response.status,
              evidence_path: attempt.evidence_path
            });
            const retryAfterHeader = response.headers?.get?.("retry-after");
            const waitMs = Math.min(
              5e3,
              Number.isFinite(Number(retryAfterHeader)) && Number(retryAfterHeader) >= 0 ? Number(retryAfterHeader) * 1e3 : 1e3
            );
            if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
            continue;
          }
          if (!response.ok) throw new Error(`Retail API HTTP ${response.status}; no direct-API retry`);
          stage = "decode";
          if (Buffer.byteLength(raw) > 10 * 1024 * 1024) throw new Error("Retail response exceeds evidence size limit");
          if (!Buffer.from(raw, "utf8").equals(rawBytes)) throw new Error("Invalid retail response UTF-8 bytes");
          pageBody = JSON.parse(raw);
          stage = "validation";
          validatePage(pageBody, request.query);
          pages.push({
            url: next.href,
            queried_at: pageRecord.queried_at,
            response_sha256: createHash2("sha256").update(rawBytes).digest("hex"),
            raw_response: raw,
            raw_response_base64: rawBytes.toString("base64")
          });
          attempt.state = "completed";
          updateAttempt(output, callId, {
            state: "completed",
            issued_confirmed: true,
            completed_at: (/* @__PURE__ */ new Date()).toISOString(),
            evidence_path: attempt.evidence_path,
            http_status: attempt.http_status
          });
          break;
        } catch (error) {
          attempt.state = "error";
          updateAttempt(output, callId, {
            state: "error",
            issued_confirmed: true,
            failure_stage: stage,
            http_status: response?.status,
            ...attempt.evidence_path ? { evidence_path: attempt.evidence_path } : {}
          });
          throw error;
        }
      }
      if (pageBody.NextPageLink === null) break;
      next = validateNextPageLink(pageBody.NextPageLink, request.query, next, queryOpts);
    }
    if (!pages.some((page) => JSON.parse(page.raw_response).Items.length)) throw new Error("No retail meters returned");
    evidence.status = "COMPLETE";
    evidence.pages = pages;
    assertSnapshots(failureSnapshots.filter((snapshot) => path4.basename(snapshot.path) !== "request-ledger.json"));
    verifyCapturedFailure(request.mcp_failure, void 0, cwd, ledgerPath);
    writeExclusive(output, `${JSON.stringify(evidence, null, 2)}
`);
    return evidence;
  } catch (cause) {
    evidence.status = "FAILED";
    let priorCompletedDirect = null;
    let priorBundlePath = null;
    let sameNormalizedRequest = false;
    if (stage === "reservation") {
      try {
        const targetQueryHash = digestObject({ ...request.query, page_url: initial.href });
        const requestQueryDigest = digestObject(request.query);
        const candidateAttempt = sharedLedger?.attempts?.find(
          (attempt) => attempt.source === "direct" && attempt.state === "completed" && attempt.query_hash === targetQueryHash && attempt.request_binding_path !== requestBinding
        ) ?? null;
        if (candidateAttempt && existsSync(evidenceDir)) {
          for (const entry of readdirSync(evidenceDir)) {
            if (!entry.endsWith(".json") || entry.endsWith(".failure.json") || entry === "request-ledger.json") continue;
            const candidateFile = path4.join(evidenceDir, entry);
            try {
              const doc = JSON.parse(readSnapshot(candidateFile).bytes);
              if (doc?.schema_version === "retail-price-evidence-v1" && doc?.status === "COMPLETE" && Array.isArray(doc.pages) && doc.pages.length > 0 && doc.request_binding_path === candidateAttempt.request_binding_path && digestObject(doc.query) === requestQueryDigest && Array.isArray(doc.attempts) && doc.attempts.some((a) => a.call_id === candidateAttempt.call_id && a.state === "completed")) {
                priorCompletedDirect = candidateAttempt;
                priorBundlePath = path4.relative(cwd, candidateFile).replaceAll("\\", "/");
                break;
              }
            } catch {
            }
          }
          if (priorCompletedDirect && priorBundlePath) {
            try {
              const priorBinding = JSON.parse(
                readSnapshot(path4.resolve(cwd, priorCompletedDirect.request_binding_path)).bytes
              );
              const currentBinding = JSON.parse(readSnapshot(path4.resolve(cwd, requestBinding)).bytes);
              sameNormalizedRequest = Boolean(priorBinding?.request_sha256) && priorBinding.request_sha256 === currentBinding?.request_sha256;
            } catch {
              sameNormalizedRequest = false;
            }
          }
        }
      } catch {
        priorCompletedDirect = null;
        priorBundlePath = null;
      }
    }
    const priorReuseHint = priorCompletedDirect && priorBundlePath ? sameNormalizedRequest ? `Identical direct query already completed under a same-input prior request binding (call_id: '${priorCompletedDirect.call_id}', evidence: '${priorBundlePath}'). Reuse '${priorBundlePath}' directly in estimate.evidence[] without provenance: "historical-import".` : `Identical direct query already completed under a prior request binding (call_id: '${priorCompletedDirect.call_id}', evidence: '${priorBundlePath}'). Reuse '${priorBundlePath}' with provenance: "historical-import" in estimate.evidence[] instead of re-fetching.` : null;
    evidence.failure = {
      code: priorReuseHint ? "PRIOR_DIRECT_EVIDENCE_EXISTS" : "RETAIL_EVIDENCE_FAILED",
      stage,
      ...cause?.code ? { os_error_code: String(cause.code) } : {},
      diagnostic: priorReuseHint ?? "Direct pricing request failed; inspect preserved evidence locally",
      ...priorCompletedDirect && priorBundlePath ? { prior_call_id: priorCompletedDirect.call_id, prior_evidence_path: priorBundlePath } : {}
    };
    evidence.ledger_counts = withLedger(output, (ledger) => {
      evidence.requests_used = ledger.attempts.filter((attempt) => {
        if (attempt.source !== "direct" || !attempt.issued_confirmed) return false;
        const { page_url: _page, ...query } = attempt.query;
        return digestObject(query) === digestObject(request.query);
      }).length;
      return ledgerCounts(ledger);
    });
    const failurePath = `${output}.failure.json`;
    if (!existsSync(failurePath)) writeExclusive(failurePath, `${JSON.stringify(evidence, null, 2)}
`);
    const httpStatus = evidence.attempts.at(-1)?.http_status;
    const error = new Error(
      priorReuseHint ? `Retail evidence failed at ${stage}: ${priorReuseHint}` : `Retail evidence failed at ${stage}${Number.isInteger(httpStatus) ? ` (HTTP ${httpStatus})` : ""}`
    );
    error.cause = { code: cause.code ?? "RETAIL_REQUEST_FAILED" };
    error.result = evidence;
    throw error;
  }
}
async function main(args = process.argv.slice(2)) {
  try {
    const { values } = parseArgs({
      args,
      options: {
        request: { type: "string" },
        output: { type: "string" },
        "retry-transient": { type: "boolean" },
        help: { type: "boolean" }
      }
    });
    if (values.help) {
      console.log(
        "Usage: node tools/scripts/fetch-retail-price-evidence.mjs --request REQUEST.json --output NEW-EVIDENCE.json [--retry-transient]\nRequires query, current mcp_failure {kind, recorded_at, attempts}, remaining_requests.\nPublic Consumption prices only; no auth, no redirects; optional single --retry-transient for HTTP 429/503; max four pages, 15s/page.\nWrites evidence exclusively after complete validation; never overwrites or calculates an estimate."
      );
      return 0;
    }
    if (!values.request || !values.output) throw new Error("--request and --output are required");
    try {
      lstatSync(values.output);
      throw new Error("Output already exists; preserve prior evidence and select a new path");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const evidence = await fetchRetailEvidence(JSON.parse(readFileSync(values.request, "utf8")), fetch, {
      outputPath: values.output,
      retryTransient: Boolean(values["retry-transient"])
    });
    console.log(
      JSON.stringify({ status: "EVIDENCE_READY", file_path: values.output, requests_used: evidence.requests_used })
    );
    return 0;
  } catch (error) {
    const failure = error.result?.failure;
    console.error(
      JSON.stringify({
        status: "FAILED",
        code: failure?.code ?? "PREFLIGHT_FAILED",
        stage: failure?.stage ?? "preflight",
        requests_used: error.result?.requests_used ?? 0,
        ledger_counts: error.result?.ledger_counts,
        ...failure?.prior_call_id ? { prior_call_id: failure.prior_call_id } : {},
        ...failure?.prior_evidence_path ? { prior_evidence_path: failure.prior_evidence_path } : {},
        diagnostic: failure?.diagnostic ?? "Retail fallback failed; preserve the durable ledger and inspect local evidence"
      })
    );
    return 1;
  }
}
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path4.basename(process.argv[1]) === "fetch-retail-price-evidence.mjs" && path4.resolve(process.argv[1]) === fileURLToPath3(import.meta.url)) process.exit(await main());

// tools/scripts/_lib/retail-catalog.mjs
var ENDPOINT2 = "https://prices.azure.com/api/retail/prices";
var FILTERS2 = ["serviceName", "armSkuName", "armRegionName", "productName", "skuName", "meterName", "priceType"];
var QUERY_KEYS2 = [...FILTERS2, "currencyCode"];
var CACHE_TTL_MS = 24 * 60 * 60 * 1e3;
function validateCatalogQuery(query, options = {}) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw new Error("query must be an object");
  }
  for (const [key, value] of Object.entries(query)) {
    if (!QUERY_KEYS2.includes(key) || typeof value !== "string" || value.length > 200 || [...value].some((c) => c.charCodeAt(0) < 32)) {
      throw new Error(`Invalid catalog query field: ${key}`);
    }
  }
  const allowedPriceTypes = options.allowReservation ? ["Consumption", "Reservation"] : ["Consumption"];
  if (!query.serviceName?.trim() || !allowedPriceTypes.includes(query.priceType) || !/^[A-Z]{3}$/.test(query.currencyCode ?? "")) {
    throw new Error("Explicit serviceName, valid priceType, and 3-letter currencyCode are required");
  }
}
function buildRetailCatalogUrl(query, options = {}) {
  validateCatalogQuery(query, options);
  const url = new URL(ENDPOINT2);
  url.searchParams.set(
    "$filter",
    FILTERS2.filter((key) => Object.hasOwn(query, key)).map((key) => `${key} eq '${query[key].replaceAll("'", "''")}'`).join(" and ")
  );
  url.searchParams.set("currencyCode", query.currencyCode);
  return url;
}
function validateCatalogPage(body, query) {
  if (!body || typeof body !== "object" || !Array.isArray(body.Items)) {
    throw new Error("Invalid Retail Prices API payload");
  }
  if (body.BillingCurrency !== query.currencyCode) {
    throw new Error("Returned currency differs from requested currency");
  }
  if (body.NextPageLink !== null && typeof body.NextPageLink !== "string") {
    throw new Error("Missing pagination termination metadata");
  }
  for (const row of body.Items) {
    if (!row || typeof row !== "object") throw new Error("Invalid meter row");
    if (row.currencyCode !== query.currencyCode || row.type !== query.priceType) {
      throw new Error("Returned meter currency or priceType differs from query");
    }
    if (typeof row.retailPrice !== "number" || !Number.isFinite(row.retailPrice) || row.retailPrice < 0) {
      throw new Error("Invalid retailPrice");
    }
    if (typeof row.tierMinimumUnits !== "number" || !Number.isFinite(row.tierMinimumUnits) || row.tierMinimumUnits < 0) {
      throw new Error("Missing or invalid tierMinimumUnits");
    }
    for (const key of ["meterId", "productName", "skuName", "meterName", "unitOfMeasure", "effectiveStartDate"]) {
      if (typeof row[key] !== "string" || !row[key]) throw new Error(`Missing meter field: ${key}`);
    }
    for (const key of FILTERS2.filter((k) => k !== "priceType" && Object.hasOwn(query, k))) {
      if (row[key] !== query[key]) throw new Error(`Returned meter does not match ${key}`);
    }
  }
}
function validateCatalogNextPageLink(link, query, previousUrl, previousItemsCount, options = {}) {
  const initial = buildRetailCatalogUrl(query, options);
  const candidate = new URL(link);
  const prior = new URL(previousUrl);
  const priorSkip = Number(prior.searchParams.get("$skip") ?? 0);
  const nextSkipRaw = candidate.searchParams.get("$skip") ?? "";
  const priorTop = prior.searchParams.get("$top");
  const nextTop = candidate.searchParams.get("$top");
  if (candidate.origin !== initial.origin || candidate.pathname !== initial.pathname || candidate.username || candidate.password || candidate.hash || candidate.searchParams.get("$filter") !== initial.searchParams.get("$filter") || candidate.searchParams.get("currencyCode") !== query.currencyCode || [...candidate.searchParams.keys()].some((k) => !["$filter", "currencyCode", "$skip", "$top"].includes(k)) || [...candidate.searchParams.keys()].some((k) => candidate.searchParams.getAll(k).length !== 1) || !/^\d+$/.test(nextSkipRaw) || Number(nextSkipRaw) <= priorSkip || Number.isInteger(previousItemsCount) && previousItemsCount > 0 && Number(nextSkipRaw) !== priorSkip + previousItemsCount || priorTop !== nextTop || nextTop !== null && !/^\d+$/.test(nextTop)) {
    throw new Error("Unsafe, discontinuous, or query-changing pagination link");
  }
  return candidate;
}

// tools/scripts/render-sku-manifest-md.mjs
import fs5 from "node:fs";
import path5 from "node:path";
import { fileURLToPath as fileURLToPath4 } from "node:url";
var ROOT = path5.resolve(path5.dirname(fileURLToPath4(import.meta.url)), "../..");
function parseArgs2(argv) {
  const args = { project: null, in: null, out: null, root: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--in") args.in = argv[++i];
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--root") args.root = argv[++i];
    else if (!a.startsWith("--") && !args.project) args.project = a;
  }
  return args;
}
function resolvePaths(args) {
  const workspaceRoot = path5.resolve(args.root || process.cwd());
  if (args.in && args.out) return { inPath: path5.resolve(workspaceRoot, args.in), outPath: path5.resolve(workspaceRoot, args.out), workspaceRoot };
  if (!args.project) {
    throw new Error("Usage: render-sku-manifest-md.mjs <project> [--root <dir>] | --in <json> --out <md>");
  }
  const projDir = path5.join(workspaceRoot, "agent-output", args.project);
  return {
    inPath: resolveContractPath(projDir, "sku-manifest.json"),
    outPath: path5.join(projDir, "sku-manifest.md"),
    workspaceRoot
  };
}
var CHECK = "\u2705";
var CROSS = "\u274C";
function fmtZonal(zonal) {
  if (zonal === true) return CHECK;
  if (zonal === false) return CROSS;
  return "Unknown";
}
function fmtCapacity(cap) {
  if (!cap || typeof cap !== "object") return "Unknown";
  const mode = cap.mode ?? "\u2014";
  if (mode === "autoscale") {
    const min = cap.min ?? "\u2014";
    const max = cap.max ?? "\u2014";
    const def2 = cap.default ?? "\u2014";
    return `\`${mode}: ${min}-${max} (default ${def2})\``;
  }
  const def = cap.default ?? "\u2014";
  return `\`${mode} (default ${def})\``;
}
function fmtCommitment(c) {
  if (!c || typeof c !== "object") return "Unknown";
  if (c.type === "on-demand") return "`on-demand`";
  if (c.term_years) return `\`${c.type}\` (\`${c.term_years}yr\`)`;
  return `\`${c.type}\``;
}
function fmtRegions(regions) {
  if (!Array.isArray(regions) || regions.length === 0) return "\u2014";
  return regions.map((r) => `\`${r}\``).join(", ");
}
function fmtSla(svc) {
  const target = svc.sla_target ?? "\u2014";
  const achieved = svc.sla_achieved ?? "\u2014";
  return `\`${target}\` / \`${achieved}\``;
}
function fmtRequires(svc) {
  const r = svc.requires ?? [];
  if (r.length === 0) return "\u2014";
  return r.map((x) => `\`${x}\``).join(", ");
}
function mdEscape(s) {
  if (s == null) return "";
  return String(s).replace(/\\/g, "\\\\").replace(/\|/g, "\\|");
}
function renderHeader(json) {
  return [
    `# \u{1F4E6} SKU Manifest - ${json.project}`,
    "",
    "![Artifact](https://img.shields.io/badge/Artifact-SKU%20Manifest-blue?style=for-the-badge)",
    "![Status](https://img.shields.io/badge/Status-Draft-orange?style=for-the-badge)",
    "![Schema](https://img.shields.io/badge/Schema-sku--manifest--v1-purple?style=for-the-badge)",
    "",
    "<details open>",
    "<summary><strong>\u{1F4D1} Manifest Contents</strong></summary>",
    "",
    "- [Overview](#overview)",
    "- [Environments](#environments)",
    ...(json.subscriptions ?? []).length ? ["- [Subscriptions](#subscriptions)"] : [],
    ...(json.stamps ?? []).length ? ["- [Stamps](#stamps)"] : [],
    "- [Services](#services)",
    "- [Revision History](#revision-history)",
    "- [Open Substitutions](#open-substitutions)",
    "",
    "</details>",
    "",
    `> Rendered from \`sku-manifest.json\` (rev ${json.current_revision}) by \`tools/scripts/render-sku-manifest-md.mjs\`.`,
    ">",
    "> **Do not hand-edit this file.** Mutate `sku-manifest.json` and re-run",
    "> the renderer (wired into lefthook + CI). Authoring rules:",
    "> [`.github/instructions/sku-manifest.instructions.md`](../../.github/instructions/sku-manifest.instructions.md).",
    ""
  ];
}
function renderOverview(json) {
  const envs = (json.environments ?? []).join(", ") || "\u2014";
  const serviceCount = (json.services ?? []).length;
  return [
    "## Overview",
    "",
    "| Field            | Value                                                      |",
    "| ---------------- | ---------------------------------------------------------- |",
    `| Project          | \`${json.project}\`                                        |`,
    `| Default region   | \`${json.default_region}\` (per-service \`regions[]\` inherits this) |`,
    "| Schema version   | `sku-manifest-v1`                                          |",
    `| Current revision | \`${json.current_revision}\`                               |`,
    `| Last updated     | \`${json.updated_at}\`                                     |`,
    `| Environments     | \`${envs}\` (comma-separated)                              |`,
    `| Service count    | \`${serviceCount}\`                                        |`,
    "",
    "**Scope**: creative SKU decisions only \u2014 App Service plans, VMs/VMSS, SQL,",
    "Cosmos, AKS pools, Redis, APIM, App Gateway, Storage replication tiers.",
    "",
    "**Out of scope** (do not add to `services[]`): bandwidth, Log Analytics,",
    "vnet, subnet, NSG, route table, public IP, diagnostics. See",
    "[`.github/instructions/sku-manifest.instructions.md`](../../.github/instructions/sku-manifest.instructions.md).",
    ""
  ];
}
function renderEnvironments(json) {
  const envs = json.environments ?? [];
  if (envs.length === 0) {
    return ["## Environments", "", "_No environments declared._", ""];
  }
  const lines = ["## Environments", "", "| Environment | In scope | Notes |", "| ----------- | -------- | ----- |"];
  for (const e of envs) {
    lines.push(`| \`${e}\` | ${CHECK} | \u2014 |`);
  }
  lines.push("");
  return lines;
}
function renderSubscriptions(json) {
  const subscriptions = [...json.subscriptions ?? []].sort((a, b) => a.id.localeCompare(b.id));
  if (!subscriptions.length) return [];
  return [
    "## Subscriptions",
    "",
    "| `id` | Display name | Azure subscription GUID | Role |",
    "| ---- | ------------ | ----------------------- | ---- |",
    ...subscriptions.map(
      (s) => `| \`${mdEscape(s.id)}\` | ${mdEscape(s.display_name)} | ${s.subscription_id ? `\`${mdEscape(s.subscription_id)}\`` : "\u2014"} | ${mdEscape(s.role ?? "\u2014")} |`
    ),
    ""
  ];
}
function renderStamps(json) {
  const stamps = [...json.stamps ?? []].sort((a, b) => a.id.localeCompare(b.id));
  if (!stamps.length) return [];
  return [
    "## Stamps",
    "",
    "> Each stamp deploys every service. Subscription inherits the service attribution when absent.",
    "",
    "| `id` | Label | Subscription | Environments | Regions | Service overrides | Notes |",
    "| ---- | ----- | ------------ | ------------ | ------- | ----------------- | ----- |",
    ...stamps.map((s) => {
      const environments = (s.environments?.length ? s.environments : json.environments) ?? [];
      const overrides = Object.entries(s.service_overrides ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([id, override]) => `\`${mdEscape(id)}\`: \`${mdEscape(JSON.stringify(override))}\``).join("; ");
      return `| \`${mdEscape(s.id)}\` | ${mdEscape(s.label ?? "\u2014")} | ${s.subscription ? `\`${mdEscape(s.subscription)}\`` : "Per service"} | ${fmtRegions(environments)} | ${fmtRegions(s.regions)} | ${overrides || "\u2014"} | ${mdEscape(s.notes ?? "\u2014")} |`;
    }),
    ""
  ];
}
function renderServiceRow(svc, { showObserved, showSubscription }) {
  const id = `\`${svc.id}\``;
  const service = mdEscape(svc.service ?? "\u2014");
  const size = `\`${mdEscape(svc.size ?? "\u2014")}\``;
  const capacity = fmtCapacity(svc.capacity);
  const zonal = fmtZonal(svc.zonal);
  const regions = fmtRegions(svc.regions);
  const sla = fmtSla(svc);
  const commitment = fmtCommitment(svc.commitment);
  const source = `\`${svc.source ?? "\u2014"}\``;
  const rev = `\`${svc.last_modified_rev ?? "\u2014"}\``;
  const observed = showObserved ? ` ${svc.observed_sku ? `\`${mdEscape(svc.observed_sku)}\`` : "\u2014"} |` : "";
  const subscription = showSubscription ? ` ${svc.subscription ? `\`${mdEscape(svc.subscription)}\`` : "Per stamp / unspecified"} |` : "";
  return `| ${id} | ${service} | ${size} |${observed}${subscription} ${capacity} | ${zonal} | ${regions} | ${sla} | ${commitment} | ${source} | ${rev} |`;
}
function renderServices(json) {
  const services = [...json.services ?? []].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const showObserved = services.some((s) => s.observed_sku !== void 0);
  const showSubscription = (json.subscriptions ?? []).length > 0 || services.some((s) => s.subscription !== void 0) || (json.stamps ?? []).some((s) => s.subscription !== void 0);
  const lines = [
    "## Services",
    "",
    "> Rendered from `sku-manifest.json` `services[]`. Per-environment values",
    "> reflect `environment_overrides` on top of the base entry.",
    "",
    `| \`id\` | Service | Size (base) |${showObserved ? " Observed SKU |" : ""}${showSubscription ? " Subscription |" : ""} Capacity | Zonal | Regions | SLA target / achieved | Commitment | Source | Rev |`,
    `| ---- | ------- | ----------- |${showObserved ? " ------------ |" : ""}${showSubscription ? " ------------ |" : ""} -------- | ----- | ------- | --------------------- | ---------- | ------ | --- |`
  ];
  if (services.length === 0) {
    lines.push(
      `| _none_ | \u2014 | \u2014 |${showObserved ? " \u2014 |" : ""}${showSubscription ? " \u2014 |" : ""} \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 |`
    );
  } else {
    for (const svc of services) lines.push(renderServiceRow(svc, { showObserved, showSubscription }));
  }
  lines.push("");
  return { lines, services };
}
function renderOverrides(services) {
  const withOverrides = services.filter((s) => {
    const o = s.environment_overrides;
    return o && typeof o === "object" && Object.keys(o).length > 0;
  });
  const lines = ["### Per-environment overrides", ""];
  if (withOverrides.length === 0) {
    lines.push("_No services declare environment overrides._", "");
    return lines;
  }
  lines.push(
    "Only services with non-empty `environment_overrides` appear below.",
    "",
    "| `id` | Env | Size | Capacity | Zonal | Regions | Commitment | Notes |",
    "| ---- | --- | ---- | -------- | ----- | ------- | ---------- | ----- |"
  );
  for (const svc of withOverrides) {
    for (const env of Object.keys(svc.environment_overrides).sort()) {
      const ov = svc.environment_overrides[env];
      const size = `\`${ov.size ?? svc.size ?? "\u2014"}\``;
      const cap = fmtCapacity(ov.capacity ?? svc.capacity);
      const zonal = fmtZonal(ov.zonal ?? svc.zonal);
      const regions = fmtRegions(ov.regions ?? svc.regions);
      const commit = fmtCommitment(ov.commitment ?? svc.commitment);
      const notes = mdEscape(ov.notes ?? "\u2014");
      lines.push(`| \`${svc.id}\` | \`${env}\` | ${size} | ${cap} | ${zonal} | ${regions} | ${commit} | ${notes} |`);
    }
  }
  lines.push("");
  return lines;
}
function renderRequires(services) {
  const lines = [
    "### Feature requirements",
    "",
    "| `id` | `requires[]` | Verified at Step 4 |",
    "| ---- | ------------ | ------------------ |"
  ];
  if (services.length === 0) {
    lines.push("| _none_ | \u2014 | \u2014 |");
  } else {
    for (const svc of services) {
      lines.push(`| \`${svc.id}\` | ${fmtRequires(svc)} | ${CHECK} / ${CROSS} |`);
    }
  }
  lines.push("");
  return lines;
}
function renderCostEstimate(services) {
  const lines = [
    "### Cost estimate (USD/month)",
    "",
    "> Populated by `cost-estimate-subagent` via `manifest_writeback[]` \u2014",
    "> Architect never types prices from parametric knowledge.",
    "",
    "| `id` | `cost_estimate_monthly_usd` | Confidence |",
    "| ---- | --------------------------- | ---------- |"
  ];
  let any = false;
  for (const svc of services) {
    if (svc.cost_estimate_monthly_usd === void 0 || svc.cost_estimate_monthly_usd === null) continue;
    any = true;
    const cost = `\`$${Number(svc.cost_estimate_monthly_usd).toFixed(2)}\``;
    const conf = `\`${svc.cost_confidence ?? "\u2014"}\``;
    lines.push(`| \`${svc.id}\` | ${cost} | ${conf} |`);
  }
  if (!any) lines.push("| _none priced yet_ | \u2014 | \u2014 |");
  lines.push("");
  return lines;
}
function renderActualSkus(services) {
  const withActual = services.filter((s) => s.actual_sku !== void 0 && s.actual_sku !== null);
  if (withActual.length === 0) return [];
  const lines = [
    "### As-built actual SKUs",
    "",
    "> Populated by `08-As-Built` from deployed Azure state. Drift rows are flagged.",
    "",
    "| `id` | Env | Region | Planned `size` | `actual_sku` | Drift |",
    "| ---- | --- | ------ | -------------- | ------------ | ----- |"
  ];
  for (const svc of withActual) {
    if (typeof svc.actual_sku !== "object" || Array.isArray(svc.actual_sku)) {
      throw new Error(`services[${svc.id}].actual_sku must be an environment \u2192 region \u2192 SKU map (see schema)`);
    }
    for (const env of Object.keys(svc.actual_sku).sort()) {
      const byRegion = svc.actual_sku[env] ?? {};
      const plannedSize = svc.environment_overrides?.[env]?.size ?? svc.size;
      for (const region of Object.keys(byRegion).sort()) {
        const actualSku = byRegion[region];
        const drift = actualSku === plannedSize ? `${CHECK} match` : `\u26A0\uFE0F drift`;
        lines.push(
          `| \`${svc.id}\` | \`${env}\` | \`${region}\` | \`${mdEscape(plannedSize)}\` | \`${mdEscape(actualSku)}\` | ${drift} |`
        );
      }
    }
  }
  lines.push("");
  return lines;
}
function renderRevisions(json) {
  const lines = [
    "## Revision History",
    "",
    "> Append-only. Each row is metadata about a git commit / apex-recall checkpoint.",
    "",
    "| `rev` | Step | Agent | Created (UTC) | Summary | Changed `id`s | Commit | Checkpoint |",
    "| ----- | ---- | ----- | ------------- | ------- | ------------- | ------ | ---------- |"
  ];
  const revs = [...json.revisions ?? []].sort((a, b) => a.rev - b.rev);
  if (revs.length === 0) {
    lines.push("| _none_ | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 |");
  } else {
    for (const rv of revs) {
      const ids = Array.isArray(rv.changed_ids) ? rv.changed_ids.map((x) => `\`${x}\``).join(", ") : "\u2014";
      const commit = rv.commit_sha ? `\`${rv.commit_sha}\`` : "\u2014";
      const ckpt = rv.apex_recall_checkpoint ? `\`${rv.apex_recall_checkpoint}\`` : "\u2014";
      lines.push(
        `| \`${rv.rev}\` | \`${rv.step ?? "\u2014"}\` | \`${rv.agent ?? "\u2014"}\` | \`${rv.created_at ?? "\u2014"}\` | ${mdEscape(rv.summary ?? "\u2014")} | ${ids || "\u2014"} | ${commit} | ${ckpt} |`
      );
    }
  }
  lines.push("");
  return lines;
}
function renderOpenSubstitutions(json) {
  const subs = json.open_substitutions ?? [];
  const lines = [
    "## Open Substitutions",
    "",
    "> Captured at Step 6 (Deploy) when a planned SKU is unavailable due to",
    "> quota / region capacity. Mirrors `decisions.sku_overrides[]` in",
    "> `00-session-state.json`.",
    ""
  ];
  if (subs.length === 0) {
    lines.push("> **None open** \u2014 all SKUs deployed as planned.", "");
    return lines;
  }
  lines.push(
    "| `id` | Env / Region | Planned `size` | Substituted | Reason | Resolution |",
    "| ---- | ------------ | -------------- | ----------- | ------ | ---------- |"
  );
  for (const s of subs) {
    lines.push(
      `| \`${s.id}\` | \`${s.env}\` / \`${s.region}\` | \`${s.planned_size}\` | \`${s.substituted_size}\` | ${mdEscape(s.reason ?? "\u2014")} | \`${s.resolution ?? "\u2014"}\` |`
    );
  }
  lines.push("");
  return lines;
}
function renderFooter() {
  return [
    "---",
    "",
    "## References",
    "",
    "- Schema: [`tools/schemas/sku-manifest.schema.json`](../../tools/schemas/sku-manifest.schema.json)",
    "- Authoring rules: [`.github/instructions/sku-manifest.instructions.md`](../../.github/instructions/sku-manifest.instructions.md)",
    "- Renderer: `node tools/scripts/render-sku-manifest-md.mjs <project>`",
    "- Validators: `npm run validate:sku-manifest` + `npm run validate:sku-iac-coverage`",
    ""
  ];
}
function selfValidate(json, rendered) {
  const m = rendered.match(/\|\s*Current revision\s*\|\s*`(\d+)`/);
  if (!m) throw new Error("Self-check failed: rendered MD missing 'Current revision' cell");
  const renderedRev = Number(m[1]);
  if (renderedRev !== json.current_revision) {
    throw new Error(
      `Self-check failed: rendered current_revision (${renderedRev}) != JSON current_revision (${json.current_revision})`
    );
  }
}
function renderManifest(json) {
  const { lines: serviceLines, services } = renderServices(json);
  const sorted = services;
  const out = [
    ...renderHeader(json),
    ...renderOverview(json),
    ...renderEnvironments(json),
    ...renderSubscriptions(json),
    ...renderStamps(json),
    ...serviceLines,
    ...renderOverrides(sorted),
    ...renderRequires(sorted),
    ...renderCostEstimate(sorted),
    ...renderActualSkus(sorted),
    ...renderRevisions(json),
    ...renderOpenSubstitutions(json),
    ...renderFooter()
  ];
  let text = out.join("\n");
  if (!text.endsWith("\n")) text += "\n";
  return text;
}
function renderSkuManifestFile({ project = null, inPath: rawIn = null, outPath: rawOut = null, root = process.cwd() } = {}) {
  const { inPath, outPath, workspaceRoot } = resolvePaths({ project, in: rawIn, out: rawOut, root });
  if (!fs5.existsSync(inPath)) {
    throw new Error(`[render-sku-manifest-md] JSON not found: ${inPath}`);
  }
  let json;
  try {
    json = JSON.parse(fs5.readFileSync(inPath, "utf-8"));
  } catch (err) {
    throw new Error(`[render-sku-manifest-md] Failed to parse JSON: ${err.message}`);
  }
  const rendered = renderManifest(json);
  selfValidate(json, rendered);
  if (fs5.existsSync(outPath)) {
    const existing = fs5.readFileSync(outPath, "utf-8");
    if (existing === rendered) {
      return { written: false, outPath, relativeOutPath: path5.relative(workspaceRoot, outPath), revision: json.current_revision, rendered };
    }
  }
  fs5.mkdirSync(path5.dirname(outPath), { recursive: true });
  fs5.writeFileSync(outPath, rendered, "utf-8");
  return { written: true, outPath, relativeOutPath: path5.relative(workspaceRoot, outPath), revision: json.current_revision, rendered };
}
function main2(argv = process.argv.slice(2)) {
  try {
    const args = parseArgs2(argv);
    const result = renderSkuManifestFile({
      project: args.project,
      inPath: args.in,
      outPath: args.out,
      root: args.root || ROOT
    });
    if (!result.written) {
      console.log(`[render-sku-manifest-md] ${result.relativeOutPath} already up-to-date`);
    } else {
      console.log(`[render-sku-manifest-md] Wrote ${result.relativeOutPath} (rev ${result.revision})`);
    }
    return 0;
  } catch (err) {
    console.error(err.message);
    return 1;
  }
}
var isCli = !globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path5.basename(process.argv[1]) === "render-sku-manifest-md.mjs" && path5.resolve(process.argv[1]) === fileURLToPath4(import.meta.url);
if (isCli) {
  process.exit(main2());
}

// tools/scripts/cost-estimate.mjs
var MAX_SHARED_REQUESTS = 20;
var PORTFOLIO_SHARED_REQUESTS = 60;
var HOURS_PER_MONTH = 730;
var DAYS_PER_MONTH = 365 / 12;
function maxRequestsFor(obj) {
  return obj?.budget_tier === "portfolio" || obj?.request_snapshot?.budget_tier === "portfolio" ? PORTFOLIO_SHARED_REQUESTS : MAX_SHARED_REQUESTS;
}
var ALLOWED_DATA_SOURCES = /* @__PURE__ */ new Set([
  "Azure MCP pricing_get",
  "Azure MCP pricing_get + Azure Retail Prices API (direct fallback)",
  "Azure Retail Prices API (direct fallback)",
  "Azure Retail Prices API"
]);
var VARIABLE_SERVICE_NAMES = /* @__PURE__ */ new Set(["Key Vault", "Log Analytics", "Azure DNS"]);
function serviceRecipe(line) {
  const service = String(line.service_name).toLowerCase().replace(/^azure /, "");
  if (service === "managed disks" || /managed disks/i.test(line.product_name ?? "")) return null;
  if (/^(bandwidth|data transfer)$/.test(service)) return ["egress_gb"];
  if (/^(private link|private endpoint|private endpoints|virtual network private link)$/.test(service) || service === "virtual network" && /private (link|endpoint)/i.test(`${line.product_name ?? ""} ${line.meter_name ?? ""}`)) {
    const entries = Array.isArray(line.usage) ? line.usage : line.usage ? [line.usage] : [];
    const hasProcessedGb = entries.some((entry) => entry?.dimension === "processed_gb" || Object.hasOwn(entry ?? {}, "processed_gb"));
    const hasDirectional = entries.some(
      (entry) => entry?.dimension === "ingress_gb" || entry?.dimension === "egress_gb" || Object.hasOwn(entry ?? {}, "ingress_gb") || Object.hasOwn(entry ?? {}, "egress_gb")
    );
    return hasProcessedGb && !hasDirectional ? ["hours", "processed_gb"] : ["hours", "ingress_gb", "egress_gb"];
  }
  if (service === "virtual network" && /peering/i.test(`${line.product_name ?? ""} ${line.meter_name ?? ""}`))
    return ["ingress_gb", "egress_gb"];
  if (/^(public ip|public ip address|public ip addresses|publicipaddresses)$/.test(service) || service === "virtual network" && /(?:(?:public|static|egress)[-\s_]*ip\b|ip address)/i.test(
    `${line.product_name ?? ""} ${line.sku ?? ""} ${line.meter_name ?? ""} ${line.name ?? ""}`
  ))
    return ["hours"];
  if (/^(storage|storage account|storage accounts)$/.test(service)) {
    return /\bhot\b/i.test(line.sku ?? "") ? ["capacity_gb", "read_operations", "write_operations"] : ["capacity_gb", "read_operations", "write_operations", "egress_gb"];
  }
  if (/cosmos/.test(service))
    return /serverless/i.test(line.sku) ? ["request_units", "storage_gb"] : ["provisioned_ru", "storage_gb"];
  if (service === "nat gateway") return ["hours", "processed_gb"];
  if (service === "firewall") return ["hours", "processed_gb"];
  if (service === "application gateway") {
    return /(?:standard|waf)_?v2/i.test(line.sku ?? "") ? ["hours", "cu_hours"] : ["hours", "processed_gb"];
  }
  if (/^(?:database for )?(?:postgresql|mysql)$/.test(service)) return ["hours", "storage_gb"];
  if (service === "service bus") {
    if (/\bpremium\b/i.test(line.sku)) return null;
    if (/\bstandard\b/i.test(line.sku)) return ["hours", "operations"];
    if (/\bbasic\b/i.test(line.sku)) return ["operations"];
    return void 0;
  }
  if (service === "container apps") {
    if (/consumption|standard/i.test(line.sku)) return ["vcpu_seconds", "gib_seconds", "requests"];
    if (/\b(?:dedicated|d\d+|e\d+)\b/i.test(line.sku)) return null;
    return void 0;
  }
  if (service === "site recovery") return ["protected_instances"];
  if (service === "backup") return ["protected_instances", "vault_storage_gb"];
  if (/^(vpn gateway|virtual network gateways?)$/.test(service)) return null;
  if (service === "expressroute") return /gateway/i.test(line.product_name ?? "") ? null : ["circuits"];
  if (/^(cloud hsm|payment hsm|microsoft azure payment hsm)$/.test(service)) return null;
  if (service === "load balancer") return ["hours"];
  if (/^(email|communication services email)$/.test(service)) return ["emails"];
  if (service === "data factory") return ["activity_runs", "diu_hours"];
  if (/^(synapse analytics|microsoft fabric)$/.test(service)) return null;
  if (service === "virtual machines licenses") return null;
  if (service === "virtual network") return void 0;
  if (/^(front door|front door service)$/.test(service)) return ["hours", "requests", "egress_gb"];
  if (/^(foundry models|openai|cognitive services)$/.test(service)) return ["input_tokens", "output_tokens"];
  if (/^(private )?dns(?: zones?)?$/.test(service)) return ["zones", "queries"];
  if (service === "sql database" && /serverless/i.test(line.sku)) return ["vcore_seconds", "storage_gb"];
  if (service === "key vault" && /hsm pool/i.test(line.product_name ?? "")) return null;
  if (/^(key vault|log analytics(?: workspace)?|monitor)$/.test(service)) return [];
  if (/^(app service(?: plan)?|virtual machines?|sql database|sql managed instance|bastion|container registry|managed redis|redis cache|cache for redis)$/.test(
    service
  ))
    return null;
  return void 0;
}
var ALLOWED_REQUEST_LINE_KEYS = /* @__PURE__ */ new Set([
  "name",
  "label",
  "service_name",
  "sku",
  "region",
  "quantity",
  "usage",
  "meter_name",
  "upper_bound_ok",
  "notes",
  "subscription",
  "resource_id",
  "charge_id",
  "commitment",
  "product_name",
  "sku_name",
  "billing_region",
  "native_unit",
  "meter_applicability",
  "operating_system",
  "license",
  "redundancy",
  "hours_per_month",
  "ri_breakeven_verified"
]);
function validateBillableDimensions(line, purpose) {
  if (purpose === "rate-quote") {
    if (!String(line.service_name ?? "").trim()) return [`${line.name}: service_name is required`];
    return typeof line.meter_applicability === "string" && line.meter_applicability.trim() && typeof line.native_unit === "string" && line.native_unit.trim() ? [] : [`${line.name}: rate-quote requires meter_applicability and native_unit, not guessed monthly usage`];
  }
  const recipe = serviceRecipe(line);
  if (recipe === void 0) return [`${line.name}: unsupported service recipe; explicit billing-input gap`];
  const errors = validateUsageEntry(line.name, line.service_name, line.sku, line.usage);
  if (Object.hasOwn(line, "pricing_context")) {
    errors.push(
      `${line.name}: pricing_context is unverifiable from native retail evidence; remove 'pricing_context' and put freeform context in 'notes'`
    );
  }
  if (line.source_kind !== "manifest" && line.input_semantics && typeof line.input_semantics === "object") {
    for (const key of Object.keys(line.input_semantics)) {
      if (key === "pricing_context" || ALLOWED_REQUEST_LINE_KEYS.has(key)) continue;
      errors.push(`${line.name}: unsupported request key '${key}'; remove it or move freeform context to 'notes'`);
    }
  }
  const serviceLower = String(line.service_name ?? "").toLowerCase().replace(/^azure /, "");
  const usageList = Array.isArray(line.usage) ? line.usage : line.usage ? [line.usage] : [];
  const hasDim = (dim) => usageList.some((entry) => entry?.dimension === dim || Object.hasOwn(entry ?? {}, dim));
  if (serviceLower === "application gateway" && /(?:standard|waf)_?v2/i.test(line.sku ?? "")) {
    if (hasDim("processed_gb")) {
      errors.push(
        `${line.name}: Application Gateway v2 (${line.sku}) does not have a separate Data Processed (GB) meter; remove 'processed_gb' and bill via 'hours' + 'cu_hours'`
      );
    }
    if (hasDim("capacity_units") && !hasDim("cu_hours")) {
      errors.push(
        `${line.name}: Application Gateway v2 bills Capacity Units per 1/Hour; replace average 'capacity_units' with explicit 'cu_hours' (avg_CUs * hours_per_month, unit: 'cu_hours')`
      );
    }
  }
  const isFixedMonthlyDisk = (serviceLower === "managed disks" || /managed disks/i.test(line.product_name ?? "")) && /^(?:E|P|S)\d+/i.test(String(line.sku ?? "").trim()) && !/ultra|v2/i.test(`${line.sku ?? ""} ${line.product_name ?? ""}`);
  if (isFixedMonthlyDisk && hasDim("capacity_gb")) {
    errors.push(
      `${line.name}: fixed-size Managed Disk SKU '${line.sku}' is billed flat per 1/Month, not per GB; remove 'capacity_gb' and use months: 1 or omit usage`
    );
  }
  if (!recipe?.length) return errors;
  const usage = Array.isArray(line.usage) ? line.usage : [line.usage];
  for (const dimension of recipe) {
    const item = usage.find((entry) => entry?.dimension === dimension || Object.hasOwn(entry ?? {}, dimension));
    const value = item?.dimension === dimension ? item.amount : item?.[dimension];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value === 0 && item?.zero_usage_confirmed !== true)
      errors.push(`${line.name}: requires known billable dimension '${dimension}' (explicit confirmed zero allowed)`);
  }
  return errors;
}
function retainPricingSemantics(item) {
  return {
    input_semantics: structuredClone(item),
    subscription: item.subscription ?? null,
    ...Object.fromEntries(
      [
        "subscription",
        "resource_id",
        "charge_id",
        "commitment",
        "product_name",
        "sku_name",
        "billing_region",
        "native_unit",
        "meter_applicability",
        "operating_system",
        "license",
        "redundancy",
        "pricing_context",
        "hours_per_month",
        "ri_breakeven_verified"
      ].filter((key) => item[key] !== void 0).map((key) => [key, structuredClone(item[key])])
    )
  };
}
var SERVICE_QUERY_GROUP_ALIASES = /* @__PURE__ */ new Map([
  ["azure storage", "Storage"],
  ["storage", "Storage"],
  ["storage account", "Storage"],
  ["storage accounts", "Storage"],
  ["azure storage account", "Storage"],
  ["azure storage accounts", "Storage"],
  ["managed disks", "Storage"],
  ["azure managed disks", "Storage"],
  ["app service", "Azure App Service"],
  ["azure app service", "Azure App Service"],
  ["app service plan", "Azure App Service"],
  ["azure app service plan", "Azure App Service"],
  ["container registry", "Container Registry"],
  ["azure container registry", "Container Registry"],
  ["application gateway", "Application Gateway"],
  ["azure application gateway", "Application Gateway"],
  ["virtual machines", "Virtual Machines"],
  ["azure virtual machines", "Virtual Machines"],
  ["nat gateway", "NAT Gateway"],
  ["azure nat gateway", "NAT Gateway"],
  ["virtual network nat", "NAT Gateway"],
  ["site recovery", "Azure Site Recovery"],
  ["azure site recovery", "Azure Site Recovery"],
  ["cloud hsm", "Azure Cloud HSM"],
  ["azure cloud hsm", "Azure Cloud HSM"],
  ["payment hsm", "Microsoft Azure Payment HSM"],
  ["azure payment hsm", "Microsoft Azure Payment HSM"],
  ["communication services email", "Email"],
  ["azure key vault", "Key Vault"],
  ["key vault", "Key Vault"],
  ["azure log analytics", "Log Analytics"],
  ["log analytics", "Log Analytics"],
  ["log analytics workspace", "Log Analytics"],
  ["azure log analytics workspace", "Log Analytics"],
  ["dns", "Azure DNS"],
  ["azure dns", "Azure DNS"],
  ["dns zone", "Azure DNS"],
  ["dns zones", "Azure DNS"],
  ["private dns", "Azure DNS"],
  ["azure private dns", "Azure DNS"],
  ["private dns zone", "Azure DNS"],
  ["private dns zones", "Azure DNS"],
  ["azure private dns zone", "Azure DNS"],
  ["azure private dns zones", "Azure DNS"],
  ["cosmos db", "Azure Cosmos DB"],
  ["azure cosmos db", "Azure Cosmos DB"],
  ["private link", "Virtual Network"],
  ["azure private link", "Virtual Network"],
  ["private endpoint", "Virtual Network"],
  ["private endpoints", "Virtual Network"],
  ["azure private endpoint", "Virtual Network"],
  ["azure private endpoints", "Virtual Network"],
  ["virtual network private link", "Virtual Network"],
  ["virtual network", "Virtual Network"],
  ["public ip", "Virtual Network"],
  ["public ip address", "Virtual Network"],
  ["public ip addresses", "Virtual Network"],
  ["publicipaddresses", "Virtual Network"],
  ["azure public ip", "Virtual Network"],
  ["azure public ip addresses", "Virtual Network"],
  ["virtual machine", "Virtual Machines"],
  ["virtual machines", "Virtual Machines"],
  ["azure front door", "Azure Front Door Service"],
  ["azure front door service", "Azure Front Door Service"],
  ["azure openai", "Foundry Models"],
  ["microsoft foundry models", "Foundry Models"],
  ["foundry models", "Foundry Models"]
]);
function normalizeQueryGroupService(serviceName) {
  const key = String(serviceName ?? "").trim().toLowerCase();
  return SERVICE_QUERY_GROUP_ALIASES.get(key) ?? String(serviceName ?? "").trim();
}
function normalizeStorageProductName(productName, serviceName) {
  if (!productName) return productName;
  if (normalizeQueryGroupService(serviceName) === "Storage" && /^storage\s*v2$/i.test(String(productName).trim())) {
    return "Blob Storage";
  }
  return productName;
}
function serviceMatchesLine(row, lineServiceName) {
  const lineGroup = normalizeQueryGroupService(lineServiceName);
  const rowGroup = normalizeQueryGroupService(row?.serviceName);
  if (rowGroup === lineGroup) return true;
  if (lineGroup === "NAT Gateway" && rowGroup === "Virtual Network") {
    return /\bnat\b/i.test(`${row?.productName ?? ""} ${row?.meterName ?? ""}`);
  }
  return false;
}
function hasEgressUsage(line) {
  const entries = Array.isArray(line?.usage) ? line.usage : line?.usage ? [line.usage] : [];
  return entries.some((entry) => entry?.dimension === "egress_gb" || Object.hasOwn(entry ?? {}, "egress_gb"));
}
function meterMatchesRequest(requestedMeter, nativeMeter) {
  if (!requestedMeter) return true;
  if (nativeMeter === requestedMeter) return true;
  if (String(requestedMeter).includes(";")) {
    return String(requestedMeter).split(";").map((part) => part.trim()).filter(Boolean).includes(nativeMeter);
  }
  return false;
}
function skuMatchesNative(requestedSku, row, serviceName) {
  if ([row?.skuName, row?.armSkuName].includes(requestedSku)) return true;
  const req = String(requestedSku ?? "").trim();
  const nativeSku = String(row?.skuName ?? "").trim();
  const nativeArm = String(row?.armSkuName ?? "").trim();
  const svc = normalizeQueryGroupService(serviceName || row?.serviceName || "");
  if (!req || !nativeSku && !nativeArm) return false;
  if (svc === "Storage") {
    const m = /^(Standard|Premium)_(LRS|GRS|ZRS|GZRS|RAGRS|RAGZRS)$/i.exec(req);
    if (m) {
      const tier = m[1].toLowerCase();
      const red = m[2].toUpperCase().replace(/^RA/, "RA-");
      const nativeLower = nativeSku.toLowerCase();
      const tierOk = tier === "premium" ? nativeLower.includes("premium") : !nativeLower.includes("premium");
      const redTokens = nativeSku.toUpperCase().split(/[^A-Z0-9-]+/).filter(Boolean);
      const redOk = redTokens.includes(m[2].toUpperCase()) || redTokens.includes(red);
      return tierOk && redOk;
    }
  }
  if (svc === "Key Vault") {
    if (/^standard\b/i.test(req) && nativeSku === "Standard") return true;
    if (/^premium\b/i.test(req) && nativeSku === "Premium") return true;
  }
  if (svc === "Log Analytics") {
    if (/^(?:pergb2018|pay-as-you-go|analytics logs)/i.test(req) && /^(?:per gb|pay-as-you-go|analytics logs|pergb2018)$/i.test(nativeSku))
      return true;
  }
  if (svc === "Virtual Network") {
    if (/^(?:standard\s+)?private\s+(?:endpoint|link)$/i.test(req) && nativeSku === "Standard") return true;
  }
  if (svc === "Azure DNS") {
    if (/^private(?:\s+dns)?(?:\s+zones?)?$/i.test(req) && nativeSku === "Private") return true;
    if (/^public(?:\s+dns)?(?:\s+zones?)?$/i.test(req) && nativeSku === "Public") return true;
  }
  if (svc === "Azure Monitor") {
    if (/metric\s+alerts?/i.test(req) && /^(?:metric alerts|standard|alerts)$/i.test(nativeSku)) return true;
    if (/log\s+alerts?/i.test(req) && /^(?:log alerts|standard|alerts)$/i.test(nativeSku)) return true;
  }
  if (svc === "Azure Container Apps") {
    if (/^consumption$/i.test(req) && nativeSku === "Standard") return true;
  }
  if (svc === "Application Gateway") {
    const prod = String(row?.productName ?? "").trim();
    if (/^waf_?v2$/i.test(req) && prod === "Application Gateway WAF v2" && nativeSku === "Standard") return true;
    if (/^standard_?v2$/i.test(req) && prod === "Application Gateway Standard v2" && nativeSku === "Standard") return true;
    if (/^basic_?v2$/i.test(req) && prod === "Application Gateway Basic v2" && nativeSku === "Basic") return true;
  }
  if (svc === "Azure Cosmos DB") {
    const prod = String(row?.productName ?? "").trim();
    const meter = String(row?.meterName ?? "").trim();
    if (/^serverless$/i.test(req) && nativeSku === "RUs" && (prod === "Azure Cosmos DB serverless" || prod === "Azure Cosmos DB" && meter === "Data Stored")) {
      return true;
    }
  }
  return false;
}
function isCompanionBandwidthEgress(input, component, applicableUsage, row) {
  const dim = component?.usage_dimension ?? applicableUsage?.dimension;
  return dim === "egress_gb" && normalizeQueryGroupService(row?.serviceName) === "Bandwidth";
}
function round6(value) {
  return Math.round((Number(value) + Number.EPSILON) * 1e6) / 1e6;
}
function resolveWorkspacePath(targetPath, cwd = process.cwd()) {
  if (typeof targetPath !== "string" || !targetPath.trim()) {
    throw new Error("Path must be a non-empty string");
  }
  return resolvePricingWorkspacePath(targetPath, cwd);
}
function assertNotSymlink(filePath, label) {
  try {
    const stat = fs6.lstatSync(filePath);
    if (stat.isSymbolicLink()) {
      throw new Error(`${label} must not be a symbolic link: ${filePath}`);
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
function mergeSparseService(baseService, envOverride = {}, stampOverride = {}) {
  const mergedCapacity = {
    ...baseService.capacity ?? {},
    ...envOverride.capacity ?? {},
    ...stampOverride.capacity ?? {}
  };
  const mergedCommitment = {
    ...baseService.commitment ?? {},
    ...envOverride.commitment ?? {},
    ...stampOverride.commitment ?? {}
  };
  return {
    ...baseService,
    ...envOverride,
    ...stampOverride,
    capacity: mergedCapacity,
    commitment: mergedCommitment
  };
}
function expandManifestServices(manifest, manifestUsage = {}) {
  if (!manifest || typeof manifest !== "object" || !Array.isArray(manifest.services)) {
    throw new Error("Manifest must contain a services[] array");
  }
  const topEnvs = Array.isArray(manifest.environments) && manifest.environments.length > 0 ? manifest.environments : ["dev"];
  const stamps = Array.isArray(manifest.stamps) && manifest.stamps.length > 0 ? manifest.stamps : [null];
  const expanded = [];
  for (const service of manifest.services) {
    if (!service.id || !service.service || !service.size) {
      throw new Error(`Manifest service entry is missing id, service, or size: ${JSON.stringify(service)}`);
    }
    const usageSpec = manifestUsage[service.id] ?? null;
    for (const stamp of stamps) {
      const stampEnvs = stamp && Array.isArray(stamp.environments) && stamp.environments.length > 0 ? stamp.environments : topEnvs;
      const stampSvcOverride = stamp?.service_overrides?.[service.id] ?? {};
      for (const env of stampEnvs) {
        const envOverride = service.environment_overrides?.[env] ?? {};
        const effective = mergeSparseService(service, envOverride, stampSvcOverride);
        const effectiveUsage = usageSpec ?? effective.usage ?? null;
        if (["observed-current", "user-pin"].includes(effective.source) && (effective.capacity?.default === void 0 || !effective.commitment?.type)) {
          throw new Error(
            `${effective.source === "user-pin" ? "User-pinned" : "Observed"} service '${service.id}' requires explicit capacity.default and commitment.type before pricing; unknown values cannot default to one instance or on-demand`
          );
        }
        const regions = stamp && Array.isArray(stamp.regions) && stamp.regions.length > 0 ? stamp.regions : Array.isArray(effective.regions) && effective.regions.length > 0 ? effective.regions : manifest.default_region ? [manifest.default_region] : [];
        if (regions.length === 0) {
          throw new Error(`Manifest service '${service.id}' has no effective deployment region`);
        }
        const quantity = Number(effective.capacity?.default ?? 1);
        if (!Number.isFinite(quantity) || quantity <= 0) {
          throw new Error(`Manifest service '${service.id}' in '${env}' has invalid capacity.default`);
        }
        for (const region of regions) {
          const stampLabel = stamp?.id ? `, ${stamp.id}` : "";
          expanded.push({
            ...retainPricingSemantics(effective),
            name: `${service.id} (${env}${stampLabel}, ${region})`,
            manifest_service_id: service.id,
            source_kind: "manifest",
            environment: env,
            stamp: stamp?.id ?? null,
            subscription: stamp?.subscription ?? effective.subscription ?? null,
            service_name: effective.service,
            sku: effective.size,
            region,
            quantity,
            commitment: effective.commitment ?? { type: "on-demand" },
            usage: effectiveUsage,
            meter_name: effective.meter_name ?? effectiveUsage?.meter_name ?? null,
            upper_bound_ok: Boolean(effectiveUsage?.upper_bound_ok)
          });
        }
      }
    }
  }
  return expanded;
}
function validateUsageEntry(lineName, serviceName, sku, usage) {
  const problems = [];
  const items = Array.isArray(usage) ? usage : usage && typeof usage === "object" ? [usage] : [];
  if (items.length === 0) {
    if (VARIABLE_SERVICE_NAMES.has(serviceName) || /^(azure )?(key vault|log analytics(?: workspace)?|(?:private )?dns(?: zones?)?)$/i.test(serviceName)) {
      problems.push(`${lineName}: variable-usage service '${serviceName}' requires explicit usage`);
    }
    if (serviceName === "Azure Monitor" && /alert/i.test(`${sku} ${lineName}`)) {
      problems.push(`${lineName}: Azure Monitor alert line requires explicit usage and evaluation_frequency`);
    }
    return problems;
  }
  for (const [idx, item] of items.entries()) {
    const label = items.length > 1 ? `${lineName}.usage[${idx}]` : `${lineName}.usage`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      problems.push(`${label}: usage entry must be an object`);
      continue;
    }
    for (const [key, value] of Object.entries(item)) {
      if ([
        "scope",
        "unit",
        "dimension",
        "evaluation_frequency",
        "zero_usage_confirmed",
        "meter_name",
        "upper_bound_ok"
      ].includes(key))
        continue;
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
        problems.push(`${label}: '${key}' must be an explicit finite nonnegative number, not unknown/null`);
    }
    if (Object.hasOwn(item, "amount")) {
      const amount = item.amount;
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0 || amount === 0 && !item.zero_usage_confirmed) {
        problems.push(`${label}: usage amount must be a positive number (or 0 with zero_usage_confirmed: true)`);
      }
      if (typeof item.unit !== "string" || !item.unit.trim()) {
        problems.push(`${label}: usage unit is required (e.g. 'GB', '10K', '1M', 'monitored-resources')`);
      }
    } else {
      const numericMetrics = Object.entries(item).filter(
        ([k, v]) => ![
          "scope",
          "unit",
          "dimension",
          "evaluation_frequency",
          "billable_days_per_month",
          "zero_usage_confirmed",
          "meter_name",
          "upper_bound_ok"
        ].includes(k) && typeof v === "number" && Number.isFinite(v) && v >= 0
      );
      const hasPositive = numericMetrics.some(([, v]) => v > 0) || Boolean(item.zero_usage_confirmed);
      if (numericMetrics.length === 0 || !hasPositive) {
        problems.push(`${label}: usage object must specify amount+unit or positive numeric usage metrics`);
      }
    }
    if (item.scope !== "per-instance" && item.scope !== "aggregate") {
      problems.push(`${label}: usage scope must be 'per-instance' or 'aggregate'`);
    }
    if (serviceName === "Azure Monitor" && /alert/i.test(`${sku} ${lineName}`)) {
      if (typeof item.evaluation_frequency !== "string" || !item.evaluation_frequency.trim()) {
        problems.push(`${label}: alert usage must specify evaluation_frequency (e.g. '1m', '5m', '10m', '15m')`);
      }
    }
  }
  return problems;
}
function assessmentPricingContext(input, mode, lines) {
  if (input.assessment_basis === void 0) return {};
  const basis = input.assessment_basis;
  if (mode !== "resource_list" || !basis || basis.cost_view !== "Retail" || !["period", "normalization", "tax", "licensing"].every(
    (key) => typeof basis[key] === "string" && basis[key].trim()
  ) || !Array.isArray(input.assumptions) || input.assumptions.length === 0 || !input.assumptions.every((item) => typeof item === "string" && item.trim()) || !lines.every(
    (line) => ["resource_id", "charge_id"].every((key) => typeof line[key] === "string" && line[key].trim())
  )) {
    throw new Error("Assessment pricing requires resource_list identities, explicit retail basis and assumptions");
  }
  return { assessment_basis: structuredClone(basis), assumptions: [...input.assumptions] };
}
function normalizeCostRequest(rawRequest, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  if (!rawRequest || typeof rawRequest !== "object" || Array.isArray(rawRequest)) {
    throw new Error("Cost request must be a JSON object");
  }
  const primaryModes = ["resource_list", "manifest_path", "candidate_sets"].filter(
    (key) => Object.hasOwn(rawRequest, key)
  );
  if (primaryModes.length !== 1) {
    throw new Error(
      `Exactly one primary input mode (resource_list, manifest_path, or candidate_sets) is required; got ${primaryModes.length}`
    );
  }
  const mode = primaryModes[0];
  const purpose = rawRequest.purpose ?? "monthly-estimate";
  if (!["monthly-estimate", "rate-quote"].includes(purpose))
    throw new Error("purpose must be monthly-estimate or rate-quote");
  if (typeof rawRequest.project_name !== "string" || !rawRequest.project_name.trim()) {
    throw new Error("project_name is required");
  }
  if (typeof rawRequest.region !== "string" || !rawRequest.region.trim()) {
    throw new Error("region is required");
  }
  if (typeof rawRequest.output_path !== "string" || !rawRequest.output_path.trim()) {
    throw new Error("output_path is required");
  }
  const currency = rawRequest.currency ?? "USD";
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error(`Invalid currency code: ${currency}`);
  }
  const overwrite = Boolean(rawRequest.overwrite);
  const outputPath = resolveWorkspacePath(rawRequest.output_path, cwd);
  const draftPath = `${outputPath}.tmp`;
  const budgetTier = rawRequest.budget_tier === "portfolio" ? "portfolio" : "standard";
  const maxRequests = budgetTier === "portfolio" ? PORTFOLIO_SHARED_REQUESTS : MAX_SHARED_REQUESTS;
  const remainingRequests = Number(rawRequest.recovery?.remaining_requests ?? maxRequests);
  let manifestPath = null;
  let manifestServiceIds = [];
  let lines = [];
  if (mode === "manifest_path") {
    manifestPath = resolveWorkspacePath(rawRequest.manifest_path, cwd);
    if (!options.readManifestFile && !fs6.existsSync(manifestPath)) {
      const pdir = projectDirFromPath(manifestPath);
      if (isLayoutV2(pdir)) manifestPath = resolveContractPath(pdir, path6.basename(manifestPath));
    }
    const manifest = JSON.parse(
      options.readManifestFile ? Buffer.from(options.readManifestFile(manifestPath)).toString("utf8") : fs6.readFileSync(manifestPath, "utf8")
    );
    manifestServiceIds = manifest.services.map((s) => s.id);
    const manifestIdSet = new Set(manifestServiceIds);
    const expanded = expandManifestServices(manifest, rawRequest.manifest_usage ?? {});
    const supplemental = Array.isArray(rawRequest.supplemental_resources) ? rawRequest.supplemental_resources : [];
    const seenSupplemental = /* @__PURE__ */ new Set();
    for (const sup of supplemental) {
      if (!sup || typeof sup !== "object" || !sup.name || !sup.service_name || !sup.sku) {
        throw new Error(`Each supplemental_resources entry requires name, service_name, and sku`);
      }
      if (manifestIdSet.has(sup.name)) {
        throw new Error(`Supplemental resource '${sup.name}' collides with manifest service id '${sup.name}'`);
      }
      if (seenSupplemental.has(sup.name)) {
        throw new Error(`Duplicate supplemental resource name: '${sup.name}'`);
      }
      seenSupplemental.add(sup.name);
      lines.push({
        ...retainPricingSemantics(sup),
        name: sup.name,
        source_kind: "supplemental",
        service_name: sup.service_name,
        sku: sup.sku,
        region: sup.region ?? rawRequest.region,
        quantity: Number(sup.quantity ?? 1),
        usage: sup.usage ?? null,
        meter_name: sup.meter_name ?? null,
        upper_bound_ok: Boolean(sup.upper_bound_ok)
      });
    }
    lines = [...expanded, ...lines];
  } else if (mode === "resource_list") {
    if (!Array.isArray(rawRequest.resource_list) || rawRequest.resource_list.length === 0) {
      throw new Error("resource_list must be a non-empty array");
    }
    lines = rawRequest.resource_list.map((item, idx) => ({
      ...retainPricingSemantics(item),
      name: item.name ?? `${item.service_name}-${idx + 1}`,
      source_kind: "resource_list",
      service_name: item.service_name,
      sku: item.sku,
      region: item.region ?? rawRequest.region,
      quantity: Number(item.quantity ?? 1),
      usage: item.usage ?? null,
      meter_name: item.meter_name ?? null,
      upper_bound_ok: Boolean(item.upper_bound_ok),
      ...Object.fromEntries(
        ["resource_id", "charge_id"].filter((key) => item[key] !== void 0).map((key) => [key, item[key]])
      )
    }));
  } else {
    if (!Array.isArray(rawRequest.candidate_sets) || rawRequest.candidate_sets.length === 0) {
      throw new Error("candidate_sets must be a non-empty array");
    }
    const seenDecisions = /* @__PURE__ */ new Set();
    for (const set of rawRequest.candidate_sets) {
      if (typeof set.decision_id !== "string" || !set.decision_id.trim() || !Array.isArray(set.candidates) || set.candidates.length === 0 || seenDecisions.has(set.decision_id)) {
        throw new Error("Each candidate_sets entry requires decision_id and a non-empty candidates[] array");
      }
      seenDecisions.add(set.decision_id);
      const seenLabels = /* @__PURE__ */ new Set();
      for (const candidate of set.candidates) {
        if (typeof candidate.label !== "string" || !candidate.label.trim() || seenLabels.has(candidate.label))
          throw new Error("Each decision requires unique non-empty candidate labels");
        seenLabels.add(candidate.label);
        lines.push({
          ...retainPricingSemantics(candidate),
          name: candidate.label,
          decision_id: set.decision_id,
          source_kind: "candidate",
          service_name: candidate.service_name,
          sku: candidate.sku,
          region: candidate.region ?? rawRequest.region,
          quantity: Number(candidate.quantity ?? 1),
          usage: candidate.usage ?? null,
          meter_name: candidate.meter_name ?? null,
          upper_bound_ok: Boolean(candidate.upper_bound_ok)
        });
      }
    }
  }
  let estimatedQueryGroupCount;
  if (rawRequest.query_coalescing === "service-region") {
    const coalesced = /* @__PURE__ */ new Map();
    for (const line of lines) {
      const k = digestObject({
        service: normalizeQueryGroupService(line.service_name),
        region: line.billing_region ?? line.region,
        currency,
        commitment: line.commitment?.type ?? "on-demand"
      });
      if (!coalesced.has(k)) coalesced.set(k, /* @__PURE__ */ new Set());
      coalesced.get(k).add(line.sku);
    }
    estimatedQueryGroupCount = [...coalesced.values()].reduce((acc, skus) => acc + Math.ceil(skus.size / 10), 0);
  } else {
    const queryGroups = new Set(
      lines.map(
        (line) => digestObject({
          service: normalizeQueryGroupService(line.service_name),
          sku: line.sku,
          region: line.region,
          meter: line.meter_name,
          currency,
          product: line.product_name,
          native_unit: line.native_unit,
          commitment: line.commitment,
          pricing_context: line.pricing_context,
          operating_system: line.operating_system,
          license: line.license,
          redundancy: line.redundancy,
          sku_name: line.sku_name,
          billing_region: line.billing_region
        })
      )
    );
    estimatedQueryGroupCount = queryGroups.size;
  }
  return {
    mode,
    purpose,
    project_name: rawRequest.project_name.trim(),
    region: rawRequest.region.trim(),
    currency,
    output_path: outputPath,
    draft_path: draftPath,
    manifest_path: manifestPath,
    manifest_writeback: purpose === "monthly-estimate" && mode === "manifest_path" ? rawRequest.manifest_writeback !== false : false,
    manifest_service_ids: manifestServiceIds,
    overwrite,
    budget_tier: budgetTier,
    remaining_requests: remainingRequests,
    estimated_query_groups: estimatedQueryGroupCount,
    lines,
    recovery: rawRequest.recovery ?? null,
    ...assessmentPricingContext(rawRequest, mode, lines)
  };
}
function validateCostRequest(rawRequest, options = {}) {
  const unresolved = [];
  let normalized;
  try {
    normalized = normalizeCostRequest(rawRequest, options);
  } catch (error) {
    return { ok: false, normalized: null, unresolved_items: [error.message] };
  }
  safePath(normalized.output_path);
  safePath(normalized.draft_path);
  if (normalized.manifest_path) safePath(normalized.manifest_path);
  if (fs6.existsSync(normalized.output_path) && !normalized.overwrite && !normalized.recovery) {
    unresolved.push(`output_path already exists and overwrite is false: ${normalized.output_path}`);
  }
  if (fs6.existsSync(normalized.draft_path) && !normalized.recovery?.draft_path) {
    unresolved.push(
      `Stale temporary draft already exists (preserve or clear before running): ${normalized.draft_path}`
    );
  }
  const maxReqs = maxRequestsFor(normalized);
  if (!Number.isInteger(normalized.remaining_requests) || normalized.remaining_requests < 1 || normalized.remaining_requests > maxReqs) {
    unresolved.push(`remaining_requests must be an integer between 1 and ${maxReqs}`);
  } else if (normalized.estimated_query_groups > normalized.remaining_requests) {
    unresolved.push(
      `Estimated distinct query groups (${normalized.estimated_query_groups}) exceed remaining request budget (${normalized.remaining_requests})`
    );
  }
  for (const line of normalized.lines) {
    if (!line.service_name || !line.sku || !line.region) {
      unresolved.push(`${line.name}: service_name, sku, and region are required`);
    }
    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      unresolved.push(`${line.name}: quantity must be a positive number`);
    }
    if (line.subscription !== null && line.subscription !== void 0 && (typeof line.subscription !== "string" || !line.subscription.trim()))
      unresolved.push(`${line.name}: subscription must be a non-empty logical name or null`);
    unresolved.push(...validateBillableDimensions(line, normalized.purpose));
  }
  return {
    ok: unresolved.length === 0,
    normalized,
    unresolved_items: unresolved
  };
}
function computeTieredCharge(totalUnits, tierBands, { excludeFreeGrant = false } = {}) {
  if (!Array.isArray(tierBands) || tierBands.length === 0) {
    throw new Error("tier_bands must be a non-empty array");
  }
  const sorted = [...tierBands].sort((a, b) => Number(a.tierMinimumUnits) - Number(b.tierMinimumUnits));
  if (Number(sorted[0].tierMinimumUnits) !== 0) {
    throw new Error("tier_bands must start at tierMinimumUnits = 0");
  }
  for (let i = 1; i < sorted.length; i++) {
    if (Number(sorted[i].tierMinimumUnits) <= Number(sorted[i - 1].tierMinimumUnits)) {
      throw new Error("tier_bands must have strictly increasing tierMinimumUnits");
    }
  }
  const firstPaidBand = excludeFreeGrant ? sorted.find((band) => Number(band.retailPrice) > 0) : null;
  const origin = firstPaidBand ? Number(firstPaidBand.tierMinimumUnits) : 0;
  const effectiveEnd = origin + totalUnits;
  let cost = 0;
  for (let i = 0; i < sorted.length; i++) {
    const start = Math.max(Number(sorted[i].tierMinimumUnits), origin);
    const end = i + 1 < sorted.length ? Number(sorted[i + 1].tierMinimumUnits) : Infinity;
    const rate = Number(sorted[i].retailPrice);
    if (!Number.isFinite(rate) || rate < 0) {
      throw new Error("tier_bands retailPrice must be a nonnegative number");
    }
    if (effectiveEnd > start && end > start) {
      const unitsInBand = Math.min(effectiveEnd, end) - start;
      cost += unitsInBand * rate;
    }
  }
  return cost;
}
function computeComponentCost(component, defaultQuantity = 1, options = {}) {
  const quantity = Number(component.quantity ?? defaultQuantity);
  if (options.allowZeroQuantity && quantity === 0 && !component.reservation_term) return 0;
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error(
      component.reservation_term ? "Prepaid Reservation commitment remains payable; cannot zero out reserved quantity" : "Component quantity must be a positive number"
    );
  }
  const unit = (component.unit_of_measure ?? component.unitOfMeasure ?? "1 Hour").trim();
  const usageAmount = component.usage_amount ?? component.usage?.amount;
  const scope = component.usage_scope ?? component.usage?.scope ?? "per-instance";
  const multiplier = scope === "aggregate" ? 1 : quantity;
  const freeGrant = Number(component.free_grant_units ?? 0);
  for (const key of ["usage_amount", "hours_per_month", "billable_days", "free_grant_units"]) {
    if (Object.hasOwn(component, key) && (typeof component[key] !== "number" || !Number.isFinite(component[key]) || component[key] < 0))
      throw new Error(`${key} must be an explicit finite nonnegative number`);
  }
  if (component.confirmed_zero === true) {
    if (component.reservation_term) {
      throw new Error("confirmed_zero component is not allowed for reservation commitments");
    }
    if (usageAmount !== 0 || component.retail_price !== void 0 && component.retail_price !== 0) {
      throw new Error("confirmed_zero component must have usage_amount === 0 and retail_price === 0");
    }
    return 0;
  }
  if (component.reservation_term) {
    const months = component.reservation_term === "3 Years" ? 36 : component.reservation_term === "1 Year" ? 12 : null;
    if (!months) throw new Error(`Unsupported reservation_term '${component.reservation_term}'`);
    const rate2 = Number(component.retail_price ?? component.retailPrice);
    if (!Number.isFinite(rate2) || rate2 < 0) throw new Error("Invalid native reservation rate");
    return rate2 / months * quantity;
  }
  if (component.unit_conversion) {
    const conversion = component.unit_conversion;
    if (typeof usageAmount !== "number" || !Number.isFinite(usageAmount) || usageAmount < 0 || typeof conversion.units_per_native_unit !== "number" || !Number.isFinite(conversion.units_per_native_unit) || conversion.units_per_native_unit <= 0 || !["aggregate", "per-instance"].includes(scope))
      throw new Error("Explicit usage and native unit conversion required");
    const units = usageAmount * multiplier / conversion.units_per_native_unit;
    if (component.tier_bands)
      return computeTieredCharge(units, component.tier_bands, {
        excludeFreeGrant: component.exclude_free_tier_grant === true
      });
    const rate2 = component.retail_price;
    if (typeof rate2 !== "number" || !Number.isFinite(rate2) || rate2 < 0) throw new Error("Invalid native rate");
    return units * rate2;
  }
  const isMillionUnit = /^(?:1m\b|1,000,000(?!,\d))/i;
  const isTenThousandUnit = /^(?:10k\b|10,000(?!,\d))/i;
  const isThousandUnit = /^(?:1k\b|1,000(?!,\d))/i;
  if (Array.isArray(component.tier_bands) && component.tier_bands.length > 0) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Tiered component requires finite usage_amount`);
    }
    const rawUnits = Math.max(0, Number(usageAmount) * multiplier - freeGrant);
    const unitScale = isTenThousandUnit.test(unit) ? 1e4 : isThousandUnit.test(unit) ? 1e3 : isMillionUnit.test(unit) ? 1e6 : 1;
    return computeTieredCharge(rawUnits / unitScale, component.tier_bands, {
      excludeFreeGrant: component.exclude_free_tier_grant === true
    });
  }
  const rate = Number(component.retail_price ?? component.retailPrice ?? component.hourly_rate);
  if (!Number.isFinite(rate) || rate < 0) {
    throw new Error(`Component rate must be a nonnegative number`);
  }
  if (component.reservation_term) {
    const months = component.reservation_term === "3 Years" ? 36 : component.reservation_term === "1 Year" ? 12 : null;
    if (!months) throw new Error(`Unsupported reservation_term '${component.reservation_term}'`);
    return rate / months * quantity;
  }
  if (/^(1\s*\/?\s*)?hours?$/i.test(unit)) {
    const hours = Number(component.hours_per_month ?? HOURS_PER_MONTH);
    return rate * hours * quantity;
  }
  if (/^1\s*(gi?b\s*)?seconds?$/i.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    return rate * Math.max(0, Number(usageAmount) * multiplier - freeGrant);
  }
  if (/^(1\s*\/\s*)?days?$/i.test(unit)) {
    const days = Number(component.billable_days ?? DAYS_PER_MONTH);
    return rate * days * quantity;
  }
  if (/^(1\s*\/\s*)?months?$/i.test(unit)) {
    const units = usageAmount !== void 0 && usageAmount !== null ? Number(usageAmount) * multiplier : quantity;
    return rate * Math.max(0, units - freeGrant);
  }
  if (/^(1\s*)?gb(\s*\/\s*month)?$/i.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    return rate * Math.max(0, Number(usageAmount) * multiplier - freeGrant);
  }
  if (isThousandUnit.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    const billableOps = Math.max(0, Number(usageAmount) * multiplier - freeGrant);
    return rate * (billableOps / 1e3);
  }
  if (isTenThousandUnit.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    const billableOps = Math.max(0, Number(usageAmount) * multiplier - freeGrant);
    return rate * (billableOps / 1e4);
  }
  if (isMillionUnit.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    const billableOps = Math.max(0, Number(usageAmount) * multiplier - freeGrant);
    return rate * (billableOps / 1e6);
  }
  if (unit === "1" && component.unit_interpretation === "per-unit-month") {
    const units = usageAmount !== void 0 && usageAmount !== null ? Number(usageAmount) * multiplier : quantity;
    return rate * Math.max(0, units - freeGrant);
  }
  throw new Error(`Unsupported or ambiguous unitOfMeasure '${unit}'`);
}
function calculateLineCost(line, options = {}) {
  if (!line || typeof line !== "object") throw new Error("Resource line must be an object");
  const hasReservationComponent = Boolean(line.reservation_term) || Array.isArray(line.components) && line.components.some((comp) => Boolean(comp?.reservation_term));
  if (options.allowZeroQuantity && line.quantity === 0 && !hasReservationComponent) return 0;
  if (Array.isArray(line.components) && line.components.length > 0) {
    const total = line.components.reduce(
      (sum, comp) => sum + computeComponentCost(comp, line.quantity ?? 1, options),
      0
    );
    return round6(total);
  }
  if (line.unit_of_measure || line.unitOfMeasure || line.retail_price !== void 0 || line.tier_bands) {
    return round6(computeComponentCost(line, line.quantity ?? 1, options));
  }
  if (line.monthly_cost !== void 0 && line.monthly_cost !== null) {
    const val = Number(line.monthly_cost);
    if (!Number.isFinite(val) || val < 0) throw new Error(`Invalid monthly_cost on '${line.name}'`);
    return round6(val);
  }
  return null;
}
function comparableLineUsage(line) {
  const numeric = (value) => {
    if (value === void 0 || value === null) return null;
    const text = String(value);
    if (!/^\d+(?:\.\d+)?$/.test(text)) throw new Error("Invalid comparable consumption input");
    const [whole, fraction = ""] = text.split(".");
    const decimal2 = fraction.replace(/0+$/, "");
    return `${BigInt(whole)}${decimal2 ? `.${decimal2}` : ""}`;
  };
  const stable = (value) => {
    if (Array.isArray(value))
      return value.map(stable).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    if (value && typeof value === "object")
      return Object.fromEntries(
        Object.keys(value).sort().map((key) => [key, stable(value[key])])
      );
    return typeof value === "number" || typeof value === "string" && /^\d+(?:\.\d+)?$/.test(value) ? numeric(value) : value;
  };
  const project = (component, quantity, region) => ({
    region: (component.region ?? region).toLowerCase(),
    billing_region: component.billing_region?.toLowerCase() ?? null,
    quantity: numeric(component.quantity ?? quantity),
    unit: (component.unit_of_measure ?? component.unitOfMeasure ?? component.usage?.unit ?? "1 Hour").trim().toLowerCase().replace(/^1\s+/, "").replace(/\s+/g, " ").replace(/^(hours?|days?|months?)$/, (unit) => unit.replace(/s$/, "")),
    usage_amount: numeric(component.usage_amount ?? component.usage?.amount),
    usage_scope: component.usage_scope ?? component.usage?.scope ?? "per-instance",
    usage_dimension: component.usage_dimension ?? null,
    unit_conversion: component.unit_conversion ? {
      usage_unit: component.unit_conversion.usage_unit,
      native_unit: component.unit_conversion.native_unit,
      units_per_native_unit: numeric(component.unit_conversion.units_per_native_unit)
    } : null,
    usage: component.usage === void 0 ? null : stable(component.usage),
    hours_per_month: numeric(component.hours_per_month ?? HOURS_PER_MONTH),
    billable_days: numeric(component.billable_days ?? DAYS_PER_MONTH),
    unit_interpretation: component.unit_interpretation ?? null,
    components: (component.components ?? []).map((item) => project(item, component.quantity ?? quantity, component.region ?? region)).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  });
  return {
    ...project(line, 1, line.region),
    calculation_basis: line.calculation_basis ? project(line.calculation_basis, line.quantity, line.region) : null
  };
}
function pricingRequestSnapshot(normalized) {
  return Object.fromEntries(
    [
      "purpose",
      "mode",
      "project_name",
      "region",
      "currency",
      ...normalized.budget_tier === "portfolio" ? ["budget_tier"] : [],
      "lines",
      "assessment_basis",
      "assumptions"
    ].filter((key) => normalized[key] !== void 0).map((key) => [key, structuredClone(normalized[key])])
  );
}
function bindCostRequest(rawRequest, { requestPath, cwd = process.cwd() } = {}) {
  if (!requestPath) throw new Error("Original requestPath is required for immutable preflight binding");
  const source = readSnapshot(resolveWorkspacePath(requestPath, cwd));
  if (stableJson(JSON.parse(source.bytes)) !== stableJson(rawRequest))
    throw new Error("Preflight input differs from the original request file");
  const normalized = normalizeCostRequest(rawRequest, { cwd });
  const request_snapshot = pricingRequestSnapshot(normalized);
  const sourceFiles = normalized.manifest_path ? [readSnapshot(normalized.manifest_path)] : [];
  if (digestObject(pricingRequestSnapshot(normalizeCostRequest(rawRequest, { cwd }))) !== digestObject(request_snapshot))
    throw new Error("Manifest changed during request binding");
  assertSnapshots([source, ...sourceFiles]);
  const portable = (filename2) => path6.relative(cwd, filename2).replaceAll(path6.sep, "/");
  const binding = {
    schema_version: "pricing-request-binding-v1",
    request_path: portable(source.path),
    request_source_sha256: source.sha256,
    request_source_base64: source.bytes.toString("base64"),
    request_sha256: digestObject(request_snapshot),
    request_snapshot,
    source_files: sourceFiles.map((snapshot) => ({
      path: portable(snapshot.path),
      sha256: snapshot.sha256,
      original_base64: snapshot.bytes.toString("base64")
    }))
  };
  const filename = path6.join(
    evidenceDirectory(normalized.output_path),
    `request-${source.sha256.slice(0, 16)}-${binding.request_sha256.slice(0, 16)}.json`
  );
  const bytes = `${JSON.stringify(binding, null, 2)}
`;
  let bindingDigest = sha256(bytes);
  if (fs6.existsSync(filename)) {
    const existing = readSnapshot(filename);
    if (existing.sha256 !== bindingDigest) {
      const saved = JSON.parse(existing.bytes);
      const { request_source_base64: _savedBytes, ...savedCore } = saved;
      const { request_source_base64: _newBytes, ...newCore } = binding;
      if (stableJson(savedCore) !== stableJson(newCore) || saved.request_source_base64 !== void 0 && sha256(Buffer.from(saved.request_source_base64, "base64")) !== source.sha256)
        throw new Error("Existing request binding must be preserved");
      bindingDigest = existing.sha256;
    }
  } else writeExclusive(filename, bytes);
  withLedger(normalized.output_path, () => void 0);
  return {
    request_binding_path: portable(filename),
    request_binding_sha256: bindingDigest,
    request_snapshot,
    request_sha256: binding.request_sha256
  };
}
function validateOriginalRequest(estimate, catalogs, options, errors) {
  if (!options.requestPath) {
    errors.push("Independent original requestPath is required for authoritative validation");
    return;
  }
  const snapshots = options.snapshots;
  const readSource = (reference) => options.readRequestFile ? readSnapshot(reference, options.readRequestFile, options.cwd) : readSnapshot(resolveWorkspacePath(reference, options.cwd));
  const readEvidence = (reference) => options.readEvidenceFile ? readSnapshot(reference, options.readEvidenceFile, options.cwd) : readSnapshot(resolveWorkspacePath(reference, options.cwd));
  const original = readSource(options.requestPath);
  snapshots.push(original);
  const rawRequest = JSON.parse(original.bytes);
  const derivedReference = path6.join(
    path6.dirname(rawRequest.output_path),
    "pricing-evidence",
    `request-${original.sha256.slice(0, 16)}-${estimate.request_sha256.slice(0, 16)}.json`
  );
  const legacyReference = path6.join(
    path6.dirname(rawRequest.output_path),
    "pricing-evidence",
    `request-${original.sha256}-${estimate.request_sha256}.json`
  );
  const toRelativeRef = (ref) => path6.isAbsolute(ref) ? path6.relative(options.cwd, ref).replaceAll(path6.sep, "/") : ref;
  const bindingReference = options.requestBindingPath ?? toRelativeRef(derivedReference);
  let currentSnapshot;
  try {
    currentSnapshot = readEvidence(bindingReference);
  } catch (cause) {
    if (!options.requestBindingPath) {
      try {
        currentSnapshot = readEvidence(toRelativeRef(legacyReference));
      } catch {
        throw new Error("Original request/preflight binding differs or is missing", { cause });
      }
    } else {
      throw new Error("Original request/preflight binding differs or is missing", { cause });
    }
  }
  snapshots.push(currentSnapshot);
  const current = JSON.parse(currentSnapshot.bytes);
  const archives = (binding) => (binding.source_files ?? []).map((source) => {
    const bytes = Buffer.from(source.original_base64 ?? "", "base64");
    if (sha256(bytes) !== source.sha256) throw new Error("Original manifest backup is unverified");
    return { source, bytes };
  });
  const normalizedArchive = (raw, binding) => {
    const files = archives(binding);
    const normalized = normalizeCostRequest(raw, {
      cwd: options.cwd,
      readManifestFile: files.length === 1 ? () => files[0].bytes : void 0
    });
    return pricingRequestSnapshot(normalized);
  };
  if (current.schema_version !== "pricing-request-binding-v1" || current.request_source_sha256 !== original.sha256 || resolveWorkspacePath(current.request_path, options.cwd) !== resolveWorkspacePath(options.requestPath, options.cwd) || current.request_sha256 !== estimate.request_sha256 || stableJson(current.request_snapshot) !== stableJson(estimate.request_snapshot) || digestObject(normalizedArchive(rawRequest, current)) !== current.request_sha256)
    throw new Error("Original request/preflight binding differs; existing evidence cannot be rebound");
  for (const { source, bytes } of archives(current)) {
    const snapshot = readSource(source.path);
    snapshots.push(snapshot);
    if (snapshot.sha256 !== source.sha256) {
      const stripWriteback = (manifest) => ({
        ...manifest,
        services: manifest.services.map((service) => {
          const copy = { ...service };
          delete copy.cost_estimate_monthly_usd;
          delete copy.cost_estimated_at;
          return copy;
        })
      });
      if (stableJson(stripWriteback(JSON.parse(bytes))) !== stableJson(stripWriteback(JSON.parse(snapshot.bytes))))
        throw new Error("Original manifest billing inputs changed after preflight");
    }
  }
  const currentLedgerReference = path6.join(path6.dirname(bindingReference), "request-ledger.json");
  const currentLedgerSnapshot = readEvidence(currentLedgerReference);
  snapshots.push(currentLedgerSnapshot);
  const currentLedger = JSON.parse(currentLedgerSnapshot.bytes);
  if (currentLedger.schema_version !== "pricing-request-ledger-v1" || !Array.isArray(currentLedger.attempts))
    throw new Error("Current calculation requires a durable request ledger");
  for (const { evidence, ledgerInfo, historical } of catalogs.values()) {
    const references = [evidence];
    if (evidence.schema_version === "retail-price-evidence-v1") {
      for (const failure of evidence.mcp_failure.attempts) {
        const snapshot = readEvidence(failure.evidence_path);
        snapshots.push(snapshot);
        references.push(JSON.parse(snapshot.bytes));
      }
    }
    for (const capture of references) {
      if (!capture.request_binding_path || !capture.request_binding_sha256)
        throw new Error("Captured provenance lacks its original immutable request binding");
      const bindingSnapshot = readEvidence(capture.request_binding_path);
      snapshots.push(bindingSnapshot);
      if (bindingSnapshot.sha256 !== capture.request_binding_sha256)
        throw new Error("Immutable original request binding hash mismatch");
      const binding = JSON.parse(bindingSnapshot.bytes);
      if (binding.schema_version !== "pricing-request-binding-v1" || digestObject(binding.request_snapshot) !== binding.request_sha256)
        throw new Error("Historical collection request binding is invalid");
      if (historical) {
        if (binding.request_sha256 === current.request_sha256 || binding.request_source_sha256 === current.request_source_sha256)
          throw new Error("Same-attempt evidence cannot be relabelled as a historical import");
        const bytes = binding.request_source_base64 ? Buffer.from(binding.request_source_base64, "base64") : readSource(binding.request_path).bytes;
        if (sha256(bytes) !== binding.request_source_sha256 || digestObject(normalizedArchive(JSON.parse(bytes), binding)) !== binding.request_sha256)
          throw new Error("Historical collection original request is unverified");
      } else if (capture.request_binding_sha256 !== currentSnapshot.sha256 || bindingSnapshot.path !== currentSnapshot.path) {
        const sameEvidenceDir = path6.dirname(bindingSnapshot.path) === path6.dirname(currentSnapshot.path);
        const sameNormalizedRequest = binding.request_sha256 === current.request_sha256 && stableJson(binding.request_snapshot) === stableJson(current.request_snapshot);
        let priorSourceVerified = false;
        if (sameEvidenceDir && sameNormalizedRequest) {
          const priorBytes = binding.request_source_base64 ? Buffer.from(binding.request_source_base64, "base64") : readSource(binding.request_path).bytes;
          priorSourceVerified = sha256(priorBytes) === binding.request_source_sha256 && digestObject(normalizedArchive(JSON.parse(priorBytes), binding)) === binding.request_sha256;
        }
        if (!priorSourceVerified) {
          throw new Error(
            "Original request/preflight binding differs; existing evidence cannot be rebound without an explicit historical import"
          );
        }
      }
    }
    const attemptIds = evidence.source === "mcp" ? [evidence.call_id] : evidence.source === "cache" ? [] : evidence.attempts.map((attempt) => attempt.call_id);
    for (const id of attemptIds) {
      const attempt = ledgerInfo.ledger.attempts.find((entry) => entry.call_id === id);
      if (attempt.request_binding_path !== evidence.request_binding_path || attempt.request_binding_sha256 !== evidence.request_binding_sha256)
        throw new Error("Reservation request binding differs from captured provenance");
    }
  }
  return {
    path: currentSnapshot.path,
    sha256: currentSnapshot.sha256,
    binding: current,
    ledgerInfo: { path: currentLedgerSnapshot.path, ledger: currentLedger }
  };
}
function currentTimestamp(value, options, label, errors) {
  const timestamp2 = Date.parse(value);
  const now = new Date(options.now ?? Date.now()).getTime();
  if (!Number.isFinite(timestamp2) || timestamp2 > now || now - timestamp2 > (options.ttlDays ?? 30) * 864e5)
    errors.push(`${label}: evidence timestamp is invalid, stale or future-dated`);
}
function validateNativeConversion(conversion) {
  const native = conversion.native_unit;
  const usage = conversion.usage_unit;
  let scale;
  if (native === usage) scale = 1;
  else if (/^(1\s*\/?\s*)?hours?$/i.test(native) && ["hours", "cu_hours"].includes(usage)) scale = 1;
  else if (/^1\s*seconds?$/i.test(native) && usage === "vcpu_seconds") scale = 1;
  else if (/^1\s*gi?b\s*seconds?$/i.test(native) && usage === "gib_seconds") scale = 1;
  else if (/^(1\s*\/\s*)?days?$/i.test(native) && usage === "days") scale = 1;
  else if (/^(1\s*\/\s*)?months?$/i.test(native) && ["months", "protected_instances", "circuits", "zones", "monitored_resources", "monitored-resources", "alert_rules", "time_series", "resources"].includes(usage))
    scale = 1;
  else if (/^(1\s*)?GB(\s*\/\s*Month)?$/.test(native) && ["GB", "capacity_gb", "storage_gb", "vault_storage_gb", "ingress_gb", "egress_gb", "processed_gb", "ingested_gb", "ingestion_gb"].includes(usage))
    scale = 1;
  else if (/^(1\s*)?TB(\s*\/\s*Month)?$/.test(native) && ["TB", "capacity_tb"].includes(usage)) scale = 1;
  else if (/^100\s*TB(\s*\/\s*Month)?$/i.test(native) && usage === "GB") scale = 102400;
  else if (/^1\s*PB(\s*\/\s*Month)?$/i.test(native) && usage === "GB") scale = 1048576;
  else if (native === "1") scale = 1;
  else if (["operations", "requests", "queries", "tokens", "request_units", "emails", "activity_runs"].includes(usage)) {
    if (/^(?:1K\b|1,?000(?!,?\d))/i.test(native)) scale = 1e3;
    else if (/^(?:10K\b|10,?000(?!,?\d))/i.test(native)) scale = 1e4;
    else if (/^(?:1M\b|1,?000,?000(?!,?\d))/i.test(native)) scale = 1e6;
  }
  if (scale === void 0 || scale !== conversion.units_per_native_unit)
    throw new Error("Unverified or contradictory native unit conversion; use native units or a rate quote");
}
function loadExactEvidence(entries, options, errors) {
  const catalogs = /* @__PURE__ */ new Map();
  const snapshots = options.snapshots ?? [];
  const read = (reference) => options.readEvidenceFile ? readSnapshot(reference, options.readEvidenceFile, options.cwd) : readSnapshot(resolveWorkspacePath(reference, options.cwd));
  for (const entry of entries ?? []) {
    try {
      const filename = resolveWorkspacePath(entry.evidence_path, options.cwd);
      if (entry.provenance !== void 0 && entry.provenance !== "historical-import")
        throw new Error("Unsupported evidence import provenance tag");
      if (catalogs.has(filename)) throw new Error("Duplicate evidence reference");
      const snapshot = read(entry.evidence_path);
      snapshots.push(snapshot);
      const evidence = JSON.parse(snapshot.bytes);
      let ledgerInfo = null;
      if (evidence.status !== "COMPLETE") throw new Error("Incomplete/unverified evidence response");
      const rows = [];
      if (evidence.schema_version === "pricing-response-evidence-v1") {
        if (evidence.source !== "mcp" || evidence.provenance !== "caller-supplied-native-call" || !evidence.call_id || !evidence.native_call_id || evidence.query_hash !== digestObject(evidence.query))
          throw new Error("Missing native query/call provenance");
        const raw = read(evidence.raw_path);
        snapshots.push(raw);
        if (path6.dirname(raw.path) !== path6.dirname(snapshot.path))
          throw new Error("Raw evidence escaped evidence directory");
        if (raw.sha256 !== evidence.response_sha256) throw new Error("Raw evidence SHA-256 mismatch");
        const decoded = decodePricingResponse(raw.bytes);
        if (stableJson(decoded) !== stableJson(evidence.normalized_rows))
          throw new Error("Normalized result differs from original bytes");
        rows.push(...decoded);
        currentTimestamp(evidence.queried_at, options, filename, errors);
        const ledgerSnapshot = read(path6.join(path6.dirname(entry.evidence_path), "request-ledger.json"));
        snapshots.push(ledgerSnapshot);
        const ledger = JSON.parse(ledgerSnapshot.bytes);
        ledgerInfo = { path: ledgerSnapshot.path, ledger };
        const attempt = ledger.attempts?.find((item) => item.call_id === evidence.call_id);
        if (attempt?.state !== "completed" || attempt.query_hash !== evidence.query_hash || attempt.response_sha256 !== evidence.response_sha256 || attempt.native_call_id !== evidence.native_call_id || attempt.issued_at !== evidence.queried_at || resolveWorkspacePath(attempt.evidence_path, options.cwd) !== filename)
          throw new Error("Native capture lacks matching completed ledger reservation");
        currentTimestamp(evidence.captured_at, options, "captured_at", errors);
        if (Date.parse(evidence.captured_at) < Date.parse(evidence.queried_at))
          throw new Error("Capture timestamp predates native issue");
        if (ledger.attempts.length + (ledger.external_requests_used ?? 0) > maxRequestsFor(ledger))
          throw new Error("Shared request budget exceeded");
      } else if (evidence.schema_version === "retail-price-evidence-v1") {
        if (!evidence.ledger_path) throw new Error("Missing durable direct request ledger");
        const failureSnapshots = verifyCapturedFailure(
          evidence.mcp_failure,
          options.readEvidenceFile,
          options.cwd,
          evidence.ledger_path
        );
        snapshots.push(...failureSnapshots);
        const queryOpts = {
          allowReservation: Boolean(options.allowReservation && evidence.query?.priceType === "Reservation")
        };
        validateFailure(
          {
            query: evidence.query,
            allow_reservation: queryOpts.allowReservation,
            mcp_failure: failureSnapshots.failure
          },
          { now: Date.parse(evidence.pages?.[0]?.queried_at), allowReservation: queryOpts.allowReservation }
        );
        const ledgerSnapshot = read(evidence.ledger_path);
        snapshots.push(ledgerSnapshot);
        const ledger = JSON.parse(ledgerSnapshot.bytes);
        ledgerInfo = { path: ledgerSnapshot.path, ledger };
        if (!Array.isArray(evidence.pages) || !evidence.pages.length || !Array.isArray(evidence.attempts) || evidence.requests_used !== evidence.attempts.length || evidence.attempts.length < evidence.pages.length)
          throw new Error("Incomplete direct evidence pages");
        for (const directAttempt of evidence.attempts) {
          const ledgerAttempt = ledger.attempts?.find((item) => item.call_id === directAttempt?.call_id);
          if (!ledgerAttempt || ledgerAttempt.source !== "direct" || !ledgerAttempt.issued_confirmed || ledgerAttempt.state !== directAttempt.state || !ledgerAttempt.evidence_path)
            throw new Error("Direct attempt lacks durable ledger provenance");
          const attemptSnapshot = read(ledgerAttempt.evidence_path);
          snapshots.push(attemptSnapshot);
          const durableAttempt = JSON.parse(attemptSnapshot.bytes);
          if (sha256(rawPageBytes(durableAttempt)) !== durableAttempt.response_sha256)
            throw new Error("Durable direct attempt page SHA-256 mismatch");
          if (directAttempt.state !== "completed" && !(directAttempt.state === "error" && [429, 503].includes(directAttempt.http_status)))
            throw new Error("Direct evidence contains non-retryable failed attempt");
        }
        const completedAttempts = evidence.attempts.filter((item) => item.state === "completed");
        if (completedAttempts.length !== evidence.pages.length)
          throw new Error("Direct completed attempts do not match evidence pages");
        for (const [index, page] of evidence.pages.entries()) {
          if (sha256(rawPageBytes(page)) !== page.response_sha256) throw new Error("Raw page SHA-256 mismatch");
          const parsed = JSON.parse(page.raw_response);
          validatePage(parsed, evidence.query);
          if (parsed.NextPageLink !== null)
            validateNextPageLink(parsed.NextPageLink, evidence.query, page.url, queryOpts);
          if (index === 0 && page.url !== retailQueryUrl(evidence.query, queryOpts).href)
            throw new Error("Direct page query differs from request");
          const attempt = completedAttempts[index];
          const issued = ledger.attempts?.find((item) => item.call_id === attempt?.call_id);
          if (attempt?.state !== "completed" || issued?.state !== "completed" || issued.source !== "direct" || issued.query?.page_url !== page.url || issued.issued_at !== page.queried_at || issued.query_hash !== digestObject({ ...evidence.query, page_url: page.url }))
            throw new Error("Direct page lacks completed durable request provenance");
          const pageSnapshot = read(issued.evidence_path);
          snapshots.push(pageSnapshot);
          const durablePage = JSON.parse(pageSnapshot.bytes);
          if (durablePage.response_sha256 !== page.response_sha256 || durablePage.raw_response !== page.raw_response || rawPageBytes(durablePage).compare(rawPageBytes(page)) !== 0)
            throw new Error("Direct page differs from durably captured response");
          if (parsed.BillingCurrency !== evidence.query.currencyCode || !Object.hasOwn(parsed, "NextPageLink") || (index === evidence.pages.length - 1 ? parsed.NextPageLink !== null : parsed.NextPageLink !== evidence.pages[index + 1].url))
            throw new Error("Incomplete direct evidence pagination");
          rows.push(...parsed.Items);
          currentTimestamp(page.queried_at, options, filename, errors);
        }
      } else if (evidence.schema_version === "retail-catalog-evidence-v1") {
        if (!evidence.ledger_path) throw new Error("Missing durable catalog request ledger");
        const queryOpts = {
          allowReservation: Boolean(options.allowReservation && evidence.query?.priceType === "Reservation")
        };
        const ledgerSnapshot = read(evidence.ledger_path);
        snapshots.push(ledgerSnapshot);
        const ledger = JSON.parse(ledgerSnapshot.bytes);
        ledgerInfo = { path: ledgerSnapshot.path, ledger };
        if (!Array.isArray(evidence.pages) || !evidence.pages.length) {
          throw new Error("Incomplete retail catalog evidence pages");
        }
        if (evidence.source === "cache") {
          if (evidence.cached !== true || evidence.requests_used !== 0) {
            throw new Error("Cached catalog evidence must report cached=true and requests_used=0");
          }
          const cacheAttempt = ledger.attempts?.find(
            (item) => item.source === "cache" && item.state === "completed" && item.query_hash === evidence.query_hash && item.request_binding_sha256 === evidence.request_binding_sha256
          );
          if (!cacheAttempt) throw new Error("Cached catalog evidence lacks durable ledger provenance");
        } else if (evidence.source === "direct") {
          if (!Array.isArray(evidence.attempts) || evidence.requests_used !== evidence.attempts.length || evidence.attempts.length < evidence.pages.length) {
            throw new Error("Incomplete direct catalog evidence attempts");
          }
          for (const directAttempt of evidence.attempts) {
            const ledgerAttempt = ledger.attempts?.find((item) => item.call_id === directAttempt?.call_id);
            if (!ledgerAttempt || ledgerAttempt.source !== "direct" || !ledgerAttempt.issued_confirmed || ledgerAttempt.state !== directAttempt.state || !ledgerAttempt.evidence_path) {
              throw new Error("Direct catalog attempt lacks durable ledger provenance");
            }
            const attemptSnapshot = read(ledgerAttempt.evidence_path);
            snapshots.push(attemptSnapshot);
            const durableAttempt = JSON.parse(attemptSnapshot.bytes);
            if (sha256(rawPageBytes(durableAttempt)) !== durableAttempt.response_sha256) {
              throw new Error("Durable catalog attempt page SHA-256 mismatch");
            }
          }
        } else {
          throw new Error("Unsupported retail-catalog-evidence-v1 source");
        }
        const expectedInitialUrl = buildRetailCatalogUrl(evidence.query, queryOpts).href;
        for (const [index, page] of evidence.pages.entries()) {
          if (sha256(rawPageBytes(page)) !== page.response_sha256) throw new Error("Raw catalog page SHA-256 mismatch");
          const parsed = JSON.parse(page.raw_response);
          validateCatalogPage(parsed, evidence.query);
          if (index === 0 && page.url !== expectedInitialUrl) {
            throw new Error("Catalog page 0 URL differs from canonical query");
          }
          if (index < evidence.pages.length - 1) {
            if (parsed.NextPageLink !== evidence.pages[index + 1].url) {
              throw new Error("Incomplete catalog evidence pagination chain");
            }
            validateCatalogNextPageLink(parsed.NextPageLink, evidence.query, page.url, parsed.Items.length, queryOpts);
          } else if (parsed.NextPageLink !== null) {
            throw new Error("Incomplete catalog evidence pagination (missing terminal null NextPageLink)");
          }
          rows.push(...parsed.Items);
          currentTimestamp(page.queried_at, options, filename, errors);
        }
      } else throw new Error("Unsupported evidence schema");
      const isMcpCapture = evidence.schema_version === "pricing-response-evidence-v1";
      const meters = [];
      const skippedRawRows = [];
      for (const rawRow of rows) {
        if (isMcpCapture) {
          const rowType = rawRow?.type ?? rawRow?.priceType;
          if (rowType && rowType !== evidence.query.priceType) {
            skippedRawRows.push(rawRow);
            continue;
          }
          try {
            meters.push(normalizeMeter(rawRow));
          } catch (normErr) {
            if (/Missing or invalid native meter tierMinimumUnits/.test(normErr.message)) {
              skippedRawRows.push(rawRow);
              continue;
            }
            throw normErr;
          }
        } else {
          meters.push(normalizeMeter(rawRow));
        }
      }
      if (!meters.length) throw new Error("No meter evidence");
      for (const meter of meters) {
        currentTimestamp(evidence.queried_at ?? evidence.pages[0].queried_at, options, filename, errors);
        if (Date.parse(meter.effectiveStartDate) > new Date(options.now ?? Date.now()).getTime())
          throw new Error("Meter effective date is in the future");
        for (const key of [
          "serviceName",
          "armSkuName",
          "armRegionName",
          "productName",
          "skuName",
          "meterName",
          "currencyCode"
        ]) {
          if (Object.hasOwn(evidence.query, key) && evidence.query[key] !== meter[key])
            throw new Error(`Evidence row contradicts query ${key}`);
        }
        if (meter.type !== evidence.query.priceType) throw new Error("Evidence priceType mismatch");
      }
      if (ledgerInfo?.ledger.schema_version !== "pricing-request-ledger-v1")
        throw new Error("Invalid durable request ledger schema");
      const outboundLedgerCount = ledgerInfo.ledger.attempts.filter((a) => a.source !== "cache").length;
      if (outboundLedgerCount + (ledgerInfo.ledger.external_requests_used ?? 0) > maxRequestsFor(ledgerInfo.ledger))
        throw new Error("Collection ledger exceeds the shared pricing budget");
      catalogs.set(filename, {
        meters,
        skippedRawRows,
        evidence,
        ledgerInfo,
        historical: entry.provenance === "historical-import"
      });
    } catch (error) {
      errors.push(`Evidence: ${error.message}`);
    }
  }
  return catalogs;
}
function validateLinkedPricing(estimate, options, errors, quote = false) {
  const request = estimate.request_snapshot;
  if (!request || estimate.request_sha256 !== digestObject(request) || !Array.isArray(request.lines) || !request.lines.length) {
    errors.push("Current normalized request_snapshot and request_sha256 are required");
    return;
  }
  if (request.purpose !== (quote ? "rate-quote" : "monthly-estimate") || ["project_name", "region", "currency"].some((key) => request[key] !== estimate[key]))
    errors.push("Estimate/request identity or purpose mismatch");
  if (!["resource_list", "manifest_path", "candidate_sets"].includes(request.mode))
    errors.push("Invalid original request mode");
  if (request.lines.some(
    (line) => !line || ["name", "service_name", "sku", "region"].some((key) => typeof line[key] !== "string" || !line[key].trim()) || typeof line.quantity !== "number" || !Number.isFinite(line.quantity) || line.quantity <= 0
  ))
    errors.push("Normalized request lines require explicit identity and positive finite quantity");
  const catalogs = loadExactEvidence(
    estimate.evidence,
    { ...options, allowReservation: estimate.schema_version === "cost-estimate-v2.2" },
    errors
  );
  const authority = validateOriginalRequest(estimate, catalogs, options, errors);
  if (estimate.selection_binding_path || estimate.selection_binding_sha256) {
    try {
      if (!estimate.selection_binding_path || !estimate.selection_binding_sha256) {
        throw new Error("selection_binding_path and selection_binding_sha256 must both be present");
      }
      const selSnap = readSnapshot(resolveWorkspacePath(estimate.selection_binding_path, options.cwd));
      if (selSnap.sha256 !== estimate.selection_binding_sha256) {
        throw new Error("Selection binding SHA-256 mismatch");
      }
      const selDoc = JSON.parse(selSnap.bytes);
      if (selDoc?.schema_version !== "pricing-selection-binding-v1" || selDoc?.request_sha256 !== estimate.request_sha256) {
        throw new Error("Selection binding does not match current request_sha256");
      }
    } catch (selErr) {
      errors.push(`Selection binding invalid: ${selErr.message}`);
    }
  }
  const used = /* @__PURE__ */ new Set();
  const seen = /* @__PURE__ */ new Set();
  const aggregateTierGroups = /* @__PURE__ */ new Set();
  let hasNonZeroComponent = false;
  for (const resource of Array.isArray(estimate.resources) ? estimate.resources : []) {
    if (!resource || typeof resource !== "object") {
      errors.push("Missing, duplicate or unrequested pricing resource");
      continue;
    }
    const input = request.lines.find(
      (line) => line.name === resource.name && line.decision_id === resource.decision_id && (line.resource_id ?? null) === (resource.resource_id ?? null) && (line.charge_id ?? null) === (resource.charge_id ?? null)
    );
    if (!input || seen.has(input)) {
      errors.push("Missing, duplicate or unrequested pricing resource");
      continue;
    }
    seen.add(input);
    for (const key of ["service_name", "sku", "region", "quantity", "subscription", "resource_id", "charge_id"]) {
      if ((resource[key] ?? null) !== (input[key] ?? null)) errors.push(`${resource.name}: request ${key} differs`);
    }
    errors.push(...validateBillableDimensions(input, request.purpose));
    const basis = quote ? resource : resource.calculation_basis;
    if (!basis || !quote && basis.request_line_sha256 !== digestObject(input)) {
      errors.push(`${resource.name}: retained calculation basis/request coverage is required`);
      continue;
    }
    if (!quote && ["name", "service_name", "sku", "region", "quantity"].some((key) => basis[key] !== resource[key]))
      errors.push(`${resource.name}: calculation basis differs from resource`);
    if (Array.isArray(basis.components) && basis.components.length > 0 && (Object.hasOwn(basis, "reservation_term") || Object.hasOwn(basis, "ri_breakeven_verified"))) {
      errors.push(`${resource.name}: reservation fields belong on individual components, not parent calculation_basis`);
      continue;
    }
    const components = basis.components?.length ? basis.components : [basis];
    const covered = /* @__PURE__ */ new Set();
    const duplicated = /* @__PURE__ */ new Set();
    for (const component of components) {
      try {
        if (component.confirmed_zero === true) {
          if (quote) throw new Error("confirmed_zero component is not allowed in rate-quote mode");
          if (input.commitment?.type === "reservation" || Object.hasOwn(component, "reservation_term"))
            throw new Error(
              "confirmed_zero component is not allowed for reservation commitments; prepaid commitments remain payable"
            );
          if (component.evidence_ref !== void 0)
            throw new Error("confirmed_zero component must not carry evidence_ref");
          if (component.usage_amount !== 0 || component.retail_price !== void 0 && component.retail_price !== 0)
            throw new Error("confirmed_zero component must have usage_amount === 0 and retail_price === 0");
          const usage2 = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
          const dimension2 = component.usage_dimension;
          let usageIndex2 = component.usage_index;
          if (usageIndex2 !== void 0 && (!Number.isInteger(usageIndex2) || usageIndex2 < 0 || usageIndex2 >= usage2.length))
            throw new Error("Component usage_index does not identify a requested usage entry");
          if (usage2.length > 1 && (!Number.isInteger(usageIndex2) || usageIndex2 < 0 || usageIndex2 >= usage2.length))
            throw new Error("Multiple usage entries require an explicit usage_index for every component");
          if (usage2.length === 1) usageIndex2 = 0;
          const declared2 = usage2[usageIndex2];
          if (!declared2 || declared2.zero_usage_confirmed !== true)
            throw new Error("confirmed_zero component requires declared zero usage with zero_usage_confirmed: true");
          if (dimension2 && declared2.dimension !== dimension2 && !Object.hasOwn(declared2, dimension2))
            throw new Error("Component usage dimension does not identify its requested usage entry");
          const amount2 = declared2.dimension === dimension2 || !dimension2 ? declared2.amount : declared2[dimension2];
          if (amount2 !== 0 || declared2.scope !== component.usage_scope)
            throw new Error("confirmed_zero component contradicts declared usage");
          covered.add(`${usageIndex2}:${Object.hasOwn(declared2, "amount") ? "amount" : dimension2}`);
          computeComponentCost(component, input.quantity);
          continue;
        }
        hasNonZeroComponent = true;
        const ref = component.evidence_ref;
        if (!ref?.evidence_path || !Array.isArray(ref.row_sha256) || !ref.row_sha256.length)
          throw new Error("Component requires evidence_ref {evidence_path,row_sha256:[]}");
        const filename = resolveWorkspacePath(ref.evidence_path, options.cwd);
        const catalog = catalogs.get(filename);
        if (!catalog) throw new Error("Component references undeclared/unverified evidence");
        used.add(filename);
        const selected = ref.row_sha256.map((digest2) => {
          const matches = catalog.meters.filter((row) => digestObject(row) === digest2);
          if (matches.length !== 1) throw new Error("Selected meter row is absent or ambiguous");
          return matches[0];
        });
        if (new Set(ref.row_sha256).size !== ref.row_sha256.length) throw new Error("Duplicate selected row");
        const identity = (row) => stableJson({
          ...Object.fromEntries(
            METER_FIELDS.filter((key) => !["retailPrice", "tierMinimumUnits"].includes(key)).map((key) => [
              key,
              row[key]
            ])
          ),
          ...row.reservationTerm ? { reservationTerm: row.reservationTerm } : {}
        });
        const first = selected[0];
        if (selected.some((row) => identity(row) !== identity(first)))
          throw new Error("Tier rows have incompatible native identities");
        const usageEntriesEarly = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
        const applicableUsageEarly = usageEntriesEarly[usageEntriesEarly.length === 1 ? 0 : component.usage_index];
        const isCompanionBw = isCompanionBandwidthEgress(input, component, applicableUsageEarly, first);
        const expectedProduct = normalizeStorageProductName(input.product_name, input.service_name);
        if (!isCompanionBw && expectedProduct && expectedProduct !== first.productName)
          throw new Error("Selected native product contradicts request");
        if (!isCompanionBw && input.meter_name && !meterMatchesRequest(input.meter_name, first.meterName))
          throw new Error("Selected native meter contradicts request");
        for (const [field, native] of [
          ["sku_name", "skuName"],
          ["billing_region", "armRegionName"],
          ["native_unit", "unitOfMeasure"]
        ]) {
          if (Object.hasOwn(input, field) && input[field] !== first[native])
            throw new Error(`Selected native ${native} contradicts requested ${field}`);
        }
        const isV22 = estimate.schema_version === "cost-estimate-v2.2";
        const isV22Reservation = isV22 && input.commitment?.type === "reservation";
        const expectedPriceType = isV22Reservation ? "Reservation" : "Consumption";
        const expectedReservationTerm = isV22Reservation ? input.commitment?.term === "3-year" ? "3 Years" : input.commitment?.term === "1-year" ? "1 Year" : null : null;
        if (!isV22Reservation && (Object.hasOwn(component, "reservation_term") || Object.hasOwn(component, "ri_breakeven_verified")))
          throw new Error(
            "Component reservation_term and ri_breakeven_verified are forbidden without a bound v2.2 reservation commitment"
          );
        const isBaseVmComputeProduct = normalizeQueryGroupService(first.serviceName) === "Virtual Machines" && /^Virtual Machines\b/i.test(first.productName) && !/\b(windows|cloud services)\b/i.test(first.productName);
        const isAhbWindows = isV22 && input.license === "ahb-windows";
        if (Object.hasOwn(input, "operating_system")) {
          const osLower = typeof input.operating_system === "string" ? input.operating_system.trim().toLowerCase() : "";
          const osVerified = isAhbWindows ? osLower === "windows" && isBaseVmComputeProduct : osLower === "windows" ? /\bwindows\b/i.test(first.productName) : osLower === "linux" ? /\blinux\b/i.test(first.productName) || isBaseVmComputeProduct : false;
          if (!osVerified)
            throw new Error("Requested operating_system is unverifiable from the selected native product");
        }
        if (!isV22) {
          if (Object.hasOwn(input, "license") || Object.hasOwn(input, "pricing_context") || Object.hasOwn(input, "commitment") && !["on-demand", "pay-as-you-go"].includes(input.commitment?.type))
            throw new Error(
              "Requested licensing/pricing context/commitment is unverifiable from native Consumption evidence"
            );
        } else {
          if (Object.hasOwn(input, "pricing_context"))
            throw new Error("Requested pricing_context is unverifiable from native retail evidence");
          if (Object.hasOwn(input, "license")) {
            if (!["ahb-windows", "sa-passive-dr"].includes(input.license))
              throw new Error("Unsupported v2.2 license mode; use ahb-windows or sa-passive-dr");
            if (input.license === "ahb-windows" && !isBaseVmComputeProduct)
              throw new Error("ahb-windows requires a Virtual Machines base compute meter without Windows surcharge");
          }
          if (Object.hasOwn(input, "commitment")) {
            const cType = input.commitment?.type;
            if (!["on-demand", "pay-as-you-go", "reservation"].includes(cType))
              throw new Error("Unsupported commitment.type");
            if (cType === "reservation") {
              if (!expectedReservationTerm || first.reservationTerm !== expectedReservationTerm || component.reservation_term !== expectedReservationTerm)
                throw new Error("Reservation commitment requires matching 1-year/3-year native reservationTerm");
            }
          }
        }
        const usageEntries = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
        const applicableUsage = usageEntries[usageEntries.length === 1 ? 0 : component.usage_index];
        const companionBandwidth = isCompanionBandwidthEgress(input, component, applicableUsage, first);
        if (!companionBandwidth && Object.hasOwn(input, "redundancy") && ![first.productName, first.skuName, first.armSkuName].some(
          (value) => value.toLowerCase().split(/[^a-z0-9]+/).includes(String(input.redundancy).toLowerCase())
        ))
          throw new Error("Requested redundancy is unverifiable from native identity");
        const explicitSelectionMatch = Boolean(estimate.selection_binding_sha256 && component.selected_meter_identity) && component.selected_meter_identity === identity(first);
        const applicable = catalog.meters.filter(
          (row) => (companionBandwidth ? normalizeQueryGroupService(row.serviceName) === "Bandwidth" : serviceMatchesLine(row, input.service_name) && skuMatchesNative(input.sku, row, input.service_name)) && row.type === expectedPriceType && (!expectedReservationTerm || row.reservationTerm === expectedReservationTerm) && row.unitOfMeasure === first.unitOfMeasure && row.armRegionName === first.armRegionName && (companionBandwidth || !expectedProduct || row.productName === expectedProduct) && (companionBandwidth || meterMatchesRequest(input.meter_name, row.meterName)) && (!applicableUsage?.meter_name || row.meterName === applicableUsage.meter_name) && (!explicitSelectionMatch || identity(row) === component.selected_meter_identity)
        );
        if (new Set(applicable.map(identity)).size > 1)
          throw new Error("Ambiguous native product/meter applicability; request must select exact product/meter");
        const allBands = catalog.meters.filter((row) => identity(row) === identity(first));
        if (allBands.length !== selected.length) throw new Error("All evidenced tier bands must be selected");
        const conflictingSkipped = (catalog.skippedRawRows ?? []).some((rawRow) => {
          if (!rawRow || typeof rawRow !== "object") return false;
          const rowType = rawRow.type ?? rawRow.priceType;
          const rowRegion = rawRow.armRegionName ?? rawRow.region;
          if (rowType !== expectedPriceType || rowRegion !== first.armRegionName) return false;
          const exactSameMeter = rawRow.serviceName === first.serviceName && rawRow.productName === first.productName && rawRow.skuName === first.skuName && rawRow.meterName === first.meterName;
          if (exactSameMeter) return true;
          const potentiallyApplicable = !companionBandwidth && serviceMatchesLine(rawRow, input.service_name) && skuMatchesNative(input.sku, rawRow, input.service_name) && rawRow.unitOfMeasure === first.unitOfMeasure && (!expectedProduct || rawRow.productName === expectedProduct) && meterMatchesRequest(input.meter_name, rawRow.meterName) && (!applicableUsage?.meter_name || rawRow.meterName === applicableUsage.meter_name);
          return potentiallyApplicable;
        });
        if (conflictingSkipped) {
          throw new Error(
            "Selected meter has additional unparsed/missing-tier or potentially applicable rows in MCP evidence; supply exact product/meter selectors or use direct Retail API fallback"
          );
        }
        const duplicateKey = `${identity(first)}|${component.usage_index ?? 0}|${component.usage_dimension ?? "amount"}`;
        if (duplicated.has(duplicateKey)) throw new Error("Duplicate representations would double count a meter");
        duplicated.add(duplicateKey);
        const compUsageAmount = component.usage_amount ?? component.usage?.amount;
        if (!quote && component.usage_scope === "aggregate" && selected.length > 1 && compUsageAmount !== 0) {
          const group = identity(first);
          if (aggregateTierGroups.has(group))
            throw new Error(
              "Aggregate tiered billing group cannot split free bands across components; consolidate usage or prove independent billing scopes"
            );
          aggregateTierGroups.add(group);
        }
        if (!companionBandwidth && (!serviceMatchesLine(first, input.service_name) || !skuMatchesNative(input.sku, first, input.service_name)) || first.currencyCode !== estimate.currency || first.type !== expectedPriceType || component.billing_region !== first.armRegionName || (component.unit_of_measure ?? component.unitOfMeasure) !== first.unitOfMeasure)
          throw new Error("Component native service/SKU/billing region/currency/type/unit mismatch");
        if (component.product_name !== first.productName || component.meter_id !== first.meterId || component.effective_start_date !== first.effectiveStartDate)
          throw new Error("Component native product/meter/effective date mismatch");
        if (first.armRegionName && first.armRegionName !== "Global" && first.armRegionName !== (input.billing_region ?? input.region))
          throw new Error("Billing region does not apply to deployment region");
        if (first.tierMinimumUnits === null) {
          if (selected.length !== 1 || component.tier_bands || component.tier_metadata_status !== "not-applicable-fixed-hourly" || component.retail_price !== first.retailPrice)
            throw new Error("Missing tier metadata is allowed only for a documented single fixed-hourly meter");
        } else if (selected.length > 1 || first.tierMinimumUnits !== 0 || component.tier_bands) {
          if (Object.hasOwn(component, "retail_price"))
            throw new Error("Tiered components cannot also declare a separate flat rate");
          const actual = selected.map(({ tierMinimumUnits, retailPrice }) => ({ tierMinimumUnits, retailPrice })).sort((a, b) => a.tierMinimumUnits - b.tierMinimumUnits);
          const declared2 = [...component.tier_bands ?? []].sort((a, b) => a.tierMinimumUnits - b.tierMinimumUnits);
          if (stableJson(actual) !== stableJson(declared2)) throw new Error("Native tier/rate mismatch");
          if (component.exclude_free_tier_grant === true && (typeof component.free_grant_exclusion_reason !== "string" || !component.free_grant_exclusion_reason.trim())) {
            throw new Error("exclude_free_tier_grant requires a non-empty free_grant_exclusion_reason");
          }
          computeTieredCharge(0, actual, { excludeFreeGrant: component.exclude_free_tier_grant === true });
        } else if (component.retail_price !== first.retailPrice) throw new Error("Native rate mismatch");
        if (quote) {
          if (input.native_unit !== first.unitOfMeasure)
            throw new Error("Quoted native unit differs from request applicability");
          continue;
        }
        const conversion = component.unit_conversion;
        if (!conversion || conversion.native_unit !== first.unitOfMeasure || !conversion.usage_unit || !conversion.reason || component.free_grant_units)
          throw new Error("Explicit labelled native unit conversion required; grants must be evidenced tiers");
        validateNativeConversion(conversion);
        if (component.quantity !== void 0 && component.quantity !== input.quantity)
          throw new Error("Component quantity contradicts request");
        const usage = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
        const dimension = component.usage_dimension;
        let usageIndex = component.usage_index;
        if (usageIndex !== void 0 && (!Number.isInteger(usageIndex) || usageIndex < 0 || usageIndex >= usage.length))
          throw new Error("Component usage_index does not identify a requested usage entry");
        if (usage.length > 1 && (!Number.isInteger(usageIndex) || usageIndex < 0 || usageIndex >= usage.length))
          throw new Error("Multiple usage entries require an explicit usage_index for every component");
        if (usage.length === 1) usageIndex = 0;
        const declared = usage[usageIndex];
        if (declared && dimension && declared.dimension !== dimension && !Object.hasOwn(declared, dimension))
          throw new Error("Component usage dimension does not identify its requested usage entry");
        const amount = declared?.dimension === dimension || !dimension ? declared?.amount : declared?.[dimension];
        if (declared) {
          if (declared.meter_name && declared.meter_name !== first.meterName)
            throw new Error("Usage entry meter applicability contradicts native evidence");
          if (amount !== component.usage_amount || declared.scope !== component.usage_scope || declared.unit && declared.unit !== conversion.usage_unit)
            throw new Error("Calculation usage contradicts request");
          covered.add(`${usageIndex}:${Object.hasOwn(declared, "amount") ? "amount" : dimension}`);
        } else {
          const implicitHourly = serviceRecipe(input) === null && component.usage_amount === (input.hours_per_month ?? HOURS_PER_MONTH) && conversion.usage_unit === "hours" && /^(1\s*\/?\s*)?hours?$/i.test(first.unitOfMeasure) && conversion.units_per_native_unit === 1 && component.usage_scope === "per-instance";
          const implicitMonthly = serviceRecipe(input) === null && input.hours_per_month === void 0 && component.usage_amount === 1 && conversion.usage_unit === "months" && /^(1\s*\/\s*)?months?$/i.test(first.unitOfMeasure) && conversion.units_per_native_unit === 1 && component.usage_scope === "per-instance";
          if (!implicitHourly && !implicitMonthly) throw new Error("Calculation lacks exact request usage coverage");
        }
        const isCapacityUnitHour = conversion.usage_unit === "cu_hours" || dimension === "cu_hours";
        const isHourlyUnit = !isCapacityUnitHour && (conversion.usage_unit === "hours" || /^(1\s*\/?\s*)?hours?$/i.test(first.unitOfMeasure));
        const declaredHours = declared && isHourlyUnit ? amount : void 0;
        if (declaredHours !== void 0 && input.hours_per_month !== void 0 && declaredHours !== input.hours_per_month)
          throw new Error("Requested hours_per_month contradicts declared hourly usage");
        const effectiveHours = declaredHours ?? input.hours_per_month ?? (isHourlyUnit ? component.usage_amount : HOURS_PER_MONTH);
        if (Object.hasOwn(component, "hours_per_month") && component.hours_per_month !== effectiveHours)
          throw new Error("Component hours_per_month contradicts bound request or matched hourly usage");
        if (Object.hasOwn(component, "ri_breakeven_verified") && component.ri_breakeven_verified !== Boolean(input.ri_breakeven_verified))
          throw new Error("Component ri_breakeven_verified contradicts bound request");
        if (isV22Reservation && effectiveHours < HOURS_PER_MONTH && input.ri_breakeven_verified !== true)
          throw new Error(
            "Cold-standby (<730h/mo) resource cannot apply Reservation without bound ri_breakeven_verified"
          );
        computeComponentCost(component, input.quantity);
      } catch (error) {
        errors.push(`${resource.name}: ${error.message}`);
      }
    }
    if (!quote) {
      for (const dimension of serviceRecipe(input) ?? []) {
        const usage = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
        if (!usage.some((entry, index) => covered.has(`${index}:${entry.dimension === dimension ? "amount" : dimension}`)))
          errors.push(`${resource.name}: missing calculation for ${dimension}`);
      }
      const requestedUsage = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
      for (const [index, entry] of requestedUsage.entries()) {
        const dimensions = Object.hasOwn(entry, "amount") ? ["amount"] : Object.entries(entry).filter(([key, value]) => typeof value === "number" && key !== "billable_days_per_month").map(([key]) => key);
        for (const dimension of dimensions)
          if (!covered.has(`${index}:${dimension}`))
            errors.push(`${resource.name}: missing calculation coverage for usage[${index}].${dimension}`);
      }
      if (input.usage && !covered.size) errors.push(`${resource.name}: missing usage calculation coverage`);
      try {
        const calculated = calculateLineCost(basis);
        if (calculated === null || !Number.isFinite(calculated) || calculated !== resource.monthly_cost)
          errors.push(`${resource.name}: monthly cost contradicts deterministic calculation basis`);
      } catch (error) {
        errors.push(`${resource.name}: ${error.message}`);
      }
    }
  }
  if (!catalogs.size && (quote || !Array.isArray(estimate.resources) || estimate.resources.length === 0 || hasNonZeroComponent)) {
    errors.push("Every COMPLETE result requires exact captured evidence");
  }
  if (seen.size !== request.lines.length) errors.push("Incomplete request/resource coverage");
  if (used.size !== catalogs.size) errors.push("Unreferenced pricing evidence");
  const evidenceCalls = [...catalogs.values()].filter((catalog) => !catalog.historical).reduce((sum, { evidence }) => sum + (evidence.source === "mcp" ? 1 : evidence.requests_used), 0);
  if (Number(estimate.mcp_calls_used) + Number(estimate.direct_api_calls_used ?? 0) < evidenceCalls)
    errors.push("Issued request counts contradict captured evidence");
  const historicalScopes = new Set(
    [...catalogs.values()].filter((catalog) => catalog.historical).map(({ ledgerInfo }) => ledgerInfo.path)
  );
  const ledgers = new Map(
    [...catalogs.values()].filter((catalog) => !catalog.historical).map(({ ledgerInfo }) => [ledgerInfo.path, ledgerInfo.ledger])
  );
  if (authority) ledgers.set(authority.ledgerInfo.path, authority.ledgerInfo.ledger);
  const allAttempts = [...ledgers.entries()].flatMap(
    ([filename, ledger]) => historicalScopes.has(filename) ? ledger.attempts.filter(
      (attempt) => !attempt.issued_confirmed || !attempt.request_binding_sha256 || attempt.request_binding_sha256 === authority?.sha256
    ) : ledger.attempts
  );
  const external = [...ledgers.entries()].reduce(
    (sum, [filename, ledger]) => sum + (historicalScopes.has(filename) ? 0 : ledger.external_requests_used ?? 0),
    0
  );
  const mcpIssued = allAttempts.filter((attempt) => attempt.source === "mcp" && attempt.issued_confirmed).length;
  const directIssued = allAttempts.filter((attempt) => attempt.source === "direct" && attempt.issued_confirmed).length;
  const unknown = allAttempts.filter((attempt) => !attempt.issued_confirmed).length;
  if (Number(estimate.mcp_calls_used) < mcpIssued || Number(estimate.direct_api_calls_used ?? 0) < directIssued || Number(estimate.mcp_calls_used) + Number(estimate.direct_api_calls_used ?? 0) !== mcpIssued + directIssued + external)
    errors.push("Published issued-call accounting must match the durable ledger");
  if ((estimate.unknown_request_reservations ?? 0) !== unknown || [...ledgers.values()].some(
    (ledger) => ledger.attempts.filter((a) => a.source !== "cache").length + (ledger.external_requests_used ?? 0) > maxRequestsFor(ledger)
  ))
    errors.push("Unknown reservations and conservative request budget must match the durable ledger");
  if ([...catalogs.values()].some(({ evidence }) => evidence.schema_version === "retail-price-evidence-v1") && typeof estimate.data_source === "string" && !estimate.data_source.includes("direct fallback"))
    errors.push("Direct pricing evidence must identify direct fallback in data_source");
}
function validateRateQuote(quote, options = {}) {
  const errors = [];
  const snapshots = options.snapshots ?? [];
  if (!quote || typeof quote !== "object" || Array.isArray(quote))
    return { ok: false, errors: ["Rate quote must be an object"] };
  if (quote?.schema_version !== "retail-rate-quote-v1" || quote.purpose !== "rate-quote" || !["COMPLETE", "FAILED"].includes(quote.status))
    errors.push("Invalid rate-quote contract");
  if (["monthly_total", "yearly_total", "manifest_writeback"].some((key) => Object.hasOwn(quote ?? {}, key)))
    errors.push("Rate quote cannot carry monthly totals or manifest writeback");
  if (!Array.isArray(quote?.resources) || !Array.isArray(quote?.unresolved_items))
    errors.push("Quote resources/unresolved_items required");
  if (quote?.resources?.some((resource) => Object.hasOwn(resource, "monthly_cost")))
    errors.push("Rate quote resources cannot contain monthly costs");
  if (![quote?.mcp_calls_used, quote?.direct_api_calls_used ?? 0].every(
    (count) => Number.isInteger(count) && count >= 0
  ) || (quote?.mcp_calls_used ?? 0) + (quote?.direct_api_calls_used ?? 0) > maxRequestsFor(quote))
    errors.push("Invalid rate-quote shared request accounting");
  if (!/^[A-Z]{3}$/.test(quote.currency ?? "") || !ALLOWED_DATA_SOURCES.has(quote.data_source))
    errors.push("Quote currency and explicit supported data_source are required");
  if (quote?.status === "COMPLETE") {
    if (quote.unresolved_items?.length) errors.push("COMPLETE quote has unresolved inputs");
    currentTimestamp(quote.queried_at, options, "queried_at", errors);
    try {
      validateLinkedPricing(quote, { cwd: process.cwd(), ...options, snapshots }, errors, true);
    } catch (error) {
      errors.push(`Invalid linked quote evidence: ${error.message}`);
    }
  } else if (!quote?.unresolved_items?.length) errors.push("FAILED quote must identify unresolved items");
  try {
    assertSnapshots(snapshots);
  } catch (error) {
    errors.push(error.message);
  }
  return { ok: !errors.length, errors };
}
function validateEvidenceReferences(estimate, cwd) {
  const errors = [];
  const entries = estimate.retail_api_evidence;
  if (!Array.isArray(entries) || entries.length === 0) return errors;
  for (const [idx, entry] of entries.entries()) {
    const label = `retail_api_evidence[${idx}]`;
    if (!entry || typeof entry !== "object") {
      errors.push(`${label}: must be an object`);
      continue;
    }
    if (typeof entry.evidence_path !== "string" || !entry.evidence_path.trim()) {
      errors.push(`${label}: evidence_path is required`);
      continue;
    }
    if (!Array.isArray(entry.resource_names) || entry.resource_names.length === 0) {
      errors.push(`${label}: resource_names must be a non-empty array`);
    }
    if (!Array.isArray(entry.selected_meters) || entry.selected_meters.length === 0) {
      errors.push(`${label}: selected_meters must be a non-empty array`);
    }
    if (typeof entry.calculation !== "string" || !entry.calculation.trim()) {
      errors.push(`${label}: calculation is required`);
    }
    let evidenceFile = resolveWorkspacePath(entry.evidence_path, cwd);
    if (!fs6.existsSync(evidenceFile)) {
      const pdir = projectDirFromPath(evidenceFile);
      if (isLayoutV2(pdir)) evidenceFile = resolveProjectFile(pdir, entry.evidence_path);
    }
    if (!fs6.existsSync(evidenceFile)) {
      errors.push(`${label}: evidence file does not exist: ${entry.evidence_path}`);
      continue;
    }
    try {
      const payload = JSON.parse(fs6.readFileSync(evidenceFile, "utf8"));
      if (payload.schema_version !== "retail-price-evidence-v1" || !Array.isArray(payload.pages)) {
        errors.push(`${label}: invalid retail-price-evidence-v1 structure in ${entry.evidence_path}`);
        continue;
      }
      const catalogMeterIds = /* @__PURE__ */ new Set();
      for (const page of payload.pages) {
        const digest2 = createHash3("sha256").update(String(page.raw_response ?? "")).digest("hex");
        if (digest2 !== page.response_sha256) {
          errors.push(`${label}: SHA-256 mismatch in ${entry.evidence_path}`);
        }
        const parsedPage = JSON.parse(page.raw_response);
        for (const item of parsedPage.Items ?? []) {
          if (item.meterId) catalogMeterIds.add(item.meterId);
        }
      }
      for (const selected of entry.selected_meters ?? []) {
        if (!selected.meterId || !catalogMeterIds.has(selected.meterId)) {
          errors.push(`${label}: selected meterId '${selected.meterId}' not found in ${entry.evidence_path}`);
        }
      }
    } catch (error) {
      errors.push(`${label}: failed to parse evidence file ${entry.evidence_path}: ${error.message}`);
    }
  }
  return errors;
}
function validateEstimate(estimate, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const errors = [];
  const warnings = [];
  const snapshots = options.snapshots ?? [];
  if (!estimate || typeof estimate !== "object" || Array.isArray(estimate)) {
    return { ok: false, errors: ["Estimate must be a JSON object"], warnings };
  }
  if (estimate.schema_version === "retail-rate-quote-v1" || estimate.purpose === "rate-quote")
    return { ok: false, errors: ["Rate quote is not a monthly estimate"], warnings };
  if (!options.legacyAudit && !["cost-estimate-v2", "cost-estimate-v2.2"].includes(estimate.schema_version))
    errors.push(
      "Authoritative estimates require cost-estimate-v2 or cost-estimate-v2.2; use explicit legacy-audit for historical data"
    );
  if (!options.legacyAudit && estimate.purpose !== "monthly-estimate")
    errors.push("Authoritative monthly estimates require purpose monthly-estimate");
  for (const field of [
    "status",
    "project_name",
    "region",
    "currency",
    "resources",
    "optimization_notes",
    "savings_status",
    "savings_reason",
    "eligible_strategies",
    "data_source",
    "queried_at",
    "confidence",
    "unresolved_items",
    "mcp_calls_used",
    "budget_exceeded"
  ]) {
    if (!Object.hasOwn(estimate, field)) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  if (errors.length > 0) return { ok: false, errors, warnings };
  if (estimate.status !== "COMPLETE" && estimate.status !== "FAILED") {
    errors.push(`status must be 'COMPLETE' or 'FAILED' (never 'PARTIAL'); got '${estimate.status}'`);
  }
  if (!["High", "Medium", "Low"].includes(estimate.confidence)) {
    errors.push(`confidence must be 'High', 'Medium', or 'Low'; got '${estimate.confidence}'`);
  }
  if (estimate.status === "COMPLETE" && estimate.confidence === "Low") {
    errors.push("COMPLETE estimate must never have Low confidence");
  }
  if (!ALLOWED_DATA_SOURCES.has(estimate.data_source)) {
    errors.push(`Unsupported data_source: '${estimate.data_source}'`);
  }
  if (!/^[A-Z]{3}$/.test(estimate.currency ?? "")) {
    errors.push(`Invalid currency: '${estimate.currency}'`);
  }
  if (!Number.isFinite(Date.parse(estimate.queried_at))) {
    errors.push(`queried_at must be a valid ISO-8601 timestamp`);
  }
  if (!options.legacyAudit) currentTimestamp(estimate.queried_at, options, "queried_at", errors);
  const mcpCalls = estimate.mcp_calls_used;
  const directCalls = estimate.direct_api_calls_used ?? 0;
  const maxCeiling = maxRequestsFor(estimate);
  if (!Number.isInteger(mcpCalls) || mcpCalls < 0 || !Number.isInteger(directCalls) || directCalls < 0) {
    errors.push("mcp_calls_used and direct_api_calls_used must be nonnegative integers");
  } else if (mcpCalls + directCalls > maxCeiling) {
    errors.push(`Total requests (${mcpCalls} MCP + ${directCalls} direct) exceed ceiling of ${maxCeiling}`);
  }
  if (!Array.isArray(estimate.resources)) {
    errors.push("resources must be an array");
    return { ok: false, errors, warnings };
  }
  try {
    assessmentPricingContext(estimate, "resource_list", estimate.resources);
  } catch (error) {
    errors.push(error.message);
  }
  let hasUpperBound = false;
  for (const [idx, res] of estimate.resources.entries()) {
    const label = `resources[${idx}] (${res?.name ?? "unnamed"})`;
    if (!res || typeof res !== "object") {
      errors.push(`${label}: must be an object`);
      continue;
    }
    for (const req of ["name", "service_name", "sku", "region", "quantity", "notes"]) {
      if (res[req] === void 0 || res[req] === null || res[req] === "") {
        errors.push(`${label}: missing required field '${req}'`);
      }
    }
    if (!Number.isFinite(Number(res.quantity)) || Number(res.quantity) <= 0) {
      errors.push(`${label}: quantity must be a positive number`);
    }
    if (res.monthly_cost !== null && res.monthly_cost !== void 0) {
      if (!Number.isFinite(Number(res.monthly_cost)) || Number(res.monthly_cost) < 0) {
        errors.push(`${label}: monthly_cost must be a finite nonnegative number or null`);
      }
    } else if (estimate.status === "COMPLETE") {
      errors.push(`${label}: monthly_cost cannot be null when status is COMPLETE`);
    }
    if (res.estimate_kind === "upper_bound" || /\bupper[- ]bound\b/i.test(res.notes ?? "")) {
      hasUpperBound = true;
    }
    if (options.legacyAudit && /closest published (catalog )?meter/i.test(res.notes ?? "")) {
      warnings.push(`${label}: uses 'closest published meter' substitution assumption in notes`);
    }
  }
  if (hasUpperBound && estimate.confidence === "High") {
    errors.push("Estimate containing an upper-bound line cannot report High confidence");
  }
  const isCandidateMode = options.legacyAudit ? Array.isArray(estimate.decisions) && estimate.decisions.length > 0 : estimate.request_snapshot?.mode === "candidate_sets";
  if (estimate.status === "COMPLETE") {
    if (!options.legacyAudit) {
      try {
        validateLinkedPricing(estimate, { cwd, ...options, snapshots }, errors);
      } catch (error) {
        errors.push(`Invalid linked estimate evidence: ${error.message}`);
      }
    }
    if (!Array.isArray(estimate.unresolved_items) || estimate.unresolved_items.length > 0) {
      errors.push("COMPLETE estimate must have an empty unresolved_items[] array");
    }
    if (estimate.budget_exceeded === true) {
      errors.push("COMPLETE estimate cannot have budget_exceeded = true");
    }
    if (isCandidateMode) {
      if (!options.legacyAudit) {
        const requested = /* @__PURE__ */ new Map();
        for (const line of estimate.request_snapshot?.lines ?? []) {
          if (!requested.has(line.decision_id)) requested.set(line.decision_id, []);
          requested.get(line.decision_id).push(line.name);
        }
        const decisions = estimate.decisions ?? [];
        if (!Array.isArray(decisions) || decisions.length !== requested.size || decisions.some(
          (decision) => !decision || !Array.isArray(decision.candidates) || decision.candidates.some((candidate) => !candidate || typeof candidate.label !== "string")
        ) || new Set(decisions.map((decision) => decision.decision_id)).size !== requested.size)
          errors.push("Candidate decisions must exactly cover every requested decision");
        else
          for (const decision of decisions) {
            const names = requested.get(decision.decision_id);
            const labels = decision.candidates?.map((candidate) => candidate.label) ?? [];
            if (!names || stableJson([...names].sort()) !== stableJson([...labels].sort()) || new Set(labels).size !== labels.length)
              errors.push(`decisions[${decision.decision_id}]: exact requested candidate coverage is required`);
          }
      }
      if (Number(estimate.monthly_total) !== 0 || Number(estimate.yearly_total) !== 0) {
        errors.push("candidate_sets mode must report monthly_total = 0 and yearly_total = 0");
      }
      for (const decision of Array.isArray(estimate.decisions) ? estimate.decisions : []) {
        const candidates = Array.isArray(decision?.candidates) ? decision.candidates : [];
        if (!decision || !Array.isArray(decision.candidates)) {
          errors.push("Each decision requires a candidates array");
          continue;
        }
        if (candidates.some((candidate) => !candidate || typeof candidate.label !== "string")) {
          errors.push("Each candidate requires an explicit label");
          continue;
        }
        if (!options.legacyAudit) {
          for (const candidate of candidates) {
            const resource = estimate.resources.find(
              (line) => line.name === candidate.label && line.decision_id === decision.decision_id
            );
            if (!resource || candidate.monthly_cost !== resource.monthly_cost)
              errors.push(`decisions[${decision.decision_id}]: candidate cost lacks verified resource coverage`);
          }
        }
        const completeCandidates = candidates.filter(
          (c) => Number.isFinite(Number(c.monthly_cost)) && c.estimate_kind !== "upper_bound"
        );
        if (completeCandidates.length === 0) {
          errors.push(
            `decisions[${decision.decision_id}]: COMPLETE candidate_sets decision requires resolved candidates`
          );
          continue;
        }
        const sorted = [...completeCandidates].sort((a, b) => {
          const diff = Number(a.monthly_cost) - Number(b.monthly_cost);
          if (Math.abs(diff) > 1e-6) return diff;
          return String(a.label).localeCompare(String(b.label));
        });
        if (decision.winner_label !== sorted[0].label) {
          errors.push(
            `decisions[${decision.decision_id}]: winner_label '${decision.winner_label}' does not match lowest complete candidate '${sorted[0].label}'`
          );
        }
      }
    } else {
      if (!options.legacyAudit && estimate.decisions?.length)
        errors.push("Non-candidate requests cannot publish candidate decisions");
      const sum = round6(estimate.resources.reduce((acc, r) => acc + Number(r.monthly_cost ?? 0), 0));
      const monthly = Number(estimate.monthly_total);
      const yearly = Number(estimate.yearly_total);
      if (!Number.isFinite(monthly) || Math.abs(sum - monthly) > 1e-5) {
        errors.push(`monthly_total (${estimate.monthly_total}) does not equal sum of resources (${sum})`);
      }
      if (!Number.isFinite(yearly) || Math.abs(yearly - monthly * 12) > 1e-4) {
        errors.push(
          `yearly_total (${estimate.yearly_total}) does not equal monthly_total * 12 (${round6(monthly * 12)})`
        );
      }
    }
  } else if (estimate.status === "FAILED") {
    if (!Array.isArray(estimate.unresolved_items) || estimate.unresolved_items.length === 0) {
      errors.push("FAILED estimate must list at least one entry in unresolved_items[]");
    }
    if (!options.legacyAudit && (estimate.monthly_total !== null || estimate.yearly_total !== null))
      errors.push("FAILED estimates cannot publish success-shaped totals; monthly_total/yearly_total must be null");
  }
  if (options.legacyAudit && Array.isArray(estimate.retail_api_evidence) && estimate.retail_api_evidence.length > 0) {
    if (!estimate.data_source.includes("direct fallback")) {
      errors.push("Estimate with retail_api_evidence[] must identify direct fallback in data_source");
    }
    if (options.verifyEvidenceFiles !== false) {
      errors.push(...validateEvidenceReferences(estimate, cwd));
    }
  }
  if (!options.legacyAudit) {
    try {
      assertSnapshots(snapshots);
    } catch (error) {
      errors.push(error.message);
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}
function matchManifestServiceId(resource, serviceIds) {
  if (resource.source_kind === "supplemental") return null;
  if (resource.manifest_service_id && serviceIds.has(resource.manifest_service_id)) {
    return resource.manifest_service_id;
  }
  const name = String(resource.name ?? "");
  if (serviceIds.has(name)) return name;
  for (const id of serviceIds) {
    if (name.startsWith(`${id} (`) || name.startsWith(`${id}-`)) {
      return id;
    }
  }
  return null;
}
function buildCompactSummary(estimate, outputPath, cwd = process.cwd()) {
  const relPath = outputPath.startsWith(`${cwd}${path6.sep}`) ? path6.relative(cwd, outputPath).replaceAll("\\", "/") : outputPath;
  if (estimate.purpose === "rate-quote")
    return [
      `RATE QUOTE ${estimate.status}`,
      `file_path: ${relPath}`,
      `status: ${estimate.status}`,
      `currency: ${estimate.currency}`,
      `resource_count: ${estimate.resources.length}`,
      `unresolved_items: ${estimate.unresolved_items.length}`
    ].join("\n");
  const lines = [
    `COST ESTIMATE ${estimate.status}`,
    `file_path: ${relPath}`,
    `status: ${estimate.status}`,
    `region: ${estimate.region}`,
    `currency: ${estimate.currency}`,
    `monthly_total: ${estimate.monthly_total}`,
    `yearly_total: ${estimate.yearly_total}`,
    `resource_count: ${estimate.resources.length}`,
    `unresolved_items: ${estimate.unresolved_items.length}`,
    `savings_status: ${estimate.savings_status}`,
    `confidence: ${estimate.confidence}`,
    `mcp_calls_used: ${estimate.mcp_calls_used}/${maxRequestsFor(estimate)}`,
    `budget_exceeded: ${Boolean(estimate.budget_exceeded)}`
  ];
  return lines.join("\n");
}
function publishEstimate(options = {}) {
  const resolvedOptions = { ...options };
  if (options.manifestPath) {
    let manifestPath = resolveWorkspacePath(options.manifestPath, options.cwd);
    if (!fs6.existsSync(manifestPath)) {
      const pdir = projectDirFromPath(manifestPath);
      if (isLayoutV2(pdir)) manifestPath = resolveContractPath(pdir, path6.basename(manifestPath));
    }
    resolvedOptions.manifestPath = manifestPath;
  }
  const targets = [resolvedOptions.outputPath, ...resolvedOptions.manifestPath ? [resolvedOptions.manifestPath] : []].map((target) => resolveWorkspacePath(target, options.cwd)).sort();
  const locks = [];
  try {
    for (const target of targets) {
      safePath(target);
      fs6.mkdirSync(path6.dirname(target), { recursive: true });
      const lock = `${target}.pricing-lock`;
      locks.push(acquirePricingLock(lock));
    }
    return publishLocked(resolvedOptions);
  } finally {
    for (const lock of locks.reverse()) releasePricingLock(lock);
  }
}
function recoverPublication(outputPath, draftPath, manifestPath, options) {
  const cwd = options.cwd ?? process.cwd();
  const journalPath = `${outputPath}.publication.json`;
  if (!fs6.existsSync(journalPath)) return null;
  const journal = JSON.parse(readSnapshot(journalPath).bytes);
  const allowed = new Set(manifestPath ? [manifestPath, path6.join(path6.dirname(manifestPath), "sku-manifest.md")] : []);
  if (journal.schema_version !== "pricing-publication-v1" || journal.output_path !== outputPath || !Array.isArray(journal.entries) || journal.entries.some((item) => !allowed.has(item.target)))
    throw new Error("Publication recovery scope differs; preserve the existing journal");
  if (fs6.existsSync(draftPath) && readSnapshot(draftPath).sha256 !== journal.draft_sha256)
    throw new Error("Publication recovery requires the unchanged original draft");
  if (fs6.existsSync(outputPath)) {
    const snapshot = readSnapshot(outputPath);
    if (snapshot.sha256 !== journal.output_sha256 || journal.entries.some((item) => readSnapshot(item.target).sha256 !== item.staged_sha256))
      throw new Error("Interrupted publication conflicts with current files; preserve journal");
    const estimate = JSON.parse(snapshot.bytes);
    const validation = validateEstimate(estimate, { ...options, cwd, legacyAudit: false });
    if (!validation.ok) throw new Error(`Interrupted publication evidence is invalid: ${validation.errors.join("; ")}`);
    fs6.unlinkSync(journalPath);
    return { estimate, summary: buildCompactSummary(estimate, outputPath, cwd) };
  }
  for (const item of journal.entries) {
    const current = fs6.existsSync(item.target) ? readSnapshot(item.target) : null;
    if (current?.sha256 === item.original_sha256 || !current && !item.original_sha256) continue;
    if (current?.sha256 !== item.staged_sha256)
      throw new Error("Interrupted publication target changed externally; preserve journal");
    if (item.original_sha256) {
      const bytes = Buffer.from(item.original_base64, "base64");
      if (sha256(bytes) !== item.original_sha256) throw new Error("Publication recovery backup hash mismatch");
      const rollback = `${item.target}.${randomUUID2()}.rollback`;
      writeExclusive(rollback, bytes);
      renameSyncAtomic(rollback, item.target);
    } else fs6.unlinkSync(item.target);
  }
  fs6.unlinkSync(journalPath);
  return null;
}
function publishLocked(options) {
  const cwd = options.cwd ?? process.cwd();
  const draftPath = resolveWorkspacePath(options.draftPath, cwd);
  const outputPath = resolveWorkspacePath(options.outputPath, cwd);
  let manifestPath = options.manifestPath ? resolveWorkspacePath(options.manifestPath, cwd) : null;
  if (manifestPath && !fs6.existsSync(manifestPath)) {
    const pdir = projectDirFromPath(manifestPath);
    if (isLayoutV2(pdir)) manifestPath = resolveContractPath(pdir, path6.basename(manifestPath));
  }
  const recovered = recoverPublication(outputPath, draftPath, manifestPath, options);
  if (recovered) return recovered;
  assertNotSymlink(draftPath, "draftPath");
  assertNotSymlink(outputPath, "outputPath");
  if (manifestPath) assertNotSymlink(manifestPath, "manifestPath");
  if (!fs6.existsSync(draftPath)) {
    throw new Error(`Draft file does not exist: ${draftPath}`);
  }
  if (fs6.existsSync(outputPath)) {
    const err = new Error(
      `refuse_on_exists: ${outputPath} already exists; preserve evidence and select a new publication path`
    );
    err.code = "REFUSE_ON_EXISTS";
    throw err;
  }
  const draftSnapshot = readSnapshot(draftPath);
  const estimate = JSON.parse(draftSnapshot.bytes);
  const snapshots = [draftSnapshot];
  if (estimate.purpose === "rate-quote") {
    if (manifestPath) throw new Error("Rate quote cannot write a manifest");
    const validation2 = validateRateQuote(estimate, { ...options, cwd, snapshots });
    if (!validation2.ok) throw new Error(`Rate quote validation failed: ${validation2.errors.join("; ")}`);
    assertSnapshots(snapshots);
    writeExclusive(outputPath, `${JSON.stringify(estimate, null, 2)}
`);
    if (readSnapshot(draftPath).sha256 === draftSnapshot.sha256) fs6.unlinkSync(draftPath);
    return { estimate, summary: buildCompactSummary(estimate, outputPath, cwd) };
  }
  const calcErrors = [];
  if (Array.isArray(estimate.resources)) {
    for (const [rIdx, res] of estimate.resources.entries()) {
      const label = res?.name ?? `resources[${rIdx}]`;
      if (!res || typeof res !== "object") {
        calcErrors.push(`${label}: resource entry must be an object`);
        continue;
      }
      if (Array.isArray(res.components) || res.unit_of_measure || res.tier_bands) {
        res.calculation_basis = structuredClone(res);
        if (Array.isArray(res.components) && res.components.length > 0) {
          let lineTotal = 0;
          let lineFailed = false;
          for (const [cIdx, comp] of res.components.entries()) {
            try {
              lineTotal += computeComponentCost(comp, res.quantity ?? 1);
            } catch (err) {
              lineFailed = true;
              calcErrors.push(`${label}.components[${cIdx}]: ${err.message}`);
            }
          }
          if (!lineFailed) res.monthly_cost = round6(lineTotal);
        } else {
          try {
            res.monthly_cost = calculateLineCost(res);
          } catch (err) {
            calcErrors.push(`${label}: ${err.message}`);
          }
        }
        delete res.components;
        delete res.unit_of_measure;
        delete res.tier_bands;
      } else if (res.monthly_cost !== null && res.monthly_cost !== void 0) {
        res.monthly_cost = round6(res.monthly_cost);
      }
    }
  }
  const validResources = Array.isArray(estimate.resources) ? estimate.resources.filter((r) => r && typeof r === "object") : [];
  const isCandidateMode = estimate.request_snapshot?.mode === "candidate_sets";
  if (isCandidateMode) {
    estimate.monthly_total = 0;
    estimate.yearly_total = 0;
  } else if (estimate.status === "COMPLETE") {
    const sum = round6(validResources.reduce((acc, r) => acc + Number(r.monthly_cost ?? 0), 0));
    estimate.monthly_total = sum;
    estimate.yearly_total = round6(sum * 12);
  } else {
    estimate.monthly_total = null;
    estimate.yearly_total = null;
  }
  let manifest = null;
  let manifestSnapshot = null;
  if (manifestPath && estimate.status === "COMPLETE" && calcErrors.length === 0) {
    if (estimate.currency !== "USD") throw new Error("USD manifest writeback requires USD evidence");
    manifestSnapshot = readSnapshot(manifestPath);
    snapshots.push(manifestSnapshot);
    manifest = JSON.parse(manifestSnapshot.bytes);
    const serviceIds = new Set((manifest.services ?? []).map((s) => s.id));
    const totalsByService = /* @__PURE__ */ new Map();
    for (const res of validResources) {
      const matchedId = matchManifestServiceId(res, serviceIds);
      if (!matchedId) continue;
      totalsByService.set(matchedId, round6((totalsByService.get(matchedId) ?? 0) + Number(res.monthly_cost)));
    }
    estimate.manifest_writeback = [...totalsByService.entries()].map(([id, cost]) => ({
      id,
      cost_estimate_monthly_usd: cost,
      cost_estimated_at: estimate.queried_at
    }));
  }
  const validation = validateEstimate(estimate, { ...options, cwd, snapshots, legacyAudit: false });
  const combinedErrors = [...calcErrors, ...validation.ok ? [] : validation.errors];
  if (combinedErrors.length > 0) {
    throw new Error(`Estimate validation failed: ${combinedErrors.join("; ")}`);
  }
  const staged = [];
  const committed = [];
  const journalPath = `${outputPath}.publication.json`;
  let ownsJournal = false;
  let outputCommitted = false;
  const stage = (target, bytes, original = null) => {
    const filename = `${target}.${randomUUID2()}.pending`;
    writeExclusive(filename, bytes);
    const item = { target, filename, bytes, original };
    staged.push(item);
    return item;
  };
  try {
    if (manifest && Array.isArray(estimate.manifest_writeback) && options.manifestWriteback !== false) {
      const writebackMap = new Map(estimate.manifest_writeback.map((w) => [w.id, w]));
      for (const service of manifest.services ?? []) {
        const wb = writebackMap.get(service.id);
        if (wb) {
          service.cost_estimate_monthly_usd = wb.cost_estimate_monthly_usd;
          service.cost_estimated_at = wb.cost_estimated_at;
        }
      }
      const manifestStage = stage(manifestPath, `${JSON.stringify(manifest, null, 2)}
`, manifestSnapshot);
      if (options.renderMarkdown === true) {
        const manifestMdPath = path6.join(path6.dirname(manifestPath), "sku-manifest.md");
        {
          safePath(manifestMdPath);
          const originalMd = fs6.existsSync(manifestMdPath) ? readSnapshot(manifestMdPath) : null;
          if (originalMd) snapshots.push(originalMd);
          const markdownStage = `${manifestMdPath}.${randomUUID2()}.pending`;
          try {
            const renderedText = renderManifest(manifest);
            selfValidate(manifest, renderedText);
            fs6.writeFileSync(markdownStage, renderedText, "utf8");
          } catch (err) {
            if (fs6.existsSync(markdownStage)) fs6.unlinkSync(markdownStage);
            throw new Error(`Manifest Markdown render failed; publication not committed (${err.message})`);
          }
          staged.push({
            target: manifestMdPath,
            filename: markdownStage,
            bytes: readSnapshot(markdownStage).bytes,
            original: originalMd
          });
        }
      }
    }
    assertSnapshots(snapshots);
    const outputBytes = `${JSON.stringify(estimate, null, 2)}
`;
    writeExclusive(
      journalPath,
      `${JSON.stringify(
        {
          schema_version: "pricing-publication-v1",
          output_path: outputPath,
          output_sha256: sha256(outputBytes),
          draft_sha256: draftSnapshot.sha256,
          entries: staged.map((item) => ({
            target: item.target,
            staged_sha256: sha256(item.bytes),
            original_sha256: item.original?.sha256 ?? null,
            original_base64: item.original?.bytes.toString("base64") ?? null
          }))
        },
        null,
        2
      )}
`
    );
    ownsJournal = true;
    for (const item of staged) {
      if (item.original) {
        assertSnapshots([item.original]);
        renameSyncAtomic(item.filename, item.target);
      } else {
        fs6.linkSync(item.filename, item.target);
        fs6.unlinkSync(item.filename);
      }
      committed.push(item);
    }
    assertSnapshots(snapshots.filter((snapshot) => !committed.some((item) => item.target === snapshot.path)));
    writeExclusive(outputPath, outputBytes);
    outputCommitted = true;
    if (readSnapshot(draftPath).sha256 === draftSnapshot.sha256) fs6.unlinkSync(draftPath);
    fs6.unlinkSync(journalPath);
    ownsJournal = false;
  } catch (error) {
    if (outputCommitted) throw error;
    for (const item of committed.reverse()) {
      if (readSnapshot(item.target).sha256 !== sha256(item.bytes)) continue;
      if (item.original) {
        const rollback = `${item.target}.${randomUUID2()}.rollback`;
        writeExclusive(rollback, item.original.bytes);
        renameSyncAtomic(rollback, item.target);
      } else fs6.unlinkSync(item.target);
    }
    if (ownsJournal && !fs6.existsSync(outputPath)) fs6.unlinkSync(journalPath);
    throw error;
  } finally {
    for (const item of staged) if (fs6.existsSync(item.filename)) fs6.unlinkSync(item.filename);
  }
  const summary = buildCompactSummary(estimate, outputPath, cwd);
  return { estimate, summary };
}
function calculateScenarios(estimate, scenarios, options = {}) {
  const { cwd = process.cwd(), now = /* @__PURE__ */ new Date(), ttlDays = 30 } = options;
  const validation = validateEstimate(estimate, {
    ...options,
    cwd,
    verifyEvidenceFiles: true,
    now,
    ttlDays,
    legacyAudit: false
  });
  if (!validation.ok || estimate.status !== "COMPLETE")
    throw new Error(`Current complete evidence required: ${validation.errors.join("; ")}`);
  const queried = Date.parse(estimate.queried_at);
  const age = now.getTime() - queried;
  if (!Number.isFinite(queried) || !Number.isInteger(ttlDays) || ttlDays <= 0 || age < 0 || age > ttlDays * 864e5)
    throw new Error("Scenario meter evidence is stale or future-dated");
  if (!scenarios || typeof scenarios !== "object" || Array.isArray(scenarios) || !Object.keys(scenarios).length)
    throw new Error("Named scenario overrides are required");
  const names = new Set(estimate.resources.map((resource) => resource.name));
  if (names.size !== estimate.resources.length) throw new Error("Scenario resource names must be unique");
  const isV22 = estimate.schema_version === "cost-estimate-v2.2";
  const allowedOverrideKeys = isV22 ? ["quantity", "usage_amount", "hours_per_month", "dimensions", "month1_factor"] : ["quantity", "usage_amount"];
  const results = {};
  for (const [scenario, overrides] of Object.entries(scenarios)) {
    if (!overrides || typeof overrides !== "object" || Array.isArray(overrides))
      throw new Error(`Invalid scenario ${scenario}`);
    if (Object.keys(overrides).some((name) => !names.has(name))) throw new Error("Scenario names an unpriced resource");
    const resources = estimate.resources.map((resource) => {
      const override = overrides[resource.name] ?? {};
      if (Object.keys(override).some((key) => !allowedOverrideKeys.includes(key)))
        throw new Error("Scenario cannot change SKU, meter, price, region or commitment");
      const basis = resource.calculation_basis;
      if (!basis && Object.keys(override).length)
        throw new Error("Scenario recalculation requires retained meter calculation inputs");
      if (basis && (["name", "service_name", "sku", "region", "quantity"].some((key) => basis[key] !== resource[key]) || calculateLineCost(basis) !== resource.monthly_cost))
        throw new Error("Retained calculation basis differs from the verified resource");
      if (!Object.keys(override).length) return { name: resource.name, monthly_cost: resource.monthly_cost };
      const reqLine = estimate.request_snapshot?.lines?.find((l) => l.name === resource.name);
      const isReservedLine = reqLine?.commitment?.type === "reservation" || Boolean(basis?.reservation_term) || Boolean(basis?.components?.some((c) => Boolean(c?.reservation_term)));
      if (isReservedLine && (override.quantity !== void 0 && override.quantity < resource.quantity || override.hours_per_month !== void 0 || override.usage_amount !== void 0)) {
        throw new Error(
          "Prepaid Reservation commitment remains payable; model a separate purchase scenario instead of deallocating reserved lines"
        );
      }
      const line = structuredClone(basis);
      if (override.quantity !== void 0 && line.components?.some((component) => Object.hasOwn(component, "quantity")))
        throw new Error("Component-specific quantities require an explicit pricing request");
      let month1Factor = 1;
      for (const key of Object.keys(override)) {
        if (key === "dimensions") {
          if (!override.dimensions || typeof override.dimensions !== "object" || Array.isArray(override.dimensions))
            throw new Error("Scenario dimensions must be a map of dimension -> finite nonnegative number");
          if (!Array.isArray(line.components))
            throw new Error("Dimension overrides require componentized calculation_basis");
          for (const [dim, val] of Object.entries(override.dimensions)) {
            if (typeof val !== "number" || !Number.isFinite(val) || val < 0)
              throw new Error("Scenario dimension values must be explicit finite nonnegative numbers");
            const matched = line.components.filter((c) => c.usage_dimension === dim);
            if (!matched.length) throw new Error(`Scenario dimension '${dim}' does not match any component`);
            for (const comp of matched) comp.usage_amount = val;
          }
          continue;
        }
        if (key === "month1_factor") {
          const factor = override.month1_factor;
          if (typeof factor !== "number" || !Number.isFinite(factor) || factor < 0 || factor > 1)
            throw new Error("Scenario month1_factor must be between 0 and 1");
          month1Factor = factor;
          continue;
        }
        if (typeof override[key] !== "number" || !Number.isFinite(override[key]) || override[key] < 0 || !isV22 && key === "quantity" && override[key] === 0)
          throw new Error("Scenario quantity/usage must be explicit finite nonnegative numbers");
        if (key === "hours_per_month") {
          if (Array.isArray(line.components)) {
            for (const comp of line.components) {
              comp.hours_per_month = override[key];
              if (comp.unit_conversion?.usage_unit === "hours") comp.usage_amount = override[key];
            }
          } else {
            line.hours_per_month = override[key];
            if (line.unit_conversion?.usage_unit === "hours") line.usage_amount = override[key];
          }
        } else if (key === "usage_amount" && Array.isArray(line.components)) {
          if (line.components.length !== 1)
            throw new Error("Multi-meter usage requires a new explicit pricing request");
          line.components[0].usage_amount = override[key];
        } else line[key] = override[key];
      }
      const monthly2 = round6(calculateLineCost(line, { allowZeroQuantity: isV22 }) * month1Factor);
      if (!Number.isFinite(monthly2)) throw new Error("Scenario calculation is unresolved");
      return { name: resource.name, monthly_cost: monthly2 };
    });
    const monthly = round6(resources.reduce((sum, resource) => sum + resource.monthly_cost, 0));
    results[scenario] = { resources, monthly_total: monthly, yearly_total: round6(monthly * 12) };
  }
  const baselineName = options.baselineScenario;
  if (baselineName && results[baselineName]) {
    const baseMonthly = results[baselineName].monthly_total;
    for (const [scenario, entry] of Object.entries(results)) {
      if (scenario === baselineName) continue;
      entry.savings_vs_baseline = round6(baseMonthly - entry.monthly_total);
      entry.savings_pct = baseMonthly > 0 ? round6((baseMonthly - entry.monthly_total) / baseMonthly * 100) : 0;
    }
  }
  return {
    status: "COMPARISON_ONLY",
    currency: estimate.currency,
    queried_at: estimate.queried_at,
    source_digest: createHash3("sha256").update(JSON.stringify(estimate)).digest("hex"),
    mcp_calls_used: 0,
    direct_api_calls_used: 0,
    scenarios: results
  };
}
function assertQueryAppliesToPreflight(preflight, query) {
  const expectedServices = [...new Set(preflight.normalized.lines.map((line) => normalizeQueryGroupService(line.service_name)))];
  if (!query || typeof query !== "object" || !String(query.serviceName ?? "").trim()) {
    throw new Error(
      `Query must apply to the preflight request: missing canonical 'serviceName' (expected canonical keys: serviceName, armRegionName, currencyCode, priceType; preflight services: ${expectedServices.join(", ")})`
    );
  }
  const queryGroup = normalizeQueryGroupService(query.serviceName);
  const serviceMatches = preflight.normalized.lines.filter((line) => {
    const lineGroup = normalizeQueryGroupService(line.service_name);
    return lineGroup === queryGroup || queryGroup === "Virtual Network" && lineGroup === "NAT Gateway" || queryGroup === "Bandwidth" && hasEgressUsage(line);
  });
  if (serviceMatches.length === 0) {
    throw new Error(
      `Query must apply to the preflight request: serviceName '${query.serviceName}' (group '${queryGroup}') does not match any preflight line (expected one of: ${expectedServices.join(", ")})`
    );
  }
  const regionMatches = serviceMatches.filter(
    (line) => !query.armRegionName || query.armRegionName === (line.billing_region ?? line.region) || query.armRegionName === "Global"
  );
  if (regionMatches.length === 0) {
    const expectedRegions = [...new Set(serviceMatches.map((line) => line.billing_region ?? line.region))];
    throw new Error(
      `Query must apply to the preflight request: armRegionName '${query.armRegionName}' does not match preflight regions (${expectedRegions.join(", ")}) for '${query.serviceName}'`
    );
  }
  const matchingLines = regionMatches.filter((line) => {
    const lineGroup = normalizeQueryGroupService(line.service_name);
    if (query.armSkuName && lineGroup === queryGroup) {
      return query.armSkuName === line.sku || skuMatchesNative(line.sku, { skuName: query.armSkuName, armSkuName: query.armSkuName }, query.serviceName);
    }
    return true;
  });
  if (matchingLines.length === 0) {
    const expectedSkus = [...new Set(regionMatches.map((line) => line.sku))];
    throw new Error(
      `Query must apply to the preflight request: armSkuName '${query.armSkuName}' does not match preflight SKUs (${expectedSkus.join(", ")}) for '${query.serviceName}'`
    );
  }
  if (query.currencyCode !== preflight.normalized.currency) {
    throw new Error(
      `Query must apply to the preflight request: currencyCode '${query.currencyCode ?? ""}' does not match preflight currency '${preflight.normalized.currency}' (use canonical key 'currencyCode')`
    );
  }
  const expectedPriceTypes = new Set(
    matchingLines.map((line) => line.commitment?.type === "reservation" ? "Reservation" : "Consumption")
  );
  if (!["Consumption", "Reservation"].includes(query.priceType) || !expectedPriceTypes.has(query.priceType)) {
    throw new Error(
      `Query must apply to the preflight request: priceType '${query.priceType ?? ""}' is not allowed for '${query.serviceName}' (expected canonical 'priceType': ${[...expectedPriceTypes].join(" or ")})`
    );
  }
}
function executePricingQueryLifecycle({
  mode,
  requestPath,
  queryPath,
  outputPath,
  callId,
  retryOf = void 0,
  nativeCallId = void 0,
  responsePath = void 0,
  eventsDir = void 0,
  cwd = process.cwd()
}) {
  if (!["reserve-query", "issue-query", "capture-response"].includes(mode)) {
    throw new Error(`Unsupported pricing query lifecycle mode: ${mode}`);
  }
  if (!requestPath || !queryPath || !outputPath || !callId) {
    throw new Error("Capture lifecycle requires --request --query --output --call-id");
  }
  const resolvedRequest = resolveWorkspacePath(requestPath, cwd);
  const resolvedQuery = resolveWorkspacePath(queryPath, cwd);
  const output = resolveWorkspacePath(outputPath, cwd);
  const raw = JSON.parse(readSnapshot(resolvedRequest, void 0, cwd).bytes);
  const preflight = validateCostRequest(raw, { cwd });
  if (!preflight.ok) throw new Error(`Preflight failed: ${preflight.unresolved_items.join("; ")}`);
  const query = JSON.parse(readSnapshot(resolvedQuery, void 0, cwd).bytes);
  if (path6.dirname(output) !== path6.dirname(preflight.normalized.output_path))
    throw new Error("Output must share request evidence directory");
  assertQueryAppliesToPreflight(preflight, query);
  const binding = bindCostRequest(raw, { requestPath: resolvedRequest, cwd });
  const reservation = reserveQuery({
    output,
    query,
    call_id: callId,
    request_binding_path: binding.request_binding_path,
    retry_of: retryOf,
    remaining_requests: preflight.normalized.remaining_requests,
    cwd
  });
  if (mode === "reserve-query") return reservation;
  if (mode === "issue-query") {
    return updateAttempt(output, callId, { state: "issued", issued_at: (/* @__PURE__ */ new Date()).toISOString() });
  }
  if (eventsDir) {
    return captureMcpResponseFromEvents({
      output,
      query,
      call_id: callId,
      events_dir: eventsDir,
      native_call_id: nativeCallId ?? null,
      cwd
    });
  }
  if (!responsePath)
    throw new Error("capture-response requires --response actual-response-file or --events-dir events-dir");
  if (!nativeCallId)
    throw new Error("capture-response requires --native-call-id from the actual native invocation");
  return captureMcpResponse({
    output,
    query,
    call_id: callId,
    native_call_id: nativeCallId,
    response_path: resolveWorkspacePath(responsePath, cwd),
    cwd
  });
}
async function main3(argv = process.argv.slice(2)) {
  try {
    const subcommand = argv[0] && !argv[0].startsWith("--") ? argv[0] : null;
    const rawArgs = subcommand ? argv.slice(1) : argv;
    const { values } = parseArgs3({
      args: rawArgs,
      options: {
        preflight: { type: "boolean" },
        publish: { type: "boolean" },
        validate: { type: "boolean" },
        "legacy-audit": { type: "boolean" },
        input: { type: "string" },
        request: { type: "string" },
        draft: { type: "string" },
        output: { type: "string" },
        manifest: { type: "string" },
        query: { type: "string" },
        response: { type: "string" },
        "call-id": { type: "string" },
        "native-call-id": { type: "string" },
        "events-dir": { type: "string" },
        "original-request": { type: "string" },
        "retry-of": { type: "string" },
        overwrite: { type: "boolean" },
        "render-markdown": { type: "boolean" },
        help: { type: "boolean" }
      }
    });
    const mode = subcommand ?? (values.preflight ? "preflight" : values.publish ? "publish" : values.validate ? "validate" : "help");
    if (values.help || mode === "help") {
      console.log(
        "Usage:\n  node tools/scripts/cost-estimate.mjs preflight --request REQUEST.json\n  node tools/scripts/cost-estimate.mjs publish --draft DRAFT.json.tmp --output OUTPUT.json --request ORIGINAL_REQUEST.json [--manifest sku-manifest.json] [--render-markdown]\n  node tools/scripts/cost-estimate.mjs validate --input OUTPUT.json --request ORIGINAL_REQUEST.json\n  node tools/scripts/cost-estimate.mjs validate --input HISTORICAL.json --legacy-audit\n  node tools/scripts/cost-estimate.mjs validate-quote --input QUOTE.json --request ORIGINAL_REQUEST.json\n  node tools/scripts/cost-estimate.mjs scenarios --input ESTIMATE.json --request SCENARIOS.json --original-request ORIGINAL_REQUEST.json\n  node tools/scripts/cost-estimate.mjs reserve-query|issue-query|capture-response --request REQUEST.json --query QUERY.json --output OUTPUT.json --call-id RESERVATION_ID [--response ACTUAL_RESPONSE_FILE --native-call-id ACTUAL_NATIVE_ID | --events-dir EVENTS_DIR [--native-call-id ACTUAL_NATIVE_ID]] [--retry-of PRIOR_ID]"
      );
      return 0;
    }
    if (mode === "validate-quote") {
      if (!values.input) throw new Error("validate-quote requires --input");
      const quote = JSON.parse(readSnapshot(resolveWorkspacePath(values.input)).bytes);
      const result = validateRateQuote(quote, { requestPath: values.request });
      console.log(JSON.stringify(result, null, 2));
      return result.ok ? 0 : 1;
    }
    if (["reserve-query", "issue-query", "capture-response"].includes(mode)) {
      const result = executePricingQueryLifecycle({
        mode,
        requestPath: values.request,
        queryPath: values.query,
        outputPath: values.output,
        callId: values["call-id"],
        retryOf: values["retry-of"],
        nativeCallId: values["native-call-id"],
        responsePath: values.response,
        eventsDir: values["events-dir"],
        cwd: process.cwd()
      });
      console.log(JSON.stringify(result, null, 2));
      return result.status === "FAILED" ? 1 : 0;
    }
    if (mode === "scenarios") {
      if (!values.input || !values.request)
        throw new Error("scenarios requires --input estimate.json --request scenarios.json");
      const estimate = JSON.parse(fs6.readFileSync(resolveWorkspacePath(values.input), "utf8"));
      const scenarios = JSON.parse(fs6.readFileSync(resolveWorkspacePath(values.request), "utf8"));
      console.log(
        JSON.stringify(calculateScenarios(estimate, scenarios, { requestPath: values["original-request"] }), null, 2)
      );
      return 0;
    }
    if (mode === "preflight") {
      const reqArg = values.request ?? values.input;
      if (!reqArg) throw new Error("--request (or --input) is required for preflight");
      const reqPath = resolveWorkspacePath(reqArg);
      const raw = JSON.parse(fs6.readFileSync(reqPath, "utf8"));
      const res = validateCostRequest(raw);
      const binding = res.ok ? bindCostRequest(raw, { requestPath: reqPath }) : null;
      console.log(
        JSON.stringify(
          {
            status: res.ok ? "PREFLIGHT_OK" : "PREFLIGHT_FAILED",
            mode: res.normalized?.mode ?? null,
            purpose: res.normalized?.purpose ?? null,
            request_snapshot: res.normalized ? pricingRequestSnapshot(res.normalized) : null,
            request_sha256: res.normalized ? digestObject(pricingRequestSnapshot(res.normalized)) : null,
            request_binding_path: binding?.request_binding_path ?? null,
            request_binding_sha256: binding?.request_binding_sha256 ?? null,
            line_count: res.normalized?.lines.length ?? 0,
            estimated_query_groups: res.normalized?.estimated_query_groups ?? 0,
            unresolved_items: res.unresolved_items
          },
          null,
          2
        )
      );
      return res.ok ? 0 : 1;
    }
    if (mode === "validate") {
      if (!values.input) throw new Error("--input is required for validate");
      const target = resolveWorkspacePath(values.input);
      const est = JSON.parse(fs6.readFileSync(target, "utf8"));
      const res = validateEstimate(est, { legacyAudit: Boolean(values["legacy-audit"]), requestPath: values.request });
      console.log(JSON.stringify({ ok: res.ok, errors: res.errors, warnings: res.warnings }, null, 2));
      return res.ok ? 0 : 1;
    }
    if (mode === "publish") {
      if (!values.draft || !values.output) {
        throw new Error("--draft and --output are required for publish");
      }
      const { summary } = publishEstimate({
        draftPath: values.draft,
        outputPath: values.output,
        manifestPath: values.manifest ?? null,
        overwrite: Boolean(values.overwrite),
        renderMarkdown: Boolean(values["render-markdown"]),
        requestPath: values.request
      });
      console.log(summary);
      return 0;
    }
    throw new Error(`Unknown subcommand: ${mode}`);
  } catch (error) {
    console.error(`Cost estimate helper FAILED: ${error.message}`);
    return 1;
  }
}
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path6.basename(process.argv[1]) === "cost-estimate.mjs" && path6.resolve(process.argv[1]) === fileURLToPath5(import.meta.url)) {
  process.exit(await main3());
}

// tools/scripts/assessment-cost.mjs
var SCHEMA = loadSchema("assessment-cost.schema.json");
var AJV = createAjv().addSchema(SCHEMA);
var DAY = 864e5;
var API_VERSION = "2023-11-01";
var SCOPE = /^\/subscriptions\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}(?:\/resourceGroups\/[a-z0-9_().-]{1,90})?$/i;
var DATE_COLUMNS = /* @__PURE__ */ new Set(["UsageDate", "Date", "BillingMonth"]);
var CURRENCIES = new Set(Intl.supportedValuesOf("currency"));
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function errorMessage(error) {
  return error instanceof SyntaxError ? "Invalid JSON input or saved evidence" : error.message;
}
function checkShape(value, definition) {
  const validate = AJV.getSchema(definition ? `${SCHEMA.$id}#/$defs/${definition}` : SCHEMA.$id);
  assert(validate(value), (validate.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}`).join("; "));
}
function timestamp(value) {
  assert(
    typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(value),
    "Explicit ISO timestamp with timezone required"
  );
  const parsed = Date.parse(value);
  const day = value.slice(0, 10);
  assert(
    Number.isFinite(parsed) && Number(value.slice(11, 13)) <= 23 && Number(value.slice(14, 16)) <= 59 && Number(value.slice(17, 19)) <= 59 && (/* @__PURE__ */ new Date(`${day}T00:00:00Z`)).toISOString().slice(0, 10) === day,
    "Invalid calendar timestamp"
  );
  return parsed;
}
function iso(value) {
  return new Date(value).toISOString();
}
function monthStart(year, month) {
  const date = /* @__PURE__ */ new Date(0);
  date.setUTCFullYear(year, month, 1);
  return date.getTime();
}
function deriveReportingWindows(asOf, { includePriorMtd = false } = {}) {
  const now = timestamp(asOf);
  const date = new Date(now);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const start = monthStart(year, month);
  const previous = monthStart(year, month - 1);
  const period = (id, kind, from, to) => ({ id, kind, from: iso(from), to: iso(to) });
  const periods = [
    period("previous_month", "closed_month", previous, start - 1),
    period("preceding_month", "closed_month", monthStart(year, month - 2), previous - 1),
    period("month_to_date", "month_to_date", start, now),
    period("current_month_forecast", "forecast", start, monthStart(year, month + 1) - 1)
  ];
  if (includePriorMtd) {
    periods.push(period("prior_month_to_date", "month_to_date", previous, Math.min(previous + now - start, start - 1)));
  }
  return periods;
}
function validateScopes(scopes, { allowEmpty = false } = {}) {
  assert(
    Array.isArray(scopes) && scopes.length <= 10 && (allowEmpty || scopes.length > 0),
    "Supply one to ten exact approved scopes"
  );
  const seen = [];
  for (const scope of scopes) {
    assert(
      typeof scope === "string" && SCOPE.test(scope) && !scope.endsWith("."),
      "Scope must be an exact ARM subscription/RG with GUID"
    );
    const key = scope.toLowerCase();
    assert(
      !seen.some((s) => s === key || s.startsWith(`${key}/`) || key.startsWith(`${s}/`)),
      "Duplicate or overlapping scopes cannot be aggregated; retain separate reports"
    );
    seen.push(key);
  }
  return [...scopes];
}
function validatePeriod(period, operation, asOf) {
  checkShape(period, "period");
  const from = timestamp(period.from);
  const to = timestamp(period.to);
  const now = timestamp(asOf);
  assert(
    from <= to && to - from < 92 * DAY && from >= now - 92 * DAY,
    "Period must be ordered within the bounded 92-day window"
  );
  assert(new Date(from).getUTCHours() === 0 && from % DAY === 0, "Period must begin at a UTC day boundary");
  assert(operation === "forecast" || to <= now, "Historical query cannot end in the future");
  assert(operation !== "forecast" || to <= now + 92 * DAY, "Forecast horizon exceeds 92 days from as-of");
  assert(
    operation === "forecast" === (period.kind === "forecast"),
    "Forecast and historical period kinds must remain distinct"
  );
  const start = new Date(from);
  const nextMonth = monthStart(start.getUTCFullYear(), start.getUTCMonth() + 1);
  if (period.kind === "closed_month") {
    assert(start.getUTCDate() === 1 && to === nextMonth - 1, "closed_month requires exact calendar-month boundaries");
  }
  if (period.kind === "month_to_date") {
    assert(start.getUTCDate() === 1 && to < nextMonth, "month_to_date must remain inside its calendar month");
  }
}
function buildCostRequest(request, { approvedScopes, asOf } = {}) {
  checkShape(request, "request");
  assert(
    request.expected_currency === void 0 || CURRENCIES.has(request.expected_currency),
    "Unsupported reporting currency"
  );
  validateScopes(approvedScopes);
  assert(
    approvedScopes.some((s) => s.toLowerCase() === request.scope.toLowerCase()),
    "Request scope is not exactly approved"
  );
  validatePeriod(request.period, request.operation, asOf);
  const forecast = request.operation === "forecast";
  assert(
    !forecast || request.granularity !== "None" && request.group_by.length === 0,
    "Forecast requires Daily/Monthly granularity without grouping"
  );
  const body = {
    type: request.cost_type,
    timeframe: "Custom",
    timePeriod: { from: request.period.from, to: request.period.to },
    ...forecast ? { includeActualCost: true, includeFreshPartialCost: false } : {},
    dataset: {
      granularity: request.granularity,
      aggregation: { totalCost: { name: request.metric, function: "Sum" } },
      ...request.group_by.length ? { grouping: request.group_by.map((name) => ({ type: "Dimension", name })) } : {}
    }
  };
  return {
    request_path: `${request.scope}/providers/Microsoft.CostManagement/${request.operation}?api-version=${API_VERSION}`,
    body
  };
}
function planCostQueries(config) {
  const allowed = /* @__PURE__ */ new Set(["as_of", "scopes", "periods", "cost_type", "metric", "expected_currency", "group_by"]);
  assert(
    config && typeof config === "object" && !Array.isArray(config) && Object.keys(config).every((key) => allowed.has(key)),
    "Unknown cost plan fields; unsupported filters must not silently widen collection"
  );
  const {
    as_of,
    scopes,
    periods = deriveReportingWindows(as_of),
    cost_type = "ActualCost",
    metric = "PreTaxCost",
    expected_currency,
    group_by = ["ServiceName", "ResourceId"]
  } = config;
  validateScopes(scopes);
  assert(
    Array.isArray(periods) && periods.length > 0 && periods.length <= 12 && new Set(periods.map((p) => p?.id)).size === periods.length,
    "Reporting periods need unique IDs and bounded count"
  );
  const requests = scopes.flatMap(
    (scope, index) => periods.map((period) => {
      const request = {
        id: `scope${index + 1}-${period.id}`,
        scope,
        operation: period.kind === "forecast" ? "forecast" : "query",
        period,
        cost_type,
        metric,
        granularity: "Daily",
        group_by: period.kind === "forecast" ? [] : group_by,
        ...expected_currency === void 0 ? {} : { expected_currency }
      };
      return { request, ...buildCostRequest(request, { approvedScopes: scopes, asOf: as_of }) };
    })
  );
  return { as_of, scopes, periods, requests };
}
function allowedPaginationPath(nextLink, request) {
  checkShape(request, "request");
  validateScopes([request.scope]);
  if (nextLink === null || nextLink === void 0 || nextLink === "") return null;
  assert(typeof nextLink === "string" && nextLink.length <= 4096, "Invalid pagination link");
  const url = new URL(nextLink, "https://management.azure.com");
  const expected = `${request.scope}/providers/Microsoft.CostManagement/${request.operation}`;
  assert(
    url.origin === "https://management.azure.com" && !url.username && !url.password && !url.hash && url.pathname.toLowerCase() === expected.toLowerCase(),
    "Pagination must remain at the exact authorized Cost Management scope"
  );
  assert(
    url.searchParams.get("api-version") === API_VERSION && [...url.searchParams.keys()].every((k) => ["api-version", "$skiptoken"].includes(k)),
    "Unexpected pagination query parameter"
  );
  assert(
    url.searchParams.getAll("api-version").length === 1 && url.searchParams.getAll("$skiptoken").length <= 1,
    "Repeated pagination parameters"
  );
  if (url.searchParams.has("$skiptoken"))
    assert(
      url.searchParams.get("$skiptoken").length > 0 && url.searchParams.get("$skiptoken").length <= 2048,
      "Invalid pagination token"
    );
  return `${url.pathname}${url.search}`;
}
function decimal(value) {
  assert(
    typeof value === "number" && Number.isFinite(value) && (!Number.isInteger(value) || Number.isSafeInteger(value)) || typeof value === "string",
    "Cost must be a finite safe decimal"
  );
  const text = String(value);
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(text);
  assert(match && text.length <= 100, "Invalid cost decimal");
  const scale = (match[3]?.length ?? 0) - Number(match[4] ?? 0);
  assert(Math.abs(scale) <= 30, "Cost precision exceeds bounded decimal support");
  return {
    units: BigInt(`${match[1]}${match[2]}${match[3] ?? ""}`) * 10n ** BigInt(Math.max(-scale, 0)),
    scale: Math.max(scale, 0)
  };
}
function formatDecimal({ units, scale }) {
  const sign = units < 0n ? "-" : "";
  const digits = (units < 0n ? -units : units).toString().padStart(scale + 1, "0");
  const text = scale ? `${digits.slice(0, -scale)}.${digits.slice(-scale)}`.replace(/\.?0+$/, "") : digits;
  return units === 0n ? "0" : `${sign}${text}`;
}
function sumCosts(values) {
  const parts = values.map(decimal);
  const scale = Math.max(0, ...parts.map((p) => p.scale));
  return formatDecimal({ units: parts.reduce((sum, p) => sum + p.units * 10n ** BigInt(scale - p.scale), 0n), scale });
}
function multiplyCost(a, b) {
  const left = decimal(a);
  const right = decimal(b);
  return formatDecimal({ units: left.units * right.units, scale: left.scale + right.scale });
}
function rowDate(value) {
  const text = String(value);
  const day = /^\d{8}$/.test(text) ? `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6)}` : /^\d{4}-\d\d-\d\d$/.test(text) ? text : iso(timestamp(text)).slice(0, 10);
  assert(/^\d{4}-\d\d-\d\d$/.test(day), "Invalid response date");
  timestamp(`${day}T00:00:00Z`);
  return day;
}
function createNotAssessedEvidence(request, reason) {
  checkShape(request, "request");
  assert(typeof reason === "string" && reason.trim(), "Missing-data reason required");
  return {
    id: request.id,
    source_kind: "actual",
    status: "not_assessed",
    request,
    provenance: null,
    series: [],
    page_count: 0,
    next_request_path: null,
    gaps: [reason]
  };
}
function normalizeCostCollection(collection, { approvedScopes, asOf, provenance } = {}) {
  checkShape(collection, "collection");
  const request = collection.request;
  timestamp(collection.collected_at);
  assert(timestamp(collection.collected_at) <= timestamp(asOf), "Collection cannot be future-dated");
  const { request_path } = buildCostRequest(request, { approvedScopes, asOf: collection.collected_at });
  const logicalFromDay = iso(timestamp(request.period.from)).slice(0, 10);
  const logicalToDay = iso(timestamp(request.period.to)).slice(0, 10);
  let physicalFromDay = logicalFromDay;
  let physicalToDay = logicalToDay;
  if (collection.physical_request_period !== void 0) {
    assert(
      request.operation === "query" && request.granularity === "Daily",
      "physical_request_period requires a Daily historical query"
    );
    validatePeriod(
      { id: "physical_slice", kind: "custom", ...collection.physical_request_period },
      "query",
      collection.collected_at
    );
    const physFrom = timestamp(collection.physical_request_period.from);
    const physTo = timestamp(collection.physical_request_period.to);
    assert(
      physFrom <= timestamp(request.period.from) && physTo >= timestamp(request.period.to),
      "physical_request_period must enclose the logical request period"
    );
    physicalFromDay = iso(physFrom).slice(0, 10);
    physicalToDay = iso(physTo).slice(0, 10);
  }
  if (collection.inferred_currency_from !== void 0) {
    assert(
      request.operation === "query" && request.expected_currency === void 0 && collection.inferred_currency_from.period_id !== request.period.id && CURRENCIES.has(collection.inferred_currency_from.currency),
      "inferred_currency_from is only valid for empty historical queries without expected_currency"
    );
  }
  checkShape(provenance, "provenance");
  assert(
    provenance.source === collection.source && provenance.collected_at === collection.collected_at,
    "Source provenance mismatch"
  );
  const result = { ...createNotAssessedEvidence(request, "No successful response pages"), provenance };
  const gaps = [];
  const series = /* @__PURE__ */ new Map();
  const paths = /* @__PURE__ */ new Set();
  const bodies = /* @__PURE__ */ new Set();
  const rowKeys = /* @__PURE__ */ new Set();
  let expected = request_path;
  let successful = 0;
  let rowsSeen = 0;
  let completed = false;
  let integrityFailure = false;
  for (const page of collection.pages) {
    try {
      assert(expected !== null, "Unexpected page after terminal response");
      const requestPath = allowedPaginationPath(page.request_path, request);
      assert(requestPath === expected, "Missing, reordered or mismatched pagination request path");
      assert(!paths.has(requestPath), "Repeated pagination path");
      paths.add(requestPath);
      if (page.status_code !== 200 || page.body?.error) {
        gaps.push(
          `Cost Management response unavailable (HTTP ${page.status_code}${page.body?.error ? `, ${page.body.error.code}` : ""})`
        );
        break;
      }
      const properties = page.body?.properties;
      assert(
        properties && Array.isArray(properties.columns) && Array.isArray(properties.rows),
        "Empty or malformed API response is not a zero-cost result"
      );
      const bodyKey = JSON.stringify(properties);
      assert(!bodies.has(bodyKey), "Repeated response page");
      bodies.add(bodyKey);
      const names = properties.columns.map((column) => column.name);
      const dates = names.filter((name) => DATE_COLUMNS.has(name));
      const monetaryNames = request.operation === "forecast" && request.metric === "Cost" ? ["Cost", "PreTaxCost"] : [request.metric];
      const monetaryColumns = names.filter((name) => monetaryNames.includes(name));
      assert(monetaryColumns.length === 1, "Required monetary column missing or ambiguous");
      const monetaryColumn = monetaryColumns[0];
      const permitted = /* @__PURE__ */ new Set([...monetaryNames, "Currency", "CostStatus", ...request.group_by, ...DATE_COLUMNS]);
      assert(
        new Set(names).size === names.length && names.every((name) => permitted.has(name)),
        "Duplicate or unsupported response columns; prune sensitive columns"
      );
      assert(
        names.includes("Currency") && request.group_by.every((name) => names.includes(name)),
        "Required cost/currency/group columns missing"
      );
      assert(
        dates.length <= 1 && (request.granularity === "None" || dates.length === 1),
        "Granularity requires an unambiguous date column"
      );
      assert(
        request.operation !== "forecast" || names.includes("CostStatus"),
        "Forecast evidence requires CostStatus; never infer a projection"
      );
      assert(
        properties.columns.find((c) => c.name === monetaryColumn).type === "Number" && properties.columns.find((c) => c.name === "Currency").type === "String" && properties.columns.filter((c) => request.group_by.includes(c.name) || c.name === "CostStatus").every((c) => c.type === "String"),
        "Metric/currency column types invalid"
      );
      for (const row of properties.rows) {
        assert(rowsSeen < (request.operation === "forecast" ? 100 : 1e5), "Response exceeds bounded row limit");
        assert(row.length === names.length, "Response row length differs from declared columns");
        const values = Object.fromEntries(names.map((name, index) => [name, row[index]]));
        const currency = values.Currency;
        assert(CURRENCIES.has(currency), "Invalid response currency");
        const costStatus = values.CostStatus ?? "Actual";
        assert(
          ["Actual", "Forecast"].includes(costStatus) && (request.operation === "forecast" || costStatus === "Actual"),
          "Actual and forecast row types must remain distinct"
        );
        const dimensions = {};
        for (const name of request.group_by) {
          assert(typeof values[name] === "string" && values[name].length <= 2048, "Invalid grouping dimension");
          if (name === "ResourceId" && values[name])
            assert(
              values[name].toLowerCase().startsWith(`${request.scope.toLowerCase()}/`),
              "Resource attribution escapes authorized scope"
            );
          dimensions[name] = values[name];
        }
        if (dates.length) {
          const date = rowDate(values[dates[0]]);
          assert(date >= physicalFromDay && date <= physicalToDay, "Response date outside requested period");
          if (collection.physical_request_period !== void 0 && (date < logicalFromDay || date > logicalToDay)) {
            continue;
          }
          assert(date >= logicalFromDay && date <= logicalToDay, "Response date outside requested period");
          dimensions[dates[0]] = date;
        }
        const key = JSON.stringify([currency, costStatus, dimensions]);
        assert(!rowKeys.has(key), "Duplicate cost row would double count charges");
        rowKeys.add(key);
        const amount = sumCosts([values[monetaryColumn]]);
        const seriesKey = `${currency}:${costStatus}`;
        if (!series.has(seriesKey))
          series.set(seriesKey, { currency, cost_status: costStatus, amount: "0", groups: [] });
        const bucket = series.get(seriesKey);
        bucket.groups.push({ dimensions, amount });
        bucket.amount = sumCosts([bucket.amount, amount]);
        rowsSeen++;
      }
      successful++;
      expected = allowedPaginationPath(properties.nextLink, request);
      assert(expected === null || !paths.has(expected), "Repeated nextLink");
      completed = expected === null;
    } catch (error) {
      gaps.push(error.message);
      integrityFailure = true;
      expected = null;
      completed = false;
      break;
    }
  }
  if (!collection.pages.length) gaps.push("Cost Management not queried or response unavailable");
  if (expected !== null && collection.pages.length)
    gaps.push("Pagination incomplete; reported amounts are observed subtotals only");
  if (!integrityFailure && completed && rowsSeen > 0 && collection.inferred_currency_from !== void 0) {
    gaps.push("inferred_currency_from is forbidden when the period returned actual cost rows");
    integrityFailure = true;
    completed = false;
  }
  if (!integrityFailure && completed && rowsSeen === 0) {
    if (request.operation === "forecast")
      gaps.push("Forecast unavailable: successful response contained no forecast rows");
    else if (request.expected_currency)
      series.set(`${request.expected_currency}:Actual`, {
        currency: request.expected_currency,
        cost_status: "Actual",
        amount: "0",
        groups: []
      });
    else if (collection.inferred_currency_from) {
      const inferred = collection.inferred_currency_from.currency;
      series.set(`${inferred}:Actual`, {
        currency: inferred,
        cost_status: "Actual",
        amount: "0",
        groups: []
      });
      gaps.push(
        `Empty historical period zero-valued in ${inferred} from verified same-scope period ${collection.inferred_currency_from.period_id}`
      );
    } else gaps.push("Successful empty query has no declared reporting currency; no numeric zero assigned");
  }
  if (request.operation === "forecast" && rowsSeen && ![...series.values()].some((s) => s.cost_status === "Forecast"))
    gaps.push("Forecast API returned history only; quantitative forecast unavailable");
  if (request.expected_currency && [...series.values()].some((s) => s.currency !== request.expected_currency))
    gaps.push("Returned currency differs from reporting expectation; no conversion performed");
  if (completed && request.period.kind === "month_to_date")
    gaps.push("Month-to-date billing may be delayed or revised; not a final invoice");
  const usable = [...series.values()].filter((s) => request.operation !== "forecast" || s.cost_status === "Forecast");
  const blockingGaps = gaps.filter(
    (gap) => !gap.startsWith("Month-to-date billing") && !gap.startsWith("Empty historical period zero-valued in ")
  );
  result.status = !usable.length ? "not_assessed" : completed && successful > 0 && !blockingGaps.length ? "complete" : "partial";
  result.series = [...series.values()];
  result.page_count = paths.size;
  result.next_request_path = expected;
  result.gaps = [...new Set(gaps)];
  return result;
}
function verifyReference(reference, readEvidence, asOf, ttlDays) {
  assert(typeof readEvidence === "function", "Local evidence reader required; references cannot self-certify");
  assert(
    reference.path && !path7.isAbsolute(reference.path) && !reference.path.includes("\\") && !reference.path.split("/").some((part) => ["", ".", ".."].includes(part)) && !reference.path.includes(":"),
    "Evidence path must remain relative to approved project root"
  );
  const bytes = readEvidence(reference.path);
  assert(Buffer.isBuffer(bytes) || typeof bytes === "string", "Evidence reader must return original bytes");
  assert(createHash4("sha256").update(bytes).digest("hex") === reference.sha256, "Evidence SHA-256 mismatch");
  const age = timestamp(asOf) - timestamp(reference.collected_at);
  assert(age >= 0 && age <= ttlDays * DAY, "Evidence is stale or future-dated");
  return JSON.parse(bytes.toString());
}
function assessmentCostStatus(evidence, estimates, gaps = []) {
  const entries = [...evidence, ...estimates];
  if (!entries.some((e) => e.status !== "not_assessed")) return "not_assessed";
  return entries.every((e) => e.status === "complete") && gaps.length === 0 ? "complete" : "partial";
}
function validateAssessmentCost(report, { asOf, readEvidence, approvedScopes, approvedPlan, root = process.cwd() } = {}) {
  const errors = [];
  const attempt = (label, action) => {
    try {
      action();
    } catch (error) {
      errors.push(`${label}: ${errorMessage(error)}`);
    }
  };
  attempt("schema", () => checkShape(report));
  if (errors.length) return { valid: false, errors };
  attempt("timestamps", () => {
    assert(
      timestamp(report.as_of) <= timestamp(report.generated_at) && timestamp(report.generated_at) <= timestamp(asOf),
      "Report timestamps must not be future-dated or precede as_of"
    );
    assert(timestamp(asOf) - timestamp(report.generated_at) <= 7 * DAY, "Report is stale; refresh before acceptance");
  });
  attempt("scopes", () => validateScopes(report.scopes, { allowEmpty: true }));
  if (approvedScopes !== void 0)
    attempt("authorization", () => {
      validateScopes(approvedScopes, { allowEmpty: true });
      assert(
        isDeepStrictEqual(
          report.scopes.map((s) => s.toLowerCase()).sort(),
          approvedScopes.map((s) => s.toLowerCase()).sort()
        ),
        "Report scopes differ from approved scope receipt"
      );
    });
  if (approvedPlan !== void 0)
    attempt("reporting authorization", () => {
      const planned = planCostQueries(approvedPlan);
      assert(timestamp(report.as_of) === timestamp(planned.as_of), "Reporting as-of differs from approved plan");
      assert(isDeepStrictEqual(report.periods, planned.periods), "Reporting periods differ from approved plan");
      assert(
        isDeepStrictEqual(
          report.scopes.map((s) => s.toLowerCase()).sort(),
          planned.scopes.map((s) => s.toLowerCase()).sort()
        ),
        "Billing scopes differ from approved plan"
      );
      const identity = (r) => JSON.stringify([
        r.scope.toLowerCase(),
        r.operation,
        r.period.id,
        r.period.kind,
        timestamp(r.period.from),
        timestamp(r.period.to),
        r.cost_type,
        r.metric,
        r.granularity,
        r.group_by,
        r.expected_currency ?? null
      ]);
      assert(
        isDeepStrictEqual(
          report.evidence.map((e) => identity(e.request)).sort(),
          planned.requests.map((r) => identity(r.request)).sort()
        ),
        "Cost requests/metrics/currencies differ from approved plan"
      );
    });
  const ids = /* @__PURE__ */ new Set();
  const requests = /* @__PURE__ */ new Set();
  const byId = /* @__PURE__ */ new Map();
  const periods = new Map(report.periods.map((p) => [p.id, p]));
  if (periods.size !== report.periods.length) errors.push("Duplicate reporting period IDs");
  for (const period of report.periods)
    attempt(
      `period ${period.id}`,
      () => validatePeriod(period, period.kind === "forecast" ? "forecast" : "query", report.as_of)
    );
  const loadedSources = /* @__PURE__ */ new Map();
  for (const evidence of report.evidence) {
    attempt(`evidence ${evidence.id}`, () => {
      assert(!ids.has(evidence.id) && evidence.id === evidence.request.id, "Duplicate or inconsistent evidence ID");
      ids.add(evidence.id);
      byId.set(evidence.id, evidence);
      const req = evidence.request;
      buildCostRequest(req, { approvedScopes: report.scopes, asOf: report.as_of });
      assert(
        isDeepStrictEqual(req.period, periods.get(req.period.id)),
        "Evidence period differs from declared reporting period"
      );
      const identity = JSON.stringify([
        req.scope.toLowerCase(),
        req.period.from,
        req.period.to,
        req.operation,
        req.cost_type,
        req.metric
      ]);
      assert(
        !requests.has(identity),
        "Duplicate cost evidence; retain attribution within one query, never sum duplicate charges"
      );
      requests.add(identity);
      if (evidence.provenance === null) {
        assert(
          evidence.status === "not_assessed" && evidence.series.length === 0 && evidence.page_count === 0 && evidence.next_request_path === null && evidence.gaps.length > 0,
          "Unqueried cost must remain not_assessed with gaps and no amounts"
        );
      } else {
        assert(
          timestamp(evidence.provenance.collected_at) <= timestamp(report.generated_at),
          "Source collected after report generation"
        );
        const source = verifyReference(evidence.provenance, readEvidence, asOf, 7);
        loadedSources.set(evidence.id, source);
        const normalized = normalizeCostCollection(source, {
          approvedScopes: report.scopes,
          asOf,
          provenance: evidence.provenance
        });
        assert(isDeepStrictEqual(evidence, normalized), "Normalized evidence differs from original saved source");
      }
    });
  }
  for (const [evidenceId, source] of loadedSources.entries()) {
    if (!source.inferred_currency_from) continue;
    attempt(`evidence ${evidenceId} currency inference`, () => {
      const current = byId.get(evidenceId);
      const { period_id: refPeriodId, currency: inferredCurrency } = source.inferred_currency_from;
      const sameScope = report.evidence.filter(
        (item) => item.request.scope.toLowerCase() === current.request.scope.toLowerCase() && item.request.operation === "query" && item.request.cost_type === current.request.cost_type && item.request.metric === current.request.metric
      );
      const donor = sameScope.find((item) => item.request.period.id === refPeriodId);
      const donorSource = donor ? loadedSources.get(donor.id) : void 0;
      assert(
        donor && donor.status === "complete" && donorSource && !donorSource.inferred_currency_from && donor.series.length === 1 && donor.series[0].currency === inferredCurrency && donor.series[0].groups.length > 0,
        "inferred_currency_from must reference a non-empty, non-inferred complete period on the exact same scope"
      );
      const observedCurrencies = new Set(
        sameScope.filter((item) => !loadedSources.get(item.id)?.inferred_currency_from).flatMap((item) => item.series.map((s) => s.currency))
      );
      assert(
        observedCurrencies.size === 1 && observedCurrencies.has(inferredCurrency),
        "Same-scope currency inference is forbidden when sibling periods report conflicting currencies"
      );
    });
  }
  for (const scope of report.scopes) {
    for (const period of report.periods) {
      if (!report.evidence.some(
        (e) => e.request.scope.toLowerCase() === scope.toLowerCase() && e.request.period.id === period.id
      ))
        errors.push(`Missing evidence/gap record for scope ${scope}, period ${period.id}`);
    }
  }
  const estimateSources = /* @__PURE__ */ new Set();
  for (const estimate of report.estimates) {
    attempt(`estimate ${estimate.id}`, () => {
      assert(!ids.has(estimate.id), "Duplicate estimate ID");
      ids.add(estimate.id);
      assert(
        estimate.provenance.source === "cost-estimate-subagent",
        "Retail estimate must reference the existing pricing leaf output"
      );
      assert(
        timestamp(estimate.provenance.collected_at) <= timestamp(report.generated_at),
        "Retail source collected after report generation"
      );
      assert(
        !estimateSources.has(estimate.provenance.path) && !estimateSources.has(estimate.provenance.sha256),
        "Duplicate retail estimate source"
      );
      estimateSources.add(estimate.provenance.path);
      estimateSources.add(estimate.provenance.sha256);
      assert(CURRENCIES.has(estimate.currency), "Unsupported retail currency");
      const source = verifyReference(estimate.provenance, readEvidence, asOf, 30);
      const request = estimate.provenance.pricing_request;
      assert(request?.path && /^[a-f0-9]{64}$/.test(request.sha256 ?? ""), "Original pricing request required");
      verifyReference({ ...request, collected_at: estimate.provenance.collected_at }, readEvidence, asOf, 30);
      const validation = validateEstimate(source, {
        cwd: root,
        requestPath: request.path,
        readRequestFile: (reference) => readEvidence(projectRelativeEvidencePath(root, reference)),
        readEvidenceFile: (reference) => readEvidence(projectRelativeEvidencePath(root, reference)),
        now: new Date(asOf)
      });
      assert(validation.ok, `Invalid retail leaf output: ${validation.errors.join("; ")}`);
      assert(
        !source.decisions?.length && source.resources.length > 0,
        "Candidate-only or empty retail output is not a workload estimate"
      );
      assert(
        source.queried_at === estimate.provenance.collected_at && source.currency === estimate.currency,
        "Retail estimate source time/currency mismatch"
      );
      if (estimate.monthly_total !== null) {
        assert(
          source.status === "COMPLETE" && estimate.status === "complete" && estimate.gaps.length === 0 && sumCosts([source.monthly_total]) === estimate.monthly_total,
          "Retail amount must exactly reference a complete verified leaf result"
        );
      } else
        assert(
          estimate.status === "not_assessed" && estimate.gaps.length > 0,
          "Unavailable retail estimate must list gaps, not a fabricated total"
        );
    });
  }
  const usedResources = /* @__PURE__ */ new Set();
  for (const opportunity of report.opportunities) {
    attempt(`opportunity ${opportunity.id}`, () => {
      assert(!ids.has(opportunity.id), "Duplicate opportunity ID");
      ids.add(opportunity.id);
      const baseline = byId.get(opportunity.baseline_evidence_id);
      assert(
        baseline?.status === "complete" && baseline.request.operation === "query" && baseline.request.period.kind === "closed_month",
        "Savings need a complete closed-month actual baseline, never retail/forecast/partial evidence"
      );
      assert(baseline.request.group_by.includes("ResourceId"), "Savings require resource-level actual attribution");
      const series = baseline.series.find((s) => s.currency === opportunity.currency && s.cost_status === "Actual");
      assert(series, "Savings currency differs from actual baseline");
      assert(
        ["azure-advisor", "azure-monitor-utilization"].includes(opportunity.provenance.source),
        "Savings need separately authorized utilization/Advisor evidence"
      );
      assert(
        timestamp(opportunity.provenance.collected_at) <= timestamp(report.generated_at),
        "Savings source collected after report generation"
      );
      const source = verifyReference(opportunity.provenance, readEvidence, asOf, 7);
      const expected = {
        source: opportunity.provenance.source,
        collected_at: opportunity.provenance.collected_at,
        scope: baseline.request.scope,
        period: baseline.request.period,
        cost_type: baseline.request.cost_type,
        metric: baseline.request.metric,
        currency: opportunity.currency,
        resource_ids: opportunity.resource_ids,
        reduction_fraction: opportunity.reduction_fraction,
        method: "baseline_fraction"
      };
      const { basis, ...binding } = source;
      assert(isDeepStrictEqual(binding, expected), "Savings method/targets/baseline differ from saved evidence");
      assert(
        basis && typeof basis.rationale === "string" && basis.rationale.trim() && Array.isArray(basis.evidence_refs) && basis.evidence_refs.length > 0 && basis.evidence_refs.length <= 10,
        "A claimed reduction fraction alone is not savings evidence; rationale and captured observations required"
      );
      const observedResources = /* @__PURE__ */ new Set();
      for (const reference of basis.evidence_refs) {
        checkShape(reference, "provenance");
        assert(
          ["azure-advisor", "azure-monitor-utilization"].includes(reference.source) && reference.sha256 !== opportunity.provenance.sha256 && timestamp(reference.collected_at) <= timestamp(report.generated_at),
          "Savings basis must reference distinct current Advisor/utilization observations"
        );
        const observed = verifyReference(reference, readEvidence, asOf, 7);
        assert(
          observed.source === reference.source && observed.collected_at === reference.collected_at && observed.scope === baseline.request.scope && Array.isArray(observed.observations) && observed.observations.length > 0 && observed.observations.length <= 1e3,
          "Savings observations lack matching source/time/scope"
        );
        for (const observation of observed.observations) {
          assert(
            observation && typeof observation.resource_id === "string" && observation.resource_id.toLowerCase().startsWith(`${baseline.request.scope.toLowerCase()}/`) && observation.data && typeof observation.data === "object" && !Array.isArray(observation.data) && Object.keys(observation.data).length > 0,
            "Savings observations need scoped resource identities and captured tool data"
          );
          observedResources.add(observation.resource_id.toLowerCase());
        }
      }
      assert(
        Number(opportunity.reduction_fraction) > 0 && Number(opportunity.reduction_fraction) <= 1,
        "Savings fraction must be in (0, 1]"
      );
      const amounts = [];
      for (const resource of opportunity.resource_ids) {
        const key = resource.toLowerCase();
        assert(observedResources.has(key), "Savings target absent from captured utilization/Advisor observations");
        assert(
          !usedResources.has(key),
          "Overlapping savings would double count a resource, period, metric or cost view"
        );
        assert(
          !report.exclusions.some((e) => e.resource_id.toLowerCase() === key),
          "Shared/excluded allocation cannot fund savings"
        );
        const groups = series.groups.filter((g) => g.dimensions.ResourceId?.toLowerCase() === key);
        assert(groups.length > 0, "Savings target absent from actual baseline");
        usedResources.add(key);
        amounts.push(...groups.map((g) => g.amount));
      }
      const baselineAmount = sumCosts(amounts);
      assert(
        Number(baselineAmount) > 0 && multiplyCost(baselineAmount, opportunity.reduction_fraction) === opportunity.amount,
        "Unsupported savings amount/method; exact baseline arithmetic required"
      );
    });
  }
  if (report.allocation_notes.length === 0) errors.push("Explicit shared-cost/allocation notes required");
  if (report.evidence.length === 0 && report.estimates.length === 0 && report.gaps.length === 0)
    errors.push("No evidence requires an explicit reporting gap");
  if (report.status !== assessmentCostStatus(report.evidence, report.estimates, report.gaps))
    errors.push("Report status does not match evidence coverage/gaps");
  return { valid: errors.length === 0, errors };
}
function localReader(root) {
  const realRoot = fs7.realpathSync(root);
  return (relative) => {
    assert(typeof relative === "string" && !path7.isAbsolute(relative), "Project-relative evidence required");
    const file = fs7.realpathSync(path7.resolve(realRoot, relative));
    assert(file.startsWith(`${realRoot}${path7.sep}`), "Evidence path/symlink escapes project root");
    assert(
      fs7.statSync(file).isFile() && fs7.statSync(file).size <= 32 * 1024 * 1024,
      "Evidence file must be bounded regular JSON"
    );
    return fs7.readFileSync(file);
  };
}
function runAssessmentCostCli(args = process.argv.slice(2)) {
  try {
    const { values, positionals } = parseArgs4({
      args,
      allowPositionals: true,
      options: {
        "as-of": { type: "string" },
        root: { type: "string" },
        input: { type: "string" },
        scope: { type: "string", multiple: true },
        "approved-plan": { type: "string" },
        help: { type: "boolean" }
      }
    });
    if (values.help) {
      console.log(
        "Offline only: assessment-cost.mjs windows --as-of ISO | plan --input CONFIG.json | normalize --input SOURCE.json --scope ARM_SCOPE --as-of ISO --root PROJECT | validate --input REPORT.json --as-of ISO --root PROJECT [--scope ARM_SCOPE] [--approved-plan JSON]. ISO timestamps use millisecond precision. JSON to stdout; no requests executed."
      );
      return 0;
    }
    const [operation, positionalInput, ...extra] = positionals;
    assert(!values.input || !positionalInput, "Use --input or positional input, not both");
    const input = values.input ?? positionalInput;
    assert(extra.length === 0, "Unexpected positional arguments");
    let result;
    if (operation === "windows") {
      assert(!input, "windows accepts no file");
      result = deriveReportingWindows(values["as-of"]);
    } else if (operation === "plan") {
      assert(input, "Plan configuration path required");
      result = planCostQueries(readJson(input));
    } else {
      assert(
        ["normalize", "validate"].includes(operation) && input,
        "Expected windows, plan, normalize or validate operation"
      );
      timestamp(values["as-of"]);
      const file = path7.resolve(input);
      const root = path7.resolve(
        values.root ?? (path7.basename(path7.dirname(file)) === "contracts" ? path7.dirname(path7.dirname(file)) : path7.dirname(file))
      );
      const readEvidence = localReader(root);
      const relative = path7.relative(root, file).split(path7.sep).join("/");
      const bytes = readEvidence(relative);
      const data = JSON.parse(bytes.toString());
      if (operation === "validate")
        result = validateAssessmentCost(data, {
          root,
          asOf: values["as-of"],
          readEvidence,
          approvedScopes: values.scope,
          approvedPlan: values["approved-plan"] === void 0 ? void 0 : JSON.parse(values["approved-plan"])
        });
      else {
        const provenance = {
          path: relative,
          sha256: createHash4("sha256").update(bytes).digest("hex"),
          collected_at: data.collected_at,
          source: data.source
        };
        result = normalizeCostCollection(data, { approvedScopes: values.scope, asOf: values["as-of"], provenance });
      }
    }
    console.log(JSON.stringify(result));
    return result.valid === false ? 1 : 0;
  } catch (error) {
    console.log(JSON.stringify({ valid: false, errors: [errorMessage(error)] }));
    return 1;
  }
}
var invokedAsScript = !globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path7.basename(process.argv[1]) === "assessment-cost.mjs" && fs7.existsSync(process.argv[1]) && fs7.realpathSync(process.argv[1]) === fileURLToPath6(import.meta.url);
if (invokedAsScript) process.exit(runAssessmentCostCli());

// tools/scripts/assessment-action-register.mjs
var HERE2 = path8.dirname(fileURLToPath7(import.meta.url));
var SCHEMA2 = path8.resolve(HERE2, "../schemas/assessment-action-register.schema.json");
var validateShape = loadValidator(SCHEMA2);
var DAY2 = 864e5;
var ACTION_REGISTER_VERSION = "action-register-v1";
var ACTION_REGISTER_OUTPUTS = Object.freeze({
  input: "contracts/assessment-action-register.json",
  markdown: "04-assessment-action-register.md",
  workbook: "assets/04-assessment-action-register.xlsx",
  derived: "_meta/action-register-derived.json",
  readback: "_meta/action-register-workbook-readback.json",
  receipt: "_meta/action-register-export.json"
});
var STAGED = {
  markdown: "_meta/action-register-staged.md",
  workbook: "_meta/action-register-staged.xlsx",
  readback: "_meta/action-register-staged-readback.json"
};
var TOOL_FILES = [
  "assessment-action-register.mjs",
  "render-assessment-action-register.py",
  "assessment-cost.mjs",
  "cost-estimate.mjs",
  "_lib/ajv-validator.mjs",
  "_lib/json.mjs",
  "_lib/project-paths.mjs",
  "_lib/pricing-evidence.mjs",
  "../schemas/assessment-action-register.schema.json",
  "../schemas/assessment-cost.schema.json",
  "../schemas/cost-estimate.schema.json"
];
var CATEGORIES = /* @__PURE__ */ new Set([
  "Retirements and lifecycle",
  "Security and access",
  "Reliability and recovery",
  "Performance and capacity",
  "Monitoring and operations",
  "Cost optimization and housekeeping"
]);
function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}
function digest(bytes) {
  return createHash5("sha256").update(bytes).digest("hex");
}
function instant(value) {
  requireValue(
    typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value)) && (/* @__PURE__ */ new Date(`${value.slice(0, 10)}T00:00:00Z`)).toISOString().slice(0, 10) === value.slice(0, 10) && Number(value.slice(11, 13)) <= 23 && Number(value.slice(14, 16)) <= 59 && Number(value.slice(17, 19)) <= 59,
    "Valid explicit ISO timestamp with timezone required"
  );
  return Date.parse(value);
}
function projectPath(root, relative, { missing = false } = {}) {
  requireValue(
    typeof relative === "string" && relative.length > 0 && !path8.isAbsolute(relative) && !relative.includes("\\") && !relative.includes(":") && !Array.from(relative).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) && !relative.split("/").some((p) => ["", ".", ".."].includes(p)),
    "Path must be safe and project-relative"
  );
  const realRoot = fs8.realpathSync(root);
  let target = realRoot;
  for (const part of relative.split("/")) {
    target = path8.join(target, part);
    try {
      requireValue(!fs8.lstatSync(target).isSymbolicLink(), `Symlink forbidden: ${relative}`);
    } catch (error) {
      requireValue(
        error.code === "ENOENT" && missing,
        error.code === "ENOENT" ? `Missing project file: ${relative}` : error.message
      );
    }
  }
  return target;
}
function reader(root) {
  return (relative) => {
    const target = projectPath(root, relative);
    const stat = fs8.statSync(target);
    requireValue(stat.isFile() && stat.size <= 32 * 1024 * 1024, "Evidence must be a bounded regular file");
    return fs8.readFileSync(target);
  };
}
function nestedEvidencePath(root, relative) {
  const project = fs8.realpathSync(root);
  const confined = projectPath(root, projectRelativeEvidencePath(root, relative));
  return path8.relative(project, confined).split(path8.sep).join("/");
}
function pointer(value, locator) {
  requireValue(typeof locator === "string" && locator.startsWith("/"), "JSON pointer required");
  for (const token of locator.slice(1).split("/")) {
    requireValue(!/~(?![01])/.test(token), "Invalid JSON pointer escape");
    const key = token.replace(/~1/g, "/").replace(/~0/g, "~");
    requireValue(
      !["__proto__", "prototype", "constructor"].includes(key) && value && Object.hasOwn(value, key),
      `Unresolved source locator: ${locator}`
    );
    value = value[key];
  }
  return value;
}
function uniqueMap(rows, label) {
  const result = /* @__PURE__ */ new Map();
  for (const row of rows) {
    requireValue(!result.has(row.id), `Duplicate ${label} ID: ${row.id}`);
    result.set(row.id, row);
  }
  return result;
}
function negate(value) {
  const canonical = sumCosts([value]);
  return canonical === "0" ? "0" : canonical.startsWith("-") ? canonical.slice(1) : `-${canonical}`;
}
function displayCost(value) {
  if (value === null) return null;
  const text = sumCosts([value]);
  const negative = text.startsWith("-");
  const [whole, fraction = ""] = text.replace(/^-/, "").split(".");
  let cents = BigInt(whole) * 100n + BigInt(`${fraction}00`.slice(0, 2));
  if (Number(fraction[2] ?? "0") >= 5) cents++;
  requireValue(cents <= 999999999999999n, "Excel numeric magnitude exceeds reliable 15-digit display support");
  const digits = cents.toString().padStart(3, "0");
  return `${negative && cents !== 0n ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
function safeEvidenceUrl(value) {
  const url = new URL(value);
  requireValue(
    url.protocol === "https:" && !url.username && !url.password && !url.search && ["learn.microsoft.com", "azure.microsoft.com", "apexops.pro"].includes(url.hostname),
    "Evidence URL must be credential-free HTTPS on an approved documentation host, without query parameters"
  );
  return url.href;
}
function resolvePythonRenderer() {
  const adjacent = path8.resolve(HERE2, "render-assessment-action-register.py");
  if (fs8.existsSync(adjacent)) return adjacent;
  const bundled = path8.resolve(HERE2, "../python/render-assessment-action-register.py");
  if (fs8.existsSync(bundled)) return bundled;
  return adjacent;
}
function toolHashes() {
  const isBundled = !fs8.existsSync(path8.resolve(HERE2, "_lib/ajv-validator.mjs"));
  const entries = [];
  for (const file of TOOL_FILES) {
    const resolved = file === "render-assessment-action-register.py" ? resolvePythonRenderer() : path8.resolve(HERE2, file);
    if (isBundled && !fs8.existsSync(resolved)) continue;
    entries.push([file, digest(fs8.readFileSync(resolved))]);
  }
  return Object.fromEntries(entries);
}
function resolveToolSnapshotPolicy(recorded) {
  if (isDeepStrictEqual2(recorded, toolHashes())) {
    return { compatible: true, readbackMode: "compact" };
  }
  const registryPath = path8.resolve(HERE2, "../registry/register-tool-compatibility.json");
  if (!fs8.existsSync(registryPath)) return { compatible: false, readbackMode: null };
  const policy = readJson(registryPath);
  if (policy?.contract !== "register-tool-compatibility-v1" || !Array.isArray(policy.compatible_tool_snapshots)) {
    return { compatible: false, readbackMode: null };
  }
  const match = policy.compatible_tool_snapshots.find(
    (entry) => typeof entry?.rationale === "string" && entry.rationale.trim().length > 0 && isDeepStrictEqual2(recorded, entry.tool_hashes)
  );
  if (!match) return { compatible: false, readbackMode: null };
  const mode = ["none", "legacy_full_rows", "compact"].includes(match.readback_mode) ? match.readback_mode : "none";
  return { compatible: true, readbackMode: mode };
}
function comparableRetail(leaf, basis) {
  requireValue(basis.source_type === "retail_reference" && basis.cost_view === "Retail", "Retail basis required");
  requireValue(
    leaf.currency === basis.currency && leaf.region === basis.region && leaf.assessment_basis && ["period", "normalization", "cost_view", "tax", "licensing"].every(
      (key) => leaf.assessment_basis[key] === basis[key]
    ),
    "Retail currency/region/period/normalization/tax/licensing basis mismatch; mixed comparisons unsupported"
  );
  if (leaf.assessment_basis.source_unit === "year") {
    requireValue(
      basis.normalization === "annual / 12 (source-evidenced)" && sumCosts(Array(12).fill(leaf.monthly_total)) === sumCosts([leaf.assessment_basis.original_total]),
      "Annual normalization must preserve original source units and exact annual / 12 evidence"
    );
  } else
    requireValue(
      leaf.assessment_basis.source_unit === void 0 || leaf.assessment_basis.source_unit === "month",
      "Unsupported source-unit normalization"
    );
}
function rejectCredentialUrls(value) {
  if (typeof value === "string") {
    for (const match of value.matchAll(/https?:\/\/[^\s"'<>]+/g)) {
      const url = new URL(match[0]);
      requireValue(
        !url.username && !url.password && !url.search,
        "Credential-bearing/query URLs are not report content"
      );
    }
  } else if (Array.isArray(value)) for (const entry of value) rejectCredentialUrls(entry);
  else if (value && typeof value === "object") for (const entry of Object.values(value)) rejectCredentialUrls(entry);
}
function calculateInternal(data, { root, asOf, evidenceHashes = {} }) {
  rejectCredentialUrls(data);
  const now = instant(asOf);
  requireValue(instant(data.as_of) <= instant(data.generated_at), "Generation cannot precede original as-of");
  requireValue(
    instant(data.generated_at) <= now && now - instant(data.generated_at) <= 7 * DAY2,
    "Register is stale or future-dated"
  );
  validateScopes(data.scopes, { allowEmpty: true });
  requireValue(data.source !== "iac" || data.scopes.length === 0, "IaC-only register cannot assert Azure scopes");
  const readFile = reader(root);
  const readEvidence = (relative) => {
    const bytes = readFile(relative);
    const actual = digest(bytes);
    requireValue(
      !evidenceHashes[relative] || evidenceHashes[relative] === actual,
      "Evidence changed during calculation"
    );
    evidenceHashes[relative] = actual;
    return bytes;
  };
  const refs = uniqueMap(data.evidence_refs, "evidence");
  const findings = uniqueMap(data.findings, "finding");
  const resources = uniqueMap(data.resources, "resource");
  const actions = uniqueMap(data.actions, "action");
  const bases = uniqueMap(data.bases, "basis");
  uniqueMap(data.scenarios, "scenario");
  const documents = /* @__PURE__ */ new Map();
  const sourcePaths = /* @__PURE__ */ new Set();
  for (const ref of refs.values()) {
    requireValue(!sourcePaths.has(ref.path), "Duplicate source path cannot supply independent evidence");
    sourcePaths.add(ref.path);
    const bytes = readEvidence(ref.path);
    requireValue(digest(bytes) === ref.sha256, `Evidence SHA-256 mismatch: ${ref.id}`);
    const age = now - instant(ref.collected_at);
    requireValue(
      age >= 0 && age <= (["retail", "lifecycle"].includes(ref.kind) ? 30 : 7) * DAY2,
      `Stale or future evidence: ${ref.id}`
    );
    requireValue(instant(ref.collected_at) <= instant(data.generated_at), "Evidence collected after generation");
    documents.set(ref.id, JSON.parse(bytes));
  }
  requireValue(
    data.actions.length > 0 || data.coverage.status !== "assessed" || [...refs.values()].some((ref) => ref.kind === "waf"),
    "No evidence-backed actions identified requires assessed WAF evidence; unavailable evidence is a different state"
  );
  const document = (id, kind) => {
    requireValue(refs.has(id) && (!kind || refs.get(id).kind === kind), `Missing/wrong ${kind ?? ""} evidence: ${id}`);
    return documents.get(id);
  };
  for (const finding of findings.values()) {
    const original = pointer(document(finding.evidence_id, "waf"), finding.locator);
    requireValue(
      original.id === finding.id && isDeepStrictEqual2(original.pillars, finding.pillars),
      `Finding differs from WAF source: ${finding.id}`
    );
  }
  for (const resource of resources.values()) {
    const original = pointer(document(resource.evidence_id, "inventory"), resource.locator);
    requireValue(
      ["id", "name", "type"].every((key) => original[key] === resource[key]) && (resource.count === null || original.count === resource.count),
      `Unsupported resource identity/count: ${resource.id}`
    );
    if (resource.id.toLowerCase().startsWith("/subscriptions/"))
      requireValue(
        data.scopes.some((scope) => resource.id.toLowerCase().startsWith(`${scope.toLowerCase()}/`)),
        "Resource outside captured scope"
      );
  }
  for (const basis of bases.values()) {
    requireValue(
      basis.source_type === "unpriced" && basis.currency === null || Intl.supportedValuesOf("currency").includes(basis.currency),
      "Unsupported currency; unknown currency is null only on an unpriced basis"
    );
    requireValue(
      basis.source_type === "retail_reference" === (basis.cost_view === "Retail") || basis.source_type === "unpriced",
      "Actual and retail basis must remain distinct"
    );
    requireValue(basis.cost_view !== null || basis.source_type === "unpriced", "Unknown cost view is unpriced only");
  }
  const retailCache = /* @__PURE__ */ new Map();
  const costCache = /* @__PURE__ */ new Map();
  const retail = (id, basis) => {
    const leaf = document(id, "retail");
    if (!retailCache.has(id)) {
      const request = refs.get(id).pricing_request;
      requireValue(request?.path && /^[a-f0-9]{64}$/.test(request.sha256 ?? ""), "Original pricing request required");
      const requestPath = path8.relative(fs8.realpathSync(root), projectPath(root, request.path)).split(path8.sep).join("/");
      requireValue(digest(readEvidence(requestPath)) === request.sha256, "Original pricing request hash mismatch");
      const result = validateEstimate(leaf, {
        cwd: root,
        now: new Date(asOf),
        requestPath,
        readRequestFile: (reference) => readEvidence(nestedEvidencePath(root, reference)),
        readEvidenceFile: (reference) => readEvidence(nestedEvidencePath(root, reference))
      });
      requireValue(result.ok, `Invalid retail leaf: ${result.errors.join("; ")}`);
      requireValue(
        leaf.status === "COMPLETE" && !leaf.decisions?.length && leaf.resources.length > 0 && leaf.queried_at === refs.get(id).collected_at && leaf.assumptions?.length > 0,
        "Complete dated retail leaf with explicit assumptions required"
      );
      requireValue(
        sumCosts(leaf.resources.map((r) => r.monthly_cost)) === sumCosts([leaf.monthly_total]),
        "Retail leaf total must equal exact line sum"
      );
      for (const entry of leaf.retail_api_evidence ?? []) {
        const captured = JSON.parse(readEvidence(nestedEvidencePath(root, entry.evidence_path)));
        requireValue(
          captured.schema_version === "retail-price-evidence-v1" && captured.pages?.length > 0 && captured.pages.length <= 100,
          "Bounded retail meter evidence required"
        );
        const meters = /* @__PURE__ */ new Set();
        for (const page of captured.pages) {
          requireValue(digest(String(page.raw_response ?? "")) === page.response_sha256, "Retail page hash mismatch");
          for (const item of JSON.parse(page.raw_response).Items ?? []) meters.add(item.meterId);
        }
        requireValue(
          entry.selected_meters?.length > 0 && entry.selected_meters.every((m) => meters.has(m.meterId)) && entry.calculation?.trim(),
          "Selected retail meters/calculation missing from captured source"
        );
      }
      retailCache.set(id, leaf);
    }
    comparableRetail(leaf, basis);
    return sumCosts([leaf.monthly_total]);
  };
  const cost = (id) => {
    if (!costCache.has(id)) {
      const report = document(id, "cost");
      const result = validateAssessmentCost(report, {
        root,
        asOf,
        readEvidence: (relative) => readEvidence(nestedEvidencePath(root, relative)),
        approvedScopes: data.scopes
      });
      requireValue(result.valid, `Invalid cost opportunity source: ${result.errors.join("; ")}`);
      costCache.set(id, report);
    }
    return costCache.get(id);
  };
  const visit = (id, trail = /* @__PURE__ */ new Set(), complete = /* @__PURE__ */ new Set()) => {
    requireValue(actions.has(id), `Unresolved dependency: ${id}`);
    requireValue(!trail.has(id), "Action dependencies contain a cycle");
    if (complete.has(id)) return;
    trail.add(id);
    for (const dep of actions.get(id).dependencies) visit(dep, trail, complete);
    trail.delete(id);
    complete.add(id);
  };
  const completed = /* @__PURE__ */ new Set();
  for (const id of actions.keys()) visit(id, /* @__PURE__ */ new Set(), completed);
  const derivedActions = [];
  for (const action of actions.values()) {
    requireValue(
      CATEGORIES.has(action.category) || /^Custom: \S/.test(action.category),
      "Custom category must be explicitly labelled 'Custom: ...'"
    );
    for (const id of action.finding_ids) requireValue(findings.has(id), `Unknown WAF finding: ${id}`);
    requireValue(
      action.pillars.every((p) => action.finding_ids.some((id) => findings.get(id).pillars.includes(p))),
      "Action pillar unsupported by referenced findings"
    );
    for (const id of action.resource_ids) requireValue(resources.has(id), `Unknown resource: ${id}`);
    if (action.priority === "Critical") {
      const supporting = document(action.critical_evidence_id);
      requireValue(
        Array.isArray(supporting.critical_risks) && supporting.critical_risks.some(
          (r) => action.finding_ids.includes(r.finding_id) && r.rationale === action.priority_rationale
        ),
        "Critical priority needs captured serious risk/business/lifecycle evidence, not missing evidence alone"
      );
    }
    if (action.applicability === "conditional") requireValue(action.condition?.trim(), "Conditional trigger required");
    if (action.applicability === "alternative")
      requireValue(action.alternative_group, "Alternative selection group required");
    if (action.category === "Retirements and lifecycle")
      requireValue(action.lifecycle, "Lifecycle actions require deployed version and dated authoritative evidence");
    if (action.lifecycle) {
      const claim = action.lifecycle;
      requireValue(action.resource_ids.includes(claim.resource_id), "Lifecycle resource must belong to action");
      const observed = pointer(
        document(resources.get(claim.resource_id).evidence_id),
        resources.get(claim.resource_id).locator
      );
      const original = pointer(document(claim.evidence_id, "lifecycle"), claim.locator);
      requireValue(
        original.service === claim.service && original.version === claim.version && original.date === claim.date && observed.version === claim.version && observed.service === claim.service,
        "Lifecycle claim does not match deployed service/version and dated source"
      );
      safeEvidenceUrl(original.url);
    }
    const finance = action.finance;
    const basis = bases.get(finance.basis_id);
    requireValue(basis, "Unknown financial basis");
    let contribution = null;
    let opportunityKey = null;
    let ledger = [];
    const hasRetail = finance.current_ref !== void 0 || finance.proposed_ref !== void 0;
    if (finance.kind === "unquantified") {
      requireValue(finance.missing_inputs?.length > 0, "Unquantified action must identify missing inputs");
      requireValue(!hasRetail && !finance.opportunity && finance.ledger.length === 0, "Unknown must not carry amounts");
    } else if (finance.kind === "no_recurring_change") {
      requireValue(!hasRetail && !finance.opportunity && finance.ledger.length === 0, "Zero must not hide costs");
      requireValue(finance.evidence_ids?.length > 0, "Explicit zero requires supported rationale");
      for (const id of finance.evidence_ids) {
        const source = document(id);
        requireValue(
          source.no_recurring_changes?.some((r) => r.action_id === action.id && r.rationale === finance.rationale),
          "Zero rationale not supported by source"
        );
      }
      contribution = "0";
    } else if (finance.opportunity) {
      requireValue(
        finance.kind === "savings" && !hasRetail && finance.ledger.length === 0,
        "Actual opportunity is imported once, without arbitrary allocation or retail inputs"
      );
      const report = cost(finance.opportunity.evidence_id);
      const opportunity = report.opportunities.find((o) => o.id === finance.opportunity.opportunity_id);
      requireValue(opportunity, "Unknown referenced cost opportunity");
      const baseline = report.evidence.find((e) => e.id === opportunity.baseline_evidence_id);
      requireValue(
        basis.source_type === "actual_closed_month" && basis.currency === opportunity.currency && basis.cost_view === baseline.request.cost_type && basis.period === `${baseline.request.period.from}/${baseline.request.period.to}` && basis.normalization === "closed calendar month" && basis.tax === baseline.request.metric,
        "Actual opportunity basis mismatch"
      );
      requireValue(
        opportunity.resource_ids.every((id) => action.resource_ids.includes(id)),
        "Cost opportunity resources must belong to action"
      );
      opportunityKey = `${refs.get(finance.opportunity.evidence_id).sha256}:${opportunity.id}`;
      ledger = opportunity.resource_ids.map((resource_id) => ({
        resource_id: resource_id.toLowerCase(),
        charge_id: "*",
        period: basis.period,
        currency: basis.currency,
        cost_view: basis.cost_view,
        basis_id: basis.id,
        benefit_slice: "entire actual resource baseline",
        source_id: opportunityKey
      }));
      requireValue(Number(opportunity.amount) > 0, "Savings require a validated positive magnitude");
      contribution = negate(opportunity.amount);
    } else {
      requireValue(
        ["upgrade_delta", "new_service_gross", "savings"].includes(finance.kind),
        "Unsupported financial kind"
      );
      const proposed = retail(finance.proposed_ref, basis);
      requireValue(finance.kind !== "new_service_gross" || !finance.current_ref, "Gross new service has no baseline");
      contribution = finance.kind === "new_service_gross" ? proposed : sumCosts([proposed, negate(retail(finance.current_ref, basis))]);
      if (finance.kind === "savings")
        requireValue(contribution.startsWith("-"), "Retail savings need a genuinely lower like-for-like proposed cost");
      requireValue(finance.ledger.length > 0, "Quantified retail action requires source-bound charge ledger");
      const baselineRef = finance.current_ref ?? finance.proposed_ref;
      const leaf = document(baselineRef, "retail");
      const lineLocators = /* @__PURE__ */ new Set();
      for (const entry of finance.ledger) {
        requireValue(entry.evidence_id === baselineRef, "Ledger must use current/proposed retail charge source");
        requireValue(/^\/resources\/(0|[1-9]\d*)$/.test(entry.locator), "Ledger locator must identify a retail line");
        const line = pointer(leaf, entry.locator);
        requireValue(
          line.resource_id === entry.resource_id && line.charge_id === entry.charge_id && (action.resource_ids.includes(entry.resource_id) || entry.resource_id === `proposed:${action.id}`),
          "Unsupported shared-resource charge allocation"
        );
        requireValue(!lineLocators.has(entry.locator), "Duplicate ledger charge");
        lineLocators.add(entry.locator);
        ledger.push({
          resource_id: entry.resource_id.toLowerCase(),
          charge_id: entry.charge_id.toLowerCase(),
          period: basis.period,
          currency: basis.currency,
          cost_view: basis.cost_view,
          basis_id: basis.id,
          benefit_slice: "entire evidenced charge",
          source_id: `${refs.get(baselineRef).sha256}:${entry.locator}`
        });
      }
      requireValue(
        lineLocators.size === leaf.resources.length,
        "Partial retail allocation unsupported; every line needed"
      );
      if (finance.current_ref) {
        const proposedLeaf = document(finance.proposed_ref, "retail");
        requireValue(
          isDeepStrictEqual2(
            leaf.resources.map((r) => [r.resource_id, r.charge_id, comparableLineUsage(r)]).sort(),
            proposedLeaf.resources.map((r) => [r.resource_id, r.charge_id, comparableLineUsage(r)]).sort()
          ) && isDeepStrictEqual2(leaf.assumptions, proposedLeaf.assumptions),
          "Replacement current/proposed charge slices, usage quantities, regions or assumptions differ"
        );
      }
    }
    derivedActions.push({
      id: action.id,
      ...action.disposition !== void 0 ? { disposition: action.disposition } : {},
      monthly_contribution: contribution,
      display_contribution: displayCost(contribution),
      currency: basis.currency,
      basis_id: basis.id,
      opportunity_key: opportunityKey,
      cost_inputs: [finance.current_ref, finance.proposed_ref].filter(Boolean).map((id) => ({
        evidence_id: id,
        monthly_total: sumCosts([document(id).monthly_total]),
        source_unit: document(id).assessment_basis.source_unit ?? "month",
        original_total: String(document(id).assessment_basis.original_total ?? document(id).monthly_total)
      })),
      ledger
    });
  }
  const contributions = new Map(derivedActions.map((a) => [a.id, a]));
  const scenarios = [];
  for (const scenario of data.scenarios) {
    const selections = /* @__PURE__ */ new Map();
    const alternativeGroups = /* @__PURE__ */ new Set();
    const usedOpportunities = /* @__PURE__ */ new Set();
    const ledger = [];
    const groups = /* @__PURE__ */ new Map();
    for (const selection of scenario.selections) {
      requireValue(actions.has(selection.action_id), "Unknown scenario action");
      requireValue(!selections.has(selection.action_id), "Duplicate scenario selection");
      selections.set(selection.action_id, selection);
    }
    requireValue(selections.size === actions.size, "Scenario must explicitly include/exclude every action");
    for (const action of actions.values()) {
      const selection = selections.get(action.id);
      const derived = contributions.get(action.id);
      const basis = bases.get(derived.basis_id);
      const groupKey = JSON.stringify(
        ["source_type", "currency", "period", "normalization", "cost_view", "tax", "licensing", "region"].map(
          (key) => basis[key]
        )
      );
      if (!groups.has(groupKey))
        groups.set(groupKey, { basis_ids: [], currency: basis.currency, included: [], excluded: [], conditional: [] });
      const group = groups.get(groupKey);
      if (!group.basis_ids.includes(basis.id)) group.basis_ids.push(basis.id);
      if (action.applicability === "conditional") group.conditional.push(action.id);
      if (!selection.included) {
        group.excluded.push({ action_id: action.id, reason: selection.reason });
        continue;
      }
      requireValue(action.applicability !== "unknown", "Unknown applicability must remain excluded");
      if (action.applicability === "conditional")
        requireValue(
          scenario.conditions.includes(action.condition),
          "Conditional action lacks named scenario condition"
        );
      requireValue(
        action.dependencies.every((id) => selections.get(id)?.included),
        "Included action requires its dependencies in the same scenario"
      );
      if (action.alternative_group) {
        requireValue(!alternativeGroups.has(action.alternative_group), "Mutually exclusive alternatives coexist");
        alternativeGroups.add(action.alternative_group);
      }
      if (derived.opportunity_key) {
        requireValue(!usedOpportunities.has(derived.opportunity_key), "Duplicate imported cost opportunity");
        usedOpportunities.add(derived.opportunity_key);
      }
      for (const entry of derived.ledger) {
        requireValue(
          !ledger.some(
            (other) => entry.resource_id === other.resource_id && (entry.charge_id === "*" || other.charge_id === "*" || entry.charge_id === other.charge_id)
          ),
          "Unsupported overlapping benefits/charges; an overlap group cannot waive deduplication"
        );
        ledger.push({ action_id: action.id, ...entry });
      }
      group.included.push(derived);
    }
    if (groups.size === 0) {
      const basis = data.bases[0];
      groups.set(basis.id, {
        basis_ids: [basis.id],
        currency: basis.currency,
        included: [],
        excluded: [],
        conditional: []
      });
    }
    const summaries = [];
    for (const group of groups.values()) {
      const quantified = group.included.filter((a) => a.monthly_contribution !== null);
      const positive = quantified.filter((a) => !a.monthly_contribution.startsWith("-"));
      const negative = quantified.filter((a) => a.monthly_contribution.startsWith("-"));
      const additions = quantified.length ? sumCosts(positive.map((a) => a.monthly_contribution)) : null;
      const savings = quantified.length ? negate(sumCosts(negative.map((a) => a.monthly_contribution))) : null;
      const net = quantified.length ? sumCosts(quantified.map((a) => a.monthly_contribution)) : null;
      const displayNet = displayCost(net);
      const displayedLines = quantified.map((a) => a.display_contribution);
      const reconciliation = displayNet === null ? null : sumCosts([displayNet, negate(sumCosts(displayedLines))]);
      const additionsReconciliation = additions === null ? null : sumCosts([displayCost(additions), negate(sumCosts(positive.map((a) => a.display_contribution)))]);
      const savingsReconciliation = savings === null ? null : sumCosts([displayCost(savings), sumCosts(negative.map((a) => a.display_contribution))]);
      summaries.push({
        basis_ids: group.basis_ids,
        currency: group.currency,
        additions,
        savings,
        net,
        display_additions: displayCost(additions),
        display_savings: displayCost(savings),
        display_net: displayNet,
        display_reconciliation: displayCost(reconciliation),
        display_additions_reconciliation: displayCost(additionsReconciliation),
        display_savings_reconciliation: displayCost(savingsReconciliation),
        quantified_count: quantified.length,
        unquantified_count: group.included.length - quantified.length,
        excluded_count: group.excluded.length,
        conditional_count: group.conditional.length,
        coverage: quantified.length === 0 ? "Not quantified" : "Quantified subset",
        included_action_ids: group.included.map((a) => a.id),
        excluded: group.excluded
      });
    }
    scenarios.push({ id: scenario.id, summaries, ledger });
  }
  return {
    schema_version: ACTION_REGISTER_VERSION,
    calculation_version: "1",
    rounding_policy: "Half away from zero to two decimals. Additions, savings magnitude and net each disclose rounded exact subtotal minus rounded line sum.",
    actions: derivedActions,
    scenarios
  };
}
function calculateAssessmentActionRegister(data, options = {}) {
  const errors = [];
  if (!validateShape(data)) errors.push(...validateShape.errors.map((e) => `${e.instancePath || "/"} ${e.message}`));
  if (errors.length) return { valid: false, errors };
  try {
    return { valid: true, errors, derived: calculateInternal(data, options) };
  } catch (error) {
    return { valid: false, errors: [error.message] };
  }
}
function validateAssessmentActionRegister(data, options = {}) {
  const result = calculateAssessmentActionRegister(data, options);
  return { valid: result.valid, errors: result.errors };
}
function checked(root, input, asOf) {
  instant(asOf);
  const expected = projectPath(root, ACTION_REGISTER_OUTPUTS.input);
  requireValue(path8.resolve(input) === expected, `Canonical input must be ${ACTION_REGISTER_OUTPUTS.input}`);
  const bytes = reader(root)(ACTION_REGISTER_OUTPUTS.input);
  const register = JSON.parse(bytes);
  const evidenceHashes = {};
  const result = calculateAssessmentActionRegister(register, { root, asOf, evidenceHashes });
  requireValue(result.valid, result.errors.join("; "));
  return {
    register,
    derived: result.derived,
    validated_evidence_hashes: evidenceHashes,
    source_sha256: digest(bytes),
    derived_sha256: digest(JSON.stringify(result.derived))
  };
}
function python(operation, root, input, asOf, payload, { staged = false, requireReadback = false, allowLegacyReadback = false } = {}) {
  const result = spawnSync(
    process.platform === "win32" ? "python" : "python3",
    [
      resolvePythonRenderer(),
      operation,
      "--root",
      root,
      "--input",
      input,
      "--as-of",
      asOf,
      ...staged ? ["--staged"] : [],
      ...requireReadback ? ["--require-readback"] : [],
      ...allowLegacyReadback ? ["--allow-legacy-readback"] : []
    ],
    { input: JSON.stringify(payload), encoding: "utf8", maxBuffer: 8 * 1024 * 1024, timeout: 12e4 }
  );
  requireValue(
    !result.error && result.status === 0,
    `Workbook ${operation} failed: ${result.error?.message ?? result.stderr ?? result.stdout}`
  );
  const output = JSON.parse(result.stdout);
  requireValue(output.valid, output.errors?.join("; ") ?? "Workbook readback failed");
  return output;
}
function sourceHashes(payload, root) {
  const hashes = {
    ...Object.fromEntries(payload.register.evidence_refs.map((ref) => [ref.path, ref.sha256])),
    ...payload.validated_evidence_hashes
  };
  const track = (relative) => {
    const normalized = nestedEvidencePath(root, relative);
    hashes[normalized] = digest(reader(root)(normalized));
  };
  for (const ref of payload.register.evidence_refs) {
    const doc = JSON.parse(reader(root)(ref.path));
    if (ref.kind === "cost") {
      for (const row of [...doc.evidence, ...doc.estimates, ...doc.opportunities]) {
        if (!row.provenance) continue;
        track(row.provenance.path);
        const provenance = JSON.parse(reader(root)(row.provenance.path));
        for (const basis of provenance.basis?.evidence_refs ?? []) track(basis.path);
        for (const entry of provenance.retail_api_evidence ?? []) track(entry.evidence_path);
      }
    }
    if (ref.kind === "retail") for (const entry of doc.retail_api_evidence ?? []) track(entry.evidence_path);
  }
  return hashes;
}
function validateAssessmentActionRegisterExport({ root, input, asOf }) {
  try {
    const payload = checked(root, input, asOf);
    const receipt = JSON.parse(reader(root)(ACTION_REGISTER_OUTPUTS.receipt));
    const toolPolicy = resolveToolSnapshotPolicy(receipt.tool_hashes);
    requireValue(
      receipt.schema_version === "action-register-export-v1" && receipt.source_sha256 === payload.source_sha256 && receipt.derived_sha256 === payload.derived_sha256 && toolPolicy.compatible && isDeepStrictEqual2(receipt.evidence_hashes, sourceHashes(payload, root)),
      "Stale export receipt/source/derivation hashes"
    );
    requireValue(
      receipt.output_hashes !== null && typeof receipt.output_hashes === "object" && !Array.isArray(receipt.output_hashes),
      "Receipt output contract mismatch"
    );
    const keys = Object.keys(receipt.output_hashes).sort();
    const hasReadback = Object.hasOwn(receipt.output_hashes, "readback");
    const expectedKeys = toolPolicy.readbackMode === "none" ? ["markdown", "workbook", "derived"].sort() : ["markdown", "workbook", "derived", "readback"].sort();
    requireValue(
      isDeepStrictEqual2(keys, expectedKeys) && (toolPolicy.readbackMode === "none" ? !hasReadback : hasReadback),
      "Receipt output contract mismatch"
    );
    for (const name of expectedKeys)
      requireValue(
        digest(reader(root)(ACTION_REGISTER_OUTPUTS[name])) === receipt.output_hashes[name],
        `Export hash mismatch: ${name}`
      );
    const saved = JSON.parse(reader(root)(ACTION_REGISTER_OUTPUTS.derived));
    requireValue(isDeepStrictEqual2(saved, payload.derived), "Derived sidecar mismatch");
    const readback = python("validate", root, input, asOf, payload, {
      requireReadback: hasReadback,
      allowLegacyReadback: toolPolicy.readbackMode === "legacy_full_rows"
    });
    requireValue(receipt.renderer_version === readback.renderer_version, "Renderer dependency version changed");
    return { valid: true, errors: [], receipt };
  } catch (error) {
    return { valid: false, errors: [error.message] };
  }
}
function renderAssessmentActionRegister({ root, input, asOf, overwrite = false }) {
  const payload = checked(root, input, asOf);
  const current = validateAssessmentActionRegisterExport({ root, input, asOf });
  if (current.valid) return current;
  for (const relative of [...Object.values(ACTION_REGISTER_OUTPUTS), ...Object.values(STAGED)])
    projectPath(root, relative, { missing: true });
  const pendingPath = projectPath(root, "_meta/action-register-export.pending.json", { missing: true });
  const finals = ["markdown", "workbook", "derived", "readback", "receipt"];
  let recovering = false;
  if (fs8.existsSync(pendingPath)) {
    const pending = readJson(pendingPath);
    recovering = pending.source_sha256 === payload.source_sha256 && pending.derived_sha256 === payload.derived_sha256 && isDeepStrictEqual2(pending.tool_hashes, toolHashes());
    if (recovering)
      for (const key of finals) {
        const file = projectPath(root, ACTION_REGISTER_OUTPUTS[key], { missing: true });
        if (fs8.existsSync(file))
          requireValue(
            [pending.previous_output_hashes?.[key], pending.next_output_hashes?.[key]].includes(
              digest(fs8.readFileSync(file))
            ),
            "Interrupted export contains an unowned conflicting file; explicit overwrite cannot be inferred"
          );
      }
    requireValue(
      recovering || overwrite,
      "Interrupted export has different owned inputs; explicit --overwrite required"
    );
  }
  requireValue(
    overwrite || recovering || finals.every((key) => !fs8.existsSync(projectPath(root, ACTION_REGISTER_OUTPUTS[key], { missing: true }))),
    "Existing conflicting/unverified export refused; explicit --overwrite required"
  );
  for (const relative of ["_meta", "assets"])
    fs8.mkdirSync(projectPath(root, relative, { missing: true }), { recursive: true });
  const lock = projectPath(root, "_meta/action-register-export.lock", { missing: true });
  if (fs8.existsSync(lock)) {
    const lease = readJson(lock);
    requireValue(Number.isInteger(lease.pid) && lease.pid > 0, "Export lock has invalid process identity");
    let alive = true;
    try {
      process.kill(lease.pid, 0);
    } catch (error) {
      if (error.code === "ESRCH") alive = false;
    }
    requireValue(
      !alive && (lease.source_sha256 === payload.source_sha256 || overwrite),
      "Export is locked by another process or stale inputs require explicit --overwrite"
    );
    fs8.unlinkSync(lock);
  }
  const handle = fs8.openSync(lock, "wx");
  try {
    fs8.writeFileSync(handle, JSON.stringify({ pid: process.pid, source_sha256: payload.source_sha256 }));
    const provenance = {
      source_sha256: payload.source_sha256,
      derived_sha256: payload.derived_sha256,
      tool_hashes: toolHashes(),
      evidence_hashes: sourceHashes(payload, root)
    };
    const previousOutputHashes = Object.fromEntries(
      finals.flatMap((key) => {
        const file = projectPath(root, ACTION_REGISTER_OUTPUTS[key], { missing: true });
        return fs8.existsSync(file) ? [[key, digest(fs8.readFileSync(file))]] : [];
      })
    );
    writeJson(pendingPath, { ...provenance, previous_output_hashes: previousOutputHashes });
    const rendered = python("render", root, input, asOf, payload, { staged: true });
    python("validate", root, input, asOf, payload, { staged: true, requireReadback: true });
    const refreshed = checked(root, input, asOf);
    requireValue(
      refreshed.source_sha256 === payload.source_sha256 && refreshed.derived_sha256 === payload.derived_sha256 && isDeepStrictEqual2(sourceHashes(refreshed, root), provenance.evidence_hashes),
      "Source changed during export; no publication"
    );
    const stagedDerived = projectPath(root, "_meta/action-register-staged-derived.json", { missing: true });
    writeJson(stagedDerived, payload.derived);
    const outputHashes = {
      markdown: digest(reader(root)(STAGED.markdown)),
      workbook: digest(reader(root)(STAGED.workbook)),
      derived: digest(fs8.readFileSync(stagedDerived)),
      readback: digest(reader(root)(STAGED.readback))
    };
    const receipt = {
      schema_version: "action-register-export-v1",
      generated_at: payload.register.generated_at,
      ...provenance,
      renderer_version: rendered.renderer_version,
      output_hashes: outputHashes
    };
    const stagedReceipt = projectPath(root, "_meta/action-register-staged-receipt.json", { missing: true });
    writeJson(stagedReceipt, receipt);
    writeJson(pendingPath, {
      ...provenance,
      previous_output_hashes: previousOutputHashes,
      next_output_hashes: { ...outputHashes, receipt: digest(fs8.readFileSync(stagedReceipt)) }
    });
    for (const key of finals) {
      const file = projectPath(root, ACTION_REGISTER_OUTPUTS[key], { missing: true });
      requireValue(
        fs8.existsSync(file) ? digest(fs8.readFileSync(file)) === previousOutputHashes[key] : previousOutputHashes[key] === void 0,
        "Output changed concurrently during export; no publication"
      );
    }
    for (const key of ["markdown", "workbook", "readback"])
      fs8.renameSync(projectPath(root, STAGED[key]), projectPath(root, ACTION_REGISTER_OUTPUTS[key], { missing: true }));
    fs8.renameSync(stagedDerived, projectPath(root, ACTION_REGISTER_OUTPUTS.derived, { missing: true }));
    fs8.renameSync(stagedReceipt, projectPath(root, ACTION_REGISTER_OUTPUTS.receipt, { missing: true }));
    const result = validateAssessmentActionRegisterExport({ root, input, asOf });
    requireValue(result.valid, result.errors.join("; "));
    fs8.unlinkSync(pendingPath);
    return result;
  } finally {
    fs8.closeSync(handle);
    fs8.unlinkSync(lock);
    for (const relative of Object.values(STAGED)) {
      const target = projectPath(root, relative, { missing: true });
      if (fs8.existsSync(target)) fs8.unlinkSync(target);
    }
  }
}
function runAssessmentActionRegisterCli(args = process.argv.slice(2)) {
  try {
    const { positionals, values } = parseArgs5({
      args,
      allowPositionals: true,
      options: {
        input: { type: "string" },
        root: { type: "string" },
        "as-of": { type: "string" },
        overwrite: { type: "boolean" },
        help: { type: "boolean" }
      }
    });
    if (values.help) {
      console.log(
        "Offline: assessment-action-register.mjs validate|calculate|render|validate-export --input PROJECT/contracts/assessment-action-register.json --root PROJECT --as-of ISO [render --overwrite]. JSON stdout; no actions executed."
      );
      return 0;
    }
    const [operation, ...extra] = positionals;
    requireValue(
      ["validate", "calculate", "render", "validate-export"].includes(operation) && !extra.length && values.input && values.root && values["as-of"] && (!values.overwrite || operation === "render"),
      "Expected operation, --input, --root and --as-of; --overwrite is render-only"
    );
    const options = {
      root: path8.resolve(values.root),
      input: path8.resolve(values.input),
      asOf: values["as-of"],
      overwrite: values.overwrite
    };
    let result;
    if (operation === "render") result = renderAssessmentActionRegister(options);
    else if (operation === "validate-export") result = validateAssessmentActionRegisterExport(options);
    else {
      const payload = checked(options.root, options.input, options.asOf);
      result = { valid: true, errors: [], ...operation === "calculate" ? payload : {} };
    }
    console.log(JSON.stringify(result));
    return result.valid ? 0 : 1;
  } catch (error) {
    console.log(JSON.stringify({ valid: false, errors: [error.message] }));
    return 1;
  }
}
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path8.basename(process.argv[1]) === "assessment-action-register.mjs" && path8.resolve(process.argv[1]) === fileURLToPath7(import.meta.url))
  process.exit(runAssessmentActionRegisterCli());
export {
  ACTION_REGISTER_OUTPUTS,
  ACTION_REGISTER_VERSION,
  calculateAssessmentActionRegister,
  digest,
  displayCost,
  projectPath,
  renderAssessmentActionRegister,
  runAssessmentActionRegisterCli,
  safeEvidenceUrl,
  validateAssessmentActionRegister,
  validateAssessmentActionRegisterExport
};
