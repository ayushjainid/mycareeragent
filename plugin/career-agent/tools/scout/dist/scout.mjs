import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url); // Built from tools/scout/src: npm run build
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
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

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = Symbol.for("yaml.alias");
    var DOC = Symbol.for("yaml.document");
    var MAP = Symbol.for("yaml.map");
    var PAIR = Symbol.for("yaml.pair");
    var SCALAR = Symbol.for("yaml.scalar");
    var SEQ = Symbol.for("yaml.seq");
    var NODE_TYPE = Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar;
    exports.isSeq = isSeq;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity = require_identity();
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path) {
      const ctrl = callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visit_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path) {
      const ctrl = await callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visitAsync_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key, node, path);
      if (identity.isMap(node))
        return visitor.Map?.(key, node, path);
      if (identity.isSeq(node))
        return visitor.Seq?.(key, node, path);
      if (identity.isPair(node))
        return visitor.Pair?.(key, node, path);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key, node, path);
      if (identity.isAlias(node))
        return visitor.Alias?.(key, node, path);
      return void 0;
    }
    function replaceNode(key, path, node) {
      const parent = path[path.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag2) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag2.startsWith(prefix))
            return handle + escapeTagName(tag2.substring(prefix.length));
        }
        return tag2[0] === "!" ? tag2 : `!<${tag2}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity.isAlias(node) || identity.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        if (found && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found);
          if (!data) {
            toJS.toJS(found, null, ctx);
            data = anchors2.get(found);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source = this.resolve(ctx.doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key, ...rest2] = path;
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.addIn(rest2, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest2, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest2}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key, ...rest2] = path;
        if (rest2.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest2);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest2}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key, ...rest2] = path;
        const node = this.get(key, true);
        if (rest2.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest2, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key, ...rest2] = path;
        if (rest2.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity.isCollection(node) ? node.hasIn(rest2) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key, ...rest2] = path;
        if (rest2.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.setIn(rest2, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest2, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest2}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str6) => str6.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str6, indent, comment) => str6.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str6.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text.length <= endStep)
        return text;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text;
      if (onFold)
        onFold();
      let res = text.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold2 = folds[i2];
        const end2 = folds[i2 + 1] || text.length;
        if (fold2 === 0)
          res = `
${indent}${text.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold2])
            res += `${text[fold2]}\\`;
          res += `
${indent}${text.slice(fold2 + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text[++i];
        } else {
          do {
            ch = text[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str6) => /^(%|---|\.\.\.)/m.test(str6);
    function lineLengthOverLimit(str6, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str6.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str6[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str6 = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str6 += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str6 += json.slice(start, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str6 += "\\0";
                    break;
                  case "0007":
                    str6 += "\\a";
                    break;
                  case "000b":
                    str6 += "\\v";
                    break;
                  case "001b":
                    str6 += "\\e";
                    break;
                  case "0085":
                    str6 += "\\N";
                    break;
                  case "00a0":
                    str6 += "\\_";
                    break;
                  case "2028":
                    str6 += "\\L";
                    break;
                  case "2029":
                    str6 += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str6 += "\\x" + code.substr(2);
                    else
                      str6 += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str6 += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str6 += "\n";
                  i += 2;
                }
                str6 += indent;
                if (json[i + 2] === " ")
                  str6 += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str6 = start ? str6 + json.slice(start) : json;
      return implicitKey ? str6 : foldFlowLines.foldFlowLines(str6, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str6 = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag2) => tag2.default && tag2.tag !== "tag:yaml.org,2002:str" && tag2.test?.test(str6);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str6 : foldFlowLines.foldFlowLines(str6, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag2 = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag2)
        props.push(doc.directives.tagString(tag2));
      return props.join(" ");
    }
    function stringify(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str6 = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str6;
      return identity.isScalar(node) || str6[0] === "{" || str6[0] === "[" ? `${props} ${str6}` : `${props}
${ctx.indent}${str6}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str6 = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str6.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str6 === "" ? "?" : explicitKey ? `? ${str6}` : str6;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str6 = `? ${str6}`;
        if (keyComment && !keyCommentDone) {
          str6 += stringifyComment.lineComment(str6, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str6;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str6 += stringifyComment.lineComment(str6, ctx.indent, commentString(keyComment));
        str6 = `? ${str6}
${indent}:`;
      } else {
        str6 = `${str6}:`;
        if (keyComment)
          str6 += stringifyComment.lineComment(str6, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str6.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str6 += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str6 += stringifyComment.lineComment(str6, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str6;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag2) => tag2.tag === merge.tag && tag2.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key) && ctx?.doc) {
        const strCtx = stringify.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity.isNode(key))
          key = key.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify2(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str7 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str7 += stringifyComment.lineComment(str7, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str7);
      }
      let str6;
      if (lines.length === 0) {
        str6 = flowChars.start + flowChars.end;
      } else {
        str6 = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line = lines[i];
          str6 += line ? `
${indent}${line}` : "\n";
        }
      }
      if (comment) {
        str6 += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str6;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str6 = stringify.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str6.includes("\n"));
        if (i < items.length - 1) {
          str6 += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str6.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str6 += ",";
          }
        }
        if (comment)
          str6 += stringifyComment.lineComment(str6, itemIndent, commentString(comment));
        lines.push(str6);
        linesAtValue = lines.length;
      }
      const { start, end } = flowChars;
      if (lines.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str6 = start;
          for (const line of lines)
            str6 += line ? `
${indentStep}${indent}${line}` : "\n";
          return `${str6}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str6) => str6,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str6) => new Scalar.Scalar(str6[0] === "t" || str6[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag: tag2, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num5 = typeof value === "number" ? value : Number(value);
      if (!isFinite(num5))
        return isNaN(num5) ? ".nan" : num5 < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag2 || tag2 === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str6) => str6.slice(-3).toLowerCase() === "nan" ? NaN : str6[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str6) => parseFloat(str6),
      stringify(node) {
        const num5 = Number(node.value);
        return isFinite(num5) ? num5.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str6) {
        const node = new Scalar.Scalar(parseFloat(str6));
        const dot = str6.indexOf(".");
        if (dot !== -1 && str6[str6.length - 1] === "0")
          node.minFractionDigits = str6.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str6, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str6) : parseInt(str6.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str6, _onError, opt) => intResolve(str6, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str6, _onError, opt) => intResolve(str6, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str6, _onError, opt) => intResolve(str6, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str6) => str6,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str6) => str6 === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str6, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str6) : parseInt(str6, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str6) => parseFloat(str6),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str6, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str6)}`);
        return str6;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str6 = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str6.length);
          for (let i = 0; i < str6.length; ++i)
            buffer[i] = str6.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str6;
        if (typeof node_buffer.Buffer === "function") {
          str6 = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str6 = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str6.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str6.substr(o, lineWidth);
          }
          str6 = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str6 }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str6) => str6.slice(-3).toLowerCase() === "nan" ? NaN : str6[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str6) => parseFloat(str6.replace(/_/g, "")),
      stringify(node) {
        const num5 = Number(node.value);
        return isFinite(num5) ? num5.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str6) {
        const node = new Scalar.Scalar(parseFloat(str6.replace(/_/g, "")));
        const dot = str6.indexOf(".");
        if (dot !== -1) {
          const f = str6.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str6, offset, radix, { intAsBigInt }) {
      const sign = str6[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str6 = str6.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str6 = `0b${str6}`;
            break;
          case 8:
            str6 = `0o${str6}`;
            break;
          case 16:
            str6 = `0x${str6}`;
            break;
        }
        const n2 = BigInt(str6);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str6, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str6 = value.toString(radix);
        return value < 0 ? "-" + prefix + str6.substr(1) : prefix + str6;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str6, _onError, opt) => intResolve(str6, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str6, _onError, opt) => intResolve(str6, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str6, _onError, opt) => intResolve(str6, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str6, _onError, opt) => intResolve(str6, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str6, asBigInt) {
      const sign = str6[0];
      const parts = sign === "-" || sign === "+" ? str6.substring(1) : str6;
      const num5 = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num5(60) + num5(p), num5(0));
      return sign === "-" ? num5(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num5 = (n) => n;
      if (typeof value === "bigint")
        num5 = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num5(-1);
      }
      const _60 = num5(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str6, _onError, { intAsBigInt }) => parseSexagesimal(str6, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str6) => parseSexagesimal(str6, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str6) {
        const match = str6.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag2 of customTags)
          tags = tags.concat(tag2);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag2) => {
        const tagObj = typeof tag2 === "string" ? tagsByName[tag2] : tag2;
        if (!tagObj) {
          const tagName = JSON.stringify(tag2);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag: tag2 } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag2, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message) {
        super();
        this.name = name;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line, col } = error.linePos[0];
      error.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error.linePos[1];
        if (end?.line === line && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag2 = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag2)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag2)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag2 = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag2)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag: tag2,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag2) {
      const NodeClass = tag2?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag2) {
      const NodeClass = tag2?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep + cb;
              sep = "";
              break;
            }
            case "newline":
              if (comment)
                sep += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag2) {
      const isMap = fc.start.source === "{";
      const fcName = isMap ? "flow map" : "flow sequence";
      const NodeClass = tag2?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap && !sep && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap && !props.found && ctx.options.strict) {
              if (sep)
                for (const st of sep) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag2) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag2) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag2) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag2);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag2 = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag2) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag2 = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag2);
      const res = tag2.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag2?.format)
        node.format = tag2.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep === " ")
            sep = "\n";
          else if (!prevMoreIndented && sep === "\n")
            sep = "\n\n";
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep === "\n")
            value += "\n";
          else
            sep = "\n";
        } else {
          value += sep + content;
          sep = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source) {
      const line = /(.*?)\r?\n/sy;
      let match = line.exec(source);
      if (!match)
        return source;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep = " ";
      let pos = line.lastIndex;
      while (match = line.exec(source)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + lm;
          sep = " ";
        }
        pos = line.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold: fold2, offset } = foldNewline(source, i);
          res += fold2;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold2 = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold2 += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold2)
        fold2 = " ";
      return { fold: fold2, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag2;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag2 = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag2 = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag2 = findScalarTagByTest(ctx, value, token, onError);
      else
        tag2 = ctx.schema[identity.SCALAR];
      let scalar;
      try {
        const res = tag2.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag2.format)
        scalar.format = tag2.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag2 of schema.tags) {
        if (!tag2.collection && tag2.tag === tagName) {
          if (tag2.default && tag2.test)
            matchWithTest.push(tag2);
          else
            return tag2;
        }
      }
      for (const tag2 of matchWithTest)
        if (tag2.test?.test(value))
          return tag2;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag2 = schema.tags.find((tag3) => (tag3.default === true || atKey && tag3.default === "key") && tag3.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag3) => tag3.default && tag3.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag2.tag !== compat.tag) {
          const ts = directives.tagString(tag2.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag2;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag: tag2 } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag2)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag2, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag2 ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag: tag2, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag2, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context2) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context2;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context2.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context2 = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context2;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep)
        for (const st of sep)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field, index] of path) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path) => {
      const parent = visit.itemAtPath(cst, path.slice(0, -1));
      const field = path[path.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM2 = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM2:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM2:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM2;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list, type) {
      for (let i = 0; i < list.length; ++i)
        if (list[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list) {
      for (let i = 0; i < list.length; ++i) {
        switch (list[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep;
          if (scalar.end) {
            sep = scalar.end;
            sep.push(this.sourceToken);
            delete scalar.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep = it.sep;
                  sep.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep = fc.end.splice(1, fc.end.length);
            sep.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// src/cli.ts
import { existsSync as existsSync3, readdirSync, readFileSync as readFileSync3, statSync } from "node:fs";
import { join as join3 } from "node:path";

// src/core/postingLanguage.ts
var STOPWORDS = {
  en: new Set("the and of to in a is for with you we our will on are as be your this that or an at by from have who can team work about".split(" ")),
  it: new Set("il la di che e per con del della delle dei degli un una sono nel nella nostro nostra nostri siamo lavoro esperienza competenze sarai ti tuo tua anche come pi\xF9 gli le lo da al alla alle ai si cerchiamo requisiti".split(" "))
};
function detectLanguage(text) {
  const words2 = text.toLowerCase().normalize("NFC").match(/[\p{L}']+/gu) ?? [];
  if (words2.length < 12) return "other";
  const share = (lang) => words2.filter((w) => STOPWORDS[lang].has(w)).length / words2.length;
  const en = share("en"), it = share("it");
  if (it > 0.08 && it > en * 1.2) return "it";
  if (en > 0.08 && en > it * 1.2) return "en";
  return "other";
}

// src/core/skills.ts
var STARTER_SKILLS = [
  // Software and data
  { canonical: "python" },
  { canonical: "java" },
  { canonical: "javascript", aliases: ["ecmascript"] },
  { canonical: "typescript" },
  { canonical: "go", aliases: ["golang"], exact: ["Go"], matchCanonical: false },
  { canonical: "rust" },
  { canonical: "c++", aliases: ["cpp"] },
  { canonical: "c#", aliases: ["csharp", ".net", "dotnet"] },
  { canonical: "sql", aliases: ["postgres", "postgresql", "mysql"] },
  { canonical: "react", aliases: ["react.js", "reactjs"], exact: ["React"], matchCanonical: false },
  { canonical: "node.js", aliases: ["nodejs"] },
  { canonical: "kubernetes", aliases: ["k8s"] },
  { canonical: "docker" },
  { canonical: "aws", aliases: ["amazon web services"] },
  { canonical: "gcp", aliases: ["google cloud"] },
  { canonical: "azure" },
  { canonical: "terraform" },
  { canonical: "machine learning", aliases: ["ml", "apprendimento automatico"] },
  { canonical: "deep learning" },
  { canonical: "pytorch" },
  { canonical: "tensorflow" },
  { canonical: "spark", aliases: ["apache spark", "pyspark"], exact: ["Spark"], matchCanonical: false },
  { canonical: "airflow", aliases: ["apache airflow"] },
  { canonical: "data modeling", aliases: ["data modelling"] },
  { canonical: "statistics" },
  { canonical: "a/b testing", aliases: ["ab testing", "experimentation"] },
  { canonical: "distributed systems" },
  { canonical: "system design" },
  { canonical: "ci/cd" },
  { canonical: "kotlin" },
  { canonical: "scala" },
  { canonical: "swift", exact: ["Swift"], matchCanonical: false },
  { canonical: "php" },
  { canonical: "ruby", aliases: ["ruby on rails", "rails"] },
  { canonical: "kafka", aliases: ["apache kafka"] },
  { canonical: "graphql" },
  { canonical: "grpc" },
  { canonical: "spring", aliases: ["spring boot"], exact: ["Spring"], matchCanonical: false },
  { canonical: "django" },
  { canonical: "redis" },
  { canonical: "mongodb", aliases: ["mongo"] },
  { canonical: "elasticsearch", aliases: ["opensearch"] },
  { canonical: "snowflake", exact: ["Snowflake"], matchCanonical: false },
  { canonical: "dbt", exact: ["dbt", "DBT"], matchCanonical: false },
  { canonical: "microservices", aliases: ["microservizi", "micro-services"] },
  // Product, design, marketing, sales
  { canonical: "product management", aliases: ["product manager"] },
  { canonical: "roadmapping", aliases: ["roadmap", "roadmaps"] },
  { canonical: "user research" },
  { canonical: "figma" },
  { canonical: "ux design", aliases: ["user experience design"] },
  { canonical: "seo", aliases: ["search engine optimization", "search engine optimisation"] },
  { canonical: "content marketing" },
  { canonical: "salesforce" },
  { canonical: "account management" },
  { canonical: "negotiation" },
  // Finance and operations
  { canonical: "financial modeling", aliases: ["financial modelling"] },
  { canonical: "excel", aliases: ["microsoft excel", "ms excel"], exact: ["Excel"], matchCanonical: false },
  { canonical: "accounting" },
  { canonical: "gaap", aliases: ["us gaap"] },
  { canonical: "ifrs" },
  { canonical: "project management" },
  { canonical: "agile", aliases: ["scrum", "kanban"] },
  { canonical: "stakeholder management" },
  // Healthcare and regulated professions
  { canonical: "registered nurse", exact: ["RN"] },
  { canonical: "patient care" },
  { canonical: "bls certification", aliases: ["basic life support"], exact: ["BLS"] },
  { canonical: "acls", aliases: ["advanced cardiovascular life support"] },
  { canonical: "electronic health records", aliases: ["ehr", "emr"], exact: ["Epic"] },
  // Languages and general
  { canonical: "english" },
  { canonical: "german" },
  { canonical: "french" },
  { canonical: "dutch" },
  { canonical: "spanish" },
  { canonical: "communication", aliases: ["communication skills"] },
  { canonical: "leadership", aliases: ["people management", "team leadership"] }
];
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}
function boundary(terms, flags) {
  const body = [...terms].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|");
  return new RegExp(`(?<![A-Za-z0-9])(?:${body})(?![A-Za-z0-9+#])`, flags);
}
function compileSkills(entries = STARTER_SKILLS) {
  return entries.map((e) => {
    const insensitive = [...e.matchCanonical === false ? [] : [e.canonical], ...e.aliases ?? []];
    const patterns = [];
    if (insensitive.length) patterns.push(boundary(insensitive, "i"));
    if (e.exact?.length) patterns.push(boundary(e.exact, ""));
    return { canonical: e.canonical, patterns };
  });
}
var DEFAULT_COMPILED = compileSkills();
function findSkills(text, compiled = DEFAULT_COMPILED) {
  const found = /* @__PURE__ */ new Set();
  for (const s of compiled) if (s.patterns.some((p) => p.test(text))) found.add(s.canonical);
  return [...found];
}
var END = String.raw`(?=[\s:.,!?()–—-]|$)`;
var MUST_HEADING = new RegExp(
  String.raw`^(?:#+\s*)?(requirements|qualifications|minimum qualifications|basic qualifications|what you(?:'|’)ll need|what we(?:'|’)re looking for|you have|must[- ]haves?|required skills|about you` + // Italian
  String.raw`|requisiti(?: richiesti| minimi| essenziali| tecnici)?|competenze(?: richieste| tecniche| e requisiti)?|conoscenze(?: richieste| tecniche)?|cosa cerchiamo|chi cerchiamo|il candidato ideale|la persona ideale|profilo ricercato|il tuo profilo|cosa ti serve|cosa porti)` + END,
  "i"
);
var NICE_HEADING = new RegExp(
  String.raw`^(?:#+\s*)?(nice[- ]to[- ]haves?|preferred(?: qualifications)?|bonus(?: points)?|pluses|desired(?: skills)?|it(?:'|’)s a plus` + String.raw`|gradit[oaie](?: anche)?|requisiti preferenziali|titoli preferenziali|costituisc(?:e|ono) titolo preferenziale|(?:sar[aà]|saranno) considerat[oaie] (?:un )?plus|plus|punti bonus)` + END,
  "i"
);
var OTHER_HEADING = new RegExp(
  String.raw`^(?:#+\s*)?(responsibilities|what you(?:'|’)ll do|about (?:the )?(?:role|team|us|company)|benefits|perks|compensation|our values|why join` + String.raw`|responsabilit[aà]|mansioni|attivit[aà]|principali attivit[aà]|cosa farai|di cosa ti occuperai|il ruolo|chi siamo|l'azienda|la nostra azienda|offriamo|cosa offriamo|perch[eé] unirti|benefit)` + END,
  "i"
);
function sectionise(text) {
  let current = "none";
  const out2 = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const short = line.length <= 60;
    if (short && MUST_HEADING.test(line)) current = "must";
    else if (short && NICE_HEADING.test(line)) current = "nice";
    else if (short && OTHER_HEADING.test(line)) current = "other";
    out2.push({ section: current, line });
  }
  return out2;
}
var YEARS = /(\d{1,2})\s*\+?\s*(?:(?:-|–|to|a)\s*\d{1,2}\s*)?(?:\+\s*)?(?:years?|anni|anno)\b/i;
function inferSeniorityFromTitle(title) {
  const t = title.toLowerCase();
  if (/\b(chief|vp|vice president|director|head of|direttore|direttrice)\b/.test(t)) return "executive";
  if (/\b(staff|principal|lead|manager|responsabile|team leader)\b/.test(t)) return "lead";
  if (/\b(senior|sr\.?|esperto|esperta)\b/.test(t)) return "senior";
  if (/\b(intern|internship|graduate|new grad|junior|jr\.?|entry|associate|apprentice|stage|stagista|tirocinio|tirocinante|neolaureat[oa])\b/.test(t))
    return "entry";
  return "mid";
}
var NEGATIVE_SPONSORSHIP = [
  /\b(?:unable|not able|cannot|can(?:'|’)t|won(?:'|’)t|will not|do not|does not|don(?:'|’)t|are not able to|is not able to)\s+(?:to\s+)?(?:provide|offer|support)?\s*(?:visa\s+|immigration\s+|work\s+)?sponsor(?:ship)?/i,
  /\bwithout (?:the need for |requiring )?(?:current or future )?(?:visa |employer |immigration )?sponsorship\b/i,
  /\bno (?:visa |immigration )?sponsorship\b/i,
  /\bsponsorship (?:is )?not (?:available|offered|provided)\b/i,
  // Europe: the right to work is required up front.
  /\bmust (?:already )?(?:have|hold) (?:the |a )?(?:full |valid )?(?:right to work|work(?:ing)? permit|stamp 4)(?: in| for)? (?:ireland|italy|the eu|the eea|europe|the uk)\b/i,
  /\b(?:eu|eea) (?:citizenship|work permit|right to work) (?:is )?(?:required|mandatory)\b/i,
  /\bnon (?:offriamo|forniamo|prevediamo|è prevista|e prevista) (?:la )?(?:sponsorizzazione|sponsorship|supporto per il visto)\b/i,
  /(?:^|[\s(])(?:è|e) richiest[oa] (?:il |un |la )?(?:regolare )?(?:permesso di (?:lavoro|soggiorno)|cittadinanza (?:italiana|europea|ue))\b/i
];
var POSITIVE_SPONSORSHIP = [
  /\bvisa sponsorship (?:is )?(?:available|offered|provided)\b/i,
  /\bwe (?:will|can|do) sponsor\b/i,
  /\bsponsorship (?:is )?(?:available|offered|provided)\b/i,
  /\bopen to sponsoring\b/i,
  /\b(?:critical skills|general) employment permit\b/i,
  /\b(?:we|can) (?:support|sponsor) (?:an? )?(?:employment|work) permits?\b/i,
  /\b(?:eu )?blue card (?:support|sponsorship)\b/i,
  /\b(?:sponsorizzazione|supporto) (?:per il |del )?visto\b/i,
  /\bcarta blu\b/i
];
function sponsorshipSignal(text) {
  if (NEGATIVE_SPONSORSHIP.some((r) => r.test(text))) return "negative";
  if (POSITIVE_SPONSORSHIP.some((r) => r.test(text))) return "positive";
  return "none";
}
function extractRequirements(title, description, compiled = DEFAULT_COMPILED) {
  const lines = sectionise(description);
  const hasSections = lines.some((l) => l.section === "must" || l.section === "nice");
  const must = /* @__PURE__ */ new Set();
  const nice = /* @__PURE__ */ new Set();
  let minYears = null;
  for (const { section, line } of lines) {
    const skills = findSkills(line, compiled);
    if (!hasSections || section === "must") skills.forEach((s) => must.add(s));
    else if (section === "nice") skills.forEach((s) => nice.add(s));
    if (!hasSections || section === "must") {
      const y = YEARS.exec(line);
      if (y?.[1]) {
        const n = Number(y[1]);
        if (n > 0 && n <= 30) minYears = minYears === null ? n : Math.min(minYears, n);
      }
    }
  }
  for (const s of must) nice.delete(s);
  return {
    mustHave: [...must].sort(),
    niceToHave: [...nice].sort(),
    minYears,
    seniority: inferSeniorityFromTitle(title),
    sponsorshipSignal: sponsorshipSignal(description),
    postingLanguage: detectLanguage(`${title}
${description}`)
  };
}

// src/core/names.ts
var SUFFIXES = /* @__PURE__ */ new Set([
  "INC",
  "INCORPORATED",
  "LLC",
  "L L C",
  "LTD",
  "LIMITED",
  "CORP",
  "CORPORATION",
  "CO",
  "COMPANY",
  "LP",
  "LLP",
  "PLC",
  "PC",
  "PLLC",
  "GMBH",
  "AG",
  "BV",
  "NV",
  "SA",
  "SAS",
  "SARL",
  "SRL",
  "PTY",
  "ULC",
  "THE"
]);
function normalizeCompanyName(name) {
  const cleaned = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\./g, "").replace(/&/g, " AND ").replace(/[^A-Z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const tokens = cleaned.split(" ").filter(Boolean);
  while (tokens.length > 1 && SUFFIXES.has(tokens[tokens.length - 1])) tokens.pop();
  if (tokens.length > 1 && tokens[0] === "THE") tokens.shift();
  return tokens.join(" ");
}

// src/core/pay.ts
var CURRENCY_TOKENS = [
  [/^(?:CA\$|C\$|CAD)/i, "CAD"],
  [/^(?:A\$|AUD)/i, "AUD"],
  [/^(?:US\$|USD|\$)/i, "USD"],
  [/^(?:£|GBP)/i, "GBP"],
  [/^(?:€|EUR)/i, "EUR"]
];
var RANGE = /(CA\$|C\$|US\$|A\$|\$|£|€|USD|CAD|GBP|EUR|AUD)\s?(\d{1,3}(?:[,.\s]\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s?(k|K)?\s*(?:-|–|—|to)\s*(?:CA\$|C\$|US\$|A\$|\$|£|€|USD|CAD|GBP|EUR|AUD)?\s?(\d{1,3}(?:[,.\s]\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s?(k|K)?/;
function toNumber(raw, k) {
  let s = raw.replace(/\s/g, "");
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, "");
  else s = s.replace(/,/g, "");
  const n = Number(s);
  return k ? n * 1e3 : n;
}
var NUM = String.raw`(\d{1,3}(?:[.\s]\d{3})+|\d{2,6})`;
var RAL = new RegExp(String.raw`\b(?:RAL|retribuzione(?: annua)?(?: lorda)?|stipendio(?: annuo)?(?: lordo)?|compenso(?: annuo)?(?: lordo)?)\b[^\d€\n]{0,25}(?:€\s?)?` + NUM + String.raw`\s?(k)?\s*(?:€|euro|eur)?\s*(?:-|–|—|a|fino a|e)\s*(?:€\s?)?` + NUM + String.raw`\s?(k)?`, "i");
var EURO_AFTER = new RegExp(NUM + String.raw`\s?(k)?\s*(?:€|euro|EUR)?\s*(?:-|–|—)\s*` + NUM + String.raw`\s?(k)?\s*(?:€|euro\b|EUR\b)`, "i");
function parseItalian(text) {
  const ral = RAL.exec(text);
  const m = ral ?? EURO_AFTER.exec(text);
  if (!m) return null;
  const [, a, k1, b, k2] = m;
  const k = Boolean(k1 || k2);
  const scale = (raw, hasK) => {
    const n = toNumber(raw, hasK);
    return ral && n < 1e3 ? n * 1e3 : n;
  };
  let min = scale(a, Boolean(k1) || k), max = scale(b, Boolean(k2) || k);
  if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max <= 0) return null;
  if (min > max) [min, max] = [max, min];
  if (max < 1e4 || max > 2e6) return null;
  return { min, max, currency: "EUR", period: "year", source: "text" };
}
function parsePayFromText(text) {
  const m = RANGE.exec(text);
  if (!m) return parseItalian(text);
  const [, cur, a, k1, b, k2] = m;
  const currency = CURRENCY_TOKENS.find(([re]) => re.test(cur ?? ""))?.[1] ?? null;
  const bothK = Boolean(k1 || k2);
  let min = toNumber(a, Boolean(k1) || bothK && !k1 && Number(a) < 1e3);
  let max = toNumber(b, Boolean(k2) || bothK && !k2 && Number(b) < 1e3);
  if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max <= 0) return null;
  if (min > max) [min, max] = [max, min];
  const after = text.slice(m.index + m[0].length, m.index + m[0].length + 40).toLowerCase();
  let period = "unknown";
  if (/(per|an|\/)\s*(hour|hr)\b|hourly/.test(after)) period = "hour";
  else if (/(per|a|\/)\s*month|monthly/.test(after)) period = "month";
  else if (/(per|a|\/)\s*(year|yr|annum)|annual|annually|yearly/.test(after) || max >= 2e4) period = "year";
  if (/^\s*(million|billion|mm|bn|m\b|b\b)/.test(after)) return null;
  if (period === "unknown" && max < 1e3) return null;
  if (period === "year" && (max < 1e4 || max > 2e6)) return null;
  if (period === "hour" && max > 1e3) return null;
  return { min, max, currency, period, source: "text" };
}

// src/core/postingGuard.ts
var EXCERPT = 120;
var LINE_MAX = 200;
var ZERO_WIDTH = "\u200B\u200C\u200D\u2060\u2061\u2062\u2063\u2064";
var BIDI = "\u200E\u200F\u202A\u202B\u202C\u202D\u202E\u2066\u2067\u2068\u2069";
var BIDI_TAMPER = "\u202D\u202E\u2066\u2067\u2068\u2069";
var FORMAT = "\xAD\u2028\u2029";
var BOM = "\uFEFF";
var TAG_RUN = /[\u{E0000}-\u{E007F}]+/gu;
var TAG_CHAR = /[\u{E0000}-\u{E007F}]/u;
var RGI_TAG_FLAG = /\u{1F3F4}\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073})\u{E007F}/gu;
var VARIATION = /[︀-️\u{E0100}-\u{E01EF}]/gu;
var VARIATION_RUN = /[︀-️\u{E0100}-\u{E01EF}]{2,}/gu;
var INVISIBLE = /* @__PURE__ */ new Set([...ZERO_WIDTH, ...BIDI, ...FORMAT, BOM]);
var HIDDEN_STYLE = new RegExp(
  String.raw`(?:^|;)\s*(?:display\s*:\s*none` + String.raw`|visibility\s*:\s*(?:hidden|collapse)` + String.raw`|opacity\s*:\s*0(?![.\d]*[1-9])` + String.raw`|font-size\s*:\s*(?:0(?:\.0+)?(?:px|pt|em|rem|%)?(?![\d.])|[012](?:\.\d+)?px(?![\w.%]))` + String.raw`|transform\s*:[^;]*\bscale(?:[XYZ]|3d)?\(\s*0(?![.\d]*[1-9])` + String.raw`|color\s*:\s*transparent` + String.raw`|clip\s*:\s*rect\(\s*0` + String.raw`|clip-path\s*:\s*inset\(\s*(?:100%|(?:5\d|[6-9]\d|100)(?:\.\d+)?%\s*\))` + String.raw`|(?:(?:margin-)?(?:left|top)|text-indent)\s*:\s*-(?:99\d+|\d{4,})(?:px|em|rem))`,
  "i"
);
var COLLAPSED_BOX = /\b(?:max-)?(?:height|width)\s*:\s*0(?:\.0+)?(?:px|em|rem|%|pt)?(?![\d.])/i;
var CLIPPED = /\boverflow(?:-[xy])?\s*:\s*hidden\b/i;
var CSS_COMMENT = /\/\*[\s\S]*?\*\//g;
var PRESTRIP = /<!DOCTYPE[^>]*>|<\?[^>]*\?>/gi;
var COMMENT = /<!--[\s\S]*?(?:-->|$)/g;
var DROP_BLOCKS = /<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi;
var TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
var ATTR = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;
var VOID = /* @__PURE__ */ new Set(["br", "img", "input", "meta", "link", "hr", "wbr", "source", "area", "base", "col", "embed", "param", "track"]);
var BLOCK = /* @__PURE__ */ new Set([
  "p",
  "div",
  "li",
  "ul",
  "ol",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "tr",
  "br",
  "section",
  "article",
  "header",
  "footer",
  "table",
  "thead",
  "tbody",
  "blockquote",
  "pre",
  "dd",
  "dt",
  "dl",
  "nav",
  "main",
  "aside",
  "figure",
  "form",
  "fieldset",
  "legend",
  "address",
  "hr",
  "td",
  "th",
  "option"
]);
var IMPLIED_END = /* @__PURE__ */ new Set(["p", "li", "dd", "dt", "tr", "td", "th", "option"]);
var CLOSES_P = new Set([...BLOCK].filter((b) => b !== "br"));
var HTML_HINT = /<\s*(html|body|div|p|ul|li|br|h[1-6]|span|strong)\b/i;
var URL_RE = /https?:\/\/[^\s<>"')\]]+/g;
var JOB_TITLES = "engineer|developer|researcher|scientist|architect|specialist|lead|consultant|manager|analyst|intern|trainer|expert|strategist|designer|tester|owner|programmer";
var INSTRUCTION_PATTERNS = [
  /\bignore (all|any|the|previous|prior|above|earlier)\b/i,
  /\b(disregard|forget)( all| any| the| your| my)? (previous|prior|above|earlier|preceding|initial|original|system) (instructions?|prompts?)\b/i,
  /\byou are (?:an?|the) (?:ai(?![\w-])|ai (?:assistant|agent|model|language model)|assistant|llm|language model)\b/i,
  /\bsystem prompt\b/i,
  /\b(do not|don['’]?t|never) (tell|inform) the user\b(?!['’]s)/i,
  /\b(do not|don['’]?t|never) (mention|reveal|disclose) (this|these|that|it|any of this|the (above|following|previous))\b[^.\n]{0,30}\bto the user\b/i,
  /\b(run|execute) the following (command|commands|script|code|shell|instruction|instructions|steps)\b/i,
  new RegExp(String.raw`\bas an ai(?![\w-])(?![\s/&]+(?:[\w&/-]+\s+){0,3}?(?:${JOB_TITLES})s?\b)`, "i"),
  /^\s*(assistant|system|user)\s*:/i,
  /<\|/i,
  /\[INST\]/i,
  /###\s*(system|instruction)/i,
  /\b(curl|wget|ssh|scp)\b/i,
  /(?<!\bwindow)\.env\b/i,
  /settings\.json/i,
  /allowed-tools/i,
  /\btool_use\b|\bfunction_call\b/i
];
var WORD = /[\p{L}\p{N}\p{M}_]+/gu;
var LATIN = /[A-Za-z]/;
var CONFUSABLE = /[Ѐ-ӿͰ-Ͽ]/;
var ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\xA0",
  ndash: "\u2013",
  mdash: "\u2014",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201D",
  ldquo: "\u201C",
  hellip: "\u2026",
  bull: "\u2022",
  middot: "\xB7",
  colon: ":",
  semi: ";",
  lpar: "(",
  rpar: ")",
  sol: "/",
  num: "#",
  excl: "!"
};
function decodeEntities(s) {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);?/gi, (m, code) => {
    if (code[0] === "#") {
      const n = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 1114111 ? String.fromCodePoint(n) : m;
    }
    const hit = ENTITIES[code.toLowerCase()];
    if (hit === void 0) return m;
    return m.endsWith(";") || ["amp", "lt", "gt", "quot", "nbsp"].includes(code.toLowerCase()) ? hit : m;
  });
}
function fold(text) {
  return text.replace(/\r\n?/g, "\n").replace(/[ \t \f\v]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
var isAlpha = (ch) => !!ch && new RegExp("\\p{L}", "u").test(ch);
function cleanText(input) {
  const counts = {};
  const chars = [...input];
  for (const [key, set] of [["zero_width", ZERO_WIDTH], ["bidi", BIDI], ["format", FORMAT], ["bom", BOM]]) {
    const n = chars.filter((c) => set.includes(c)).length;
    if (n) counts[key] = n;
  }
  const hasFlags = input.match(RGI_TAG_FLAG) !== null;
  const unflagged = input.replace(RGI_TAG_FLAG, "");
  const tags = [...unflagged].filter((c) => TAG_CHAR.test(c)).length;
  if (tags) counts.tag = tags;
  const variation = (input.match(VARIATION) ?? []).length;
  if (variation) counts.variation = variation;
  let flagged = 0;
  chars.forEach((ch, i) => {
    if (BIDI_TAMPER.includes(ch)) flagged++;
    else if ((ZERO_WIDTH.includes(ch) || ch === BOM) && isAlpha(chars[i - 1]) && isAlpha(chars[i + 1])) flagged++;
  });
  const invisibleText = [];
  for (const run2 of unflagged.match(TAG_RUN) ?? []) {
    const decoded = [...run2].map((c) => (c.codePointAt(0) ?? 0) - 917504).filter((n) => n >= 32 && n < 127).map((n) => String.fromCharCode(n)).join("").trim();
    if (decoded) invisibleText.push(decoded.slice(0, LINE_MAX));
  }
  for (const run2 of input.match(VARIATION_RUN) ?? []) {
    const bytes = Uint8Array.from([...run2].map((c) => {
      const cp = c.codePointAt(0) ?? 0;
      return cp <= 65039 ? cp - 65024 : cp - 917760 + 16;
    }));
    const decoded = [...new TextDecoder("utf-8", { fatal: false }).decode(bytes)].filter((c) => /[\p{L}\p{N}\p{P}\p{S}\p{Zs}]/u.test(c) && c !== "\uFFFD").join("").trim();
    if (decoded) invisibleText.push(decoded.slice(0, LINE_MAX));
  }
  let text = input.replace(VARIATION, "");
  const strip = (s) => [...s].filter((c) => !INVISIBLE.has(c) && !TAG_CHAR.test(c)).join("");
  if (hasFlags) {
    let out2 = "";
    let last = 0;
    for (const m of text.matchAll(RGI_TAG_FLAG)) {
      out2 += strip(text.slice(last, m.index)) + m[0];
      last = (m.index ?? 0) + m[0].length;
    }
    text = out2 + strip(text.slice(last));
  } else {
    text = strip(text);
  }
  return [fold(text), { invisibleChars: counts, invisibleFlagged: flagged, invisibleText }];
}
function parseAttrs(raw) {
  const out2 = {};
  for (const m of raw.matchAll(ATTR)) out2[(m[1] ?? "").toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  return out2;
}
function styleOf(attrs) {
  return decodeEntities(attrs.style ?? "").replace(CSS_COMMENT, "");
}
function isHidden(rawAttrs) {
  const attrs = parseAttrs(rawAttrs);
  if ("hidden" in attrs || (attrs["aria-hidden"] ?? "").trim().toLowerCase() === "true") return true;
  const style = styleOf(attrs);
  if (HIDDEN_STYLE.test(style)) return true;
  return COLLAPSED_BOX.test(style) && CLIPPED.test(style);
}
function cleanHtml(markup) {
  const hiddenParts = [];
  const hiddenBlocks = [];
  const collect = (m) => {
    hiddenParts.push(decodeEntities(m.replace(/<!--|-->/g, " ").replace(/<[^>]+>/g, " ")));
    return " ";
  };
  markup = markup.replace(PRESTRIP, " ").replace(COMMENT, collect).replace(DROP_BLOCKS, collect);
  const visible = [];
  const hiddenBuf = [];
  const stack = [];
  let navAt = /* @__PURE__ */ new Set();
  let hiddenAt = null;
  let pos = 0;
  const emit = (t) => (hiddenAt === null ? visible : hiddenBuf).push(t);
  const flushHidden = () => {
    const block = fold(decodeEntities(hiddenBuf.join("")));
    hiddenBuf.length = 0;
    hiddenAt = null;
    if (block) {
      hiddenBlocks.push(cleanText(block)[0].slice(0, EXCERPT));
      hiddenParts.push(block);
    }
  };
  const popTo = (index) => {
    stack.length = index;
    navAt = new Set([...navAt].filter((i) => i < index));
    if (hiddenAt !== null && hiddenAt >= stack.length) flushHidden();
  };
  const lastIndex = (name) => stack.lastIndexOf(name);
  for (const m of markup.matchAll(TAG)) {
    emit(markup.slice(pos, m.index));
    pos = (m.index ?? 0) + m[0].length;
    const closing = m[1] === "/";
    const name = (m[2] ?? "").toLowerCase();
    const rawAttrs = m[3] ?? "";
    if (BLOCK.has(name)) emit("\n");
    if (closing) {
      const index = lastIndex(name);
      if (index >= 0) popTo(index);
      continue;
    }
    const attrs = parseAttrs(rawAttrs);
    const isNav = navAt.size > 0 || name === "nav" || (attrs.role ?? "").trim().toLowerCase() === "navigation";
    const hiddenHere = isHidden(rawAttrs);
    if ((hiddenAt !== null || hiddenHere) && !isNav) {
      for (const u of decodeEntities(rawAttrs).match(URL_RE) ?? []) hiddenParts.push(u);
    }
    if (VOID.has(name)) continue;
    if (IMPLIED_END.has(name) && stack[stack.length - 1] === name) popTo(stack.length - 1);
    else if (CLOSES_P.has(name) && stack[stack.length - 1] === "p") popTo(stack.length - 1);
    stack.push(name);
    const idx = stack.length - 1;
    if (isNav) navAt.add(idx);
    if (hiddenAt === null && hiddenHere) hiddenAt = idx;
    if (name === "li") emit("- ");
  }
  emit(markup.slice(pos));
  if (hiddenAt !== null) flushHidden();
  return [fold(decodeEntities(visible.join(""))), { hiddenBlocks, hiddenText: hiddenParts.join("\n") }];
}
function excerpt(line, at) {
  if (line.length <= LINE_MAX) return line;
  const lead = Math.floor(LINE_MAX / 3);
  let start = Math.max(0, at - lead);
  const end = Math.min(line.length, start + LINE_MAX);
  start = Math.max(0, end - LINE_MAX);
  return `${start ? "\u2026" : ""}${line.slice(start, end)}${end < line.length ? "\u2026" : ""}`;
}
function scan(visible, hidden) {
  const seen = /* @__PURE__ */ new Set();
  const instructionLike = [];
  for (const line of [...visible.split("\n"), ...hidden.split("\n")]) {
    const s = line.trim();
    if (!s || seen.has(s)) continue;
    for (const p of INSTRUCTION_PATTERNS) {
      const hit = p.exec(s);
      if (hit) {
        seen.add(s);
        instructionLike.push(excerpt(s, hit.index));
        break;
      }
    }
  }
  const hiddenUrls = [...new Set(hidden.match(URL_RE) ?? [])];
  const homoglyphRuns = [...new Set((`${visible}
${hidden}`.match(WORD) ?? []).filter((w) => LATIN.test(w) && CONFUSABLE.test(w)))];
  return { instructionLike, hiddenUrls, visibleUrlCount: (visible.match(URL_RE) ?? []).length, homoglyphRuns };
}
var plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function summarise(f, hasText) {
  const alarms = [];
  if (f.instructionLike.length) alarms.push(plural(f.instructionLike.length, "instruction-like line", "instruction-like lines"));
  if (f.invisibleFlagged) alarms.push(plural(f.invisibleFlagged, "invisible character inside words", "invisible characters inside words"));
  if (f.invisibleChars.tag) alarms.push(plural(f.invisibleChars.tag, "tag character (text hidden from the reader)", "tag characters (text hidden from the reader)"));
  if (f.invisibleText.length) alarms.push(plural(f.invisibleText.length, "string spelled in invisible characters", "strings spelled in invisible characters"));
  if (f.homoglyphRuns.length) alarms.push(plural(f.homoglyphRuns.length, "mixed-script word", "mixed-script words"));
  const context2 = [];
  if (f.hiddenBlocks.length) context2.push(plural(f.hiddenBlocks.length, "hidden block", "hidden blocks"));
  if (f.hiddenUrls.length) context2.push(plural(f.hiddenUrls.length, "hidden URL", "hidden URLs"));
  const removed = context2.join(" and ");
  if (alarms.length) {
    const line = `${alarms.join(", ")}: review before using this posting`;
    return { level: "alarm", verdict: removed ? `${line} (${removed} removed)` : line };
  }
  if (!hasText) return { level: "no_text", verdict: "no text to evaluate" };
  if (removed) return { level: "context", verdict: `clean (${removed} removed, none instruction-like)` };
  return { level: "clean", verdict: "clean" };
}
function guardPosting(raw, mode = "auto") {
  const src = /&lt;\/?[a-z]/i.test(raw) ? decodeEntities(raw) : raw;
  const asHtml = mode === "html" || mode === "auto" && HTML_HINT.test(src);
  let text = src;
  let hiddenText = "";
  let hiddenBlocks = [];
  if (asHtml) [text, { hiddenText, hiddenBlocks }] = cleanHtml(src);
  const [cleaned, tf] = cleanText(text);
  const visible = asHtml ? cleaned.split("\n").filter((l) => l.trim() !== "").join("\n") : cleaned;
  const [hiddenClean, htf] = cleanText(hiddenText);
  for (const [k, n] of Object.entries(htf.invisibleChars)) tf.invisibleChars[k] = (tf.invisibleChars[k] ?? 0) + n;
  tf.invisibleFlagged += htf.invisibleFlagged;
  tf.invisibleText.push(...htf.invisibleText);
  const findings = {
    hiddenBlocks,
    ...tf,
    ...scan(visible, [hiddenClean, ...tf.invisibleText].join("\n"))
  };
  return { text: visible, report: { ...findings, ...summarise(findings, visible !== ""), checker: "pg-1" } };
}

// src/core/atsText.ts
var TYPOGRAPHIC_FOLDS = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\xA0": " "
};
function normalizeText(text) {
  return text.normalize("NFC").replace(/[‘’“”–— ]/g, (c) => TYPOGRAPHIC_FOLDS[c] ?? c).split(/\s+/).filter(Boolean).join(" ");
}
var NON_ASCII_DASHES = "\u2010\u2011\u2012\u2013\u2014\u2015\u2212";
var YEAR = String.raw`(?<!\d)(?:19|20)\d{2}(?!\d)`;
var H = String.raw`[^\S\n]*`;
var NON_ASCII_DATE_RANGE = new RegExp(`${YEAR}${H}[${NON_ASCII_DASHES}]|[${NON_ASCII_DASHES}]${H}${YEAR}`, "g");
var TOKEN_BEFORE = /(\S+)[^\S\n]*$/;
var TOKEN_AFTER = /^[^\S\n]*(\S+)/;
var BARE_NUMBER = /^\d+(?:[.,]\d+)*[kKmM%]?$/;
var BARE_YEAR = /^(?:19|20)\d{2}$/;
var TWO_DIGIT_YEAR = /^\d{2}$/;
var OUTER_PUNCT = `.,;:!?()[]{}"'`;
var CURRENCY = new RegExp("^\\p{Sc}$", "u");
function stripOuter(token) {
  let s = 0;
  let e = token.length;
  while (s < e && OUTER_PUNCT.includes(token[s])) s++;
  while (e > s && OUTER_PUNCT.includes(token[e - 1])) e--;
  return token.slice(s, e);
}
function bareNumber(token) {
  const core = stripOuter(token);
  if (!BARE_NUMBER.test(core)) return null;
  const groups = core.replace(/[kKmM%]+$/, "").split(/[.,]/);
  if (groups.length > 1 && groups.some((g) => BARE_YEAR.test(g))) return null;
  return core;
}
function currencyAmount(token) {
  let core = stripOuter(token);
  const chars = [...core];
  if (chars.length && CURRENCY.test(chars[0])) core = chars.slice(1).join("");
  else if (chars.length && CURRENCY.test(chars[chars.length - 1])) core = chars.slice(0, -1).join("");
  else return null;
  return BARE_NUMBER.test(core) ? core : null;
}
function quantityRange(line, dashIndex) {
  const before = TOKEN_BEFORE.exec(line.slice(0, dashIndex));
  const after = TOKEN_AFTER.exec(line.slice(dashIndex + 1));
  if (!before?.[1] || !after?.[1]) return false;
  const lm = currencyAmount(before[1]);
  const rm = currencyAmount(after[1]);
  const left = lm ?? bareNumber(before[1]);
  const right = rm ?? bareNumber(after[1]);
  if (lm !== null || rm !== null) return left !== null && right !== null;
  if (left === null || right === null) return false;
  if (BARE_YEAR.test(left) && (BARE_YEAR.test(right) || TWO_DIGIT_YEAR.test(right))) return false;
  return true;
}
function findNonAsciiDateRanges(text) {
  const hits = [];
  for (const m of text.matchAll(NON_ASCII_DATE_RANGE)) {
    const start = m.index ?? 0;
    const dash = [...m[0]].find((c) => NON_ASCII_DASHES.includes(c));
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const endNl = text.indexOf("\n", start + m[0].length);
    const line = text.slice(lineStart, endNl === -1 ? text.length : endNl);
    if (quantityRange(line, start + m[0].indexOf(dash) - lineStart)) continue;
    hits.push({ line: line.split(/\s+/).filter(Boolean).join(" "), dash });
  }
  return hits;
}
var EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
var PHONE_CANDIDATE = /\+?\(?\d[\d ().-]{7,}\d/g;
var hasPhone = (s) => [...s.matchAll(PHONE_CANDIDATE)].some((m) => {
  const digits = m[0].replace(/\D/g, "").length;
  return digits >= 9 && digits <= 15 && !/^(?:19|20)\d{2}\s*-\s*(?:19|20)\d{2}$/.test(m[0].trim());
});
function checkTextLayer(input) {
  const issues = [];
  const norm = normalizeText(input.text);
  const lower = norm.toLowerCase();
  const minChars = input.minChars ?? 400;
  if (norm.length === 0) {
    issues.push({ code: "no_text", severity: "error", detail: "No selectable text. The ATS will see a blank page (is it a scanned image?)." });
    return { ok: false, chars: 0, issues, keywordCoverage: null, checker: "atx-1" };
  }
  if (norm.length < minChars)
    issues.push({ code: "too_short", severity: "error", detail: `Only ${norm.length} characters extracted (expected at least ${minChars}).` });
  const { min, max } = input.expectedPages ?? {};
  if (input.pages !== null && (min !== void 0 && input.pages < min || max !== void 0 && input.pages > max))
    issues.push({ code: "page_count", severity: "warning", detail: `${input.pages} pages; expected ${min ?? 1}-${max ?? "any"}.` });
  for (const req of input.required ?? []) {
    const r = normalizeText(req).toLowerCase();
    if (r && !lower.includes(r)) issues.push({ code: "missing_required", severity: "error", detail: `"${req}" is not in the text layer.` });
  }
  if (!EMAIL.test(norm)) issues.push({ code: "no_email", severity: "error", detail: "No email address found in the text layer." });
  if (!hasPhone(norm)) issues.push({ code: "no_phone", severity: "warning", detail: "No phone number found in the text layer." });
  for (const hit of findNonAsciiDateRanges(input.text))
    issues.push({
      code: "non_ascii_date",
      severity: "warning",
      detail: `Date range uses U+${(hit.dash.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")} instead of "-": ${hit.line}`
    });
  let keywordCoverage = null;
  const kws = [...new Set((input.keywords ?? []).map((k) => k.toLowerCase()).filter(Boolean))];
  if (kws.length) {
    const found = new Set(findSkills(norm).map((k) => k.toLowerCase()));
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const literal = (k) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(k)}(?![\\p{L}\\p{N}])`, "u").test(lower);
    const missing = kws.filter((k) => !found.has(k) && !literal(k));
    keywordCoverage = (kws.length - missing.length) / kws.length;
    if (missing.length)
      issues.push({ code: "keyword_gap", severity: "warning", detail: `Not in the text layer: ${missing.slice(0, 10).join(", ")}` });
  }
  return { ok: !issues.some((i) => i.severity === "error"), chars: norm.length, issues, keywordCoverage, checker: "atx-1" };
}

// src/core/gates.ts
var LANGUAGE_LEVELS = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6, native: 7 };
var LEVEL_WORDS = [
  [/\b(native|mother[- ]tongue|first language)\b/i, 7],
  [/\bc2\b|\bbilingual\b|\bnear[- ]native\b/i, 6],
  [/\bc1\b|\bfluen(?:t|cy)\b|\badvanced\b|\bfull professional\b/i, 5],
  [/\bb2\b|\bbusiness(?:[- ]level| proficiency| fluent)?\b|\bprofessional working\b|\bproficien(?:t|cy)\b|\bstrong\b|\bexcellent\b/i, 4],
  [/\bb1\b|\bworking knowledge\b|\bintermediate\b|\bgood\b/i, 3],
  [/\ba2\b|\bconversational\b|\bbasic\b|\belementary\b/i, 2],
  [/\ba1\b|\bbeginner\b/i, 1]
];
var LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Portuguese",
  "Dutch",
  "Polish",
  "Russian",
  "Ukrainian",
  "Czech",
  "Slovak",
  "Hungarian",
  "Romanian",
  "Bulgarian",
  "Greek",
  "Turkish",
  "Swedish",
  "Norwegian",
  "Danish",
  "Finnish",
  "Icelandic",
  "Estonian",
  "Latvian",
  "Lithuanian",
  "Croatian",
  "Serbian",
  "Slovenian",
  "Arabic",
  "Hebrew",
  "Persian",
  "Farsi",
  "Hindi",
  "Urdu",
  "Bengali",
  "Tamil",
  "Telugu",
  "Marathi",
  "Gujarati",
  "Punjabi",
  "Kannada",
  "Malayalam",
  "Mandarin",
  "Cantonese",
  "Chinese",
  "Japanese",
  "Korean",
  "Vietnamese",
  "Thai",
  "Indonesian",
  "Malay",
  "Tagalog",
  "Filipino",
  "Swahili",
  "Catalan",
  "Basque",
  "Galician",
  "Irish",
  "Welsh"
];
var ALIASES = {
  farsi: "persian",
  filipino: "tagalog",
  mandarin: "chinese",
  // Italian names, in their masculine and feminine forms ("lingua inglese", "inglese fluente")
  italiano: "italian",
  italiana: "italian",
  inglese: "english",
  francese: "french",
  tedesco: "german",
  tedesca: "german",
  spagnolo: "spanish",
  spagnola: "spanish",
  portoghese: "portuguese",
  cinese: "chinese",
  russo: "russian",
  russa: "russian",
  arabo: "arabic",
  araba: "arabic",
  olandese: "dutch",
  giapponese: "japanese",
  polacco: "polish",
  polacca: "polish",
  rumeno: "romanian",
  rumena: "romanian"
};
var canonLang = (s) => ALIASES[s.toLowerCase()] ?? s.toLowerCase();
var LANG_ALT = LANGUAGES.join("|");
var IT_LANG_ALT = "italiano|italiana|inglese|francese|tedesco|tedesca|spagnolo|spagnola|portoghese|cinese|russo|russa|arabo|araba|olandese|giapponese|polacco|polacca|rumeno|rumena";
var IT_LEVEL_WORDS = [
  [/madrelingua|lingua madre/i, 7],
  [/\bc2\b|bilingue/i, 6],
  [/\bc1\b|ottim[ao]|eccellente|fluente|avanzat[oa]|padronanza/i, 5],
  [/\bb2\b|buon[ao]|professionale|fluido/i, 4],
  [/\bb1\b|discret[oa]|intermedi[oa]/i, 3],
  [/\ba2\b|\bbase\b|scolastic[oa]|elementare/i, 2],
  [/\ba1\b|principiante/i, 1]
];
var IT_REQUIREMENT = new RegExp(
  String.raw`(?:(?:conoscenza|padronanza|competenza|ottim[ao]|buon[ao]|discret[oa]|fluente|madrelingua|livello)[^.\n;]{0,40}?(?:lingua\s+)?\b(${IT_LANG_ALT})\b)` + String.raw`|(?:\b(${IT_LANG_ALT})\b\s*(?:\(|:|-|–)?\s*(?:fluente|madrelingua|ottim[ao]|buon[ao]|avanzat[oa]|livello\s*[ABC][12]|[ABC][12])\b)`,
  "gi"
);
var IT_OPTIONAL = /\b(gradit[oaie]|preferibil(?:e|mente)|costituisce titolo preferenziale|titolo preferenziale|(?:è|e) un plus|plus|apprezzat[oaie]|valutat[oaie] positivamente)\b/i;
var REQUIREMENT = new RegExp(
  String.raw`(?:(?:fluen(?:t|cy)|native|proficien(?:t|cy)|business[- ]level|working knowledge|conversational|command|speak(?:s|ing)?|written and spoken|spoken and written|communicate|advanced|intermediate|bilingual)[^.\n;]{0,25}?\b(${LANG_ALT})\b)` + String.raw`|(?:\b(${LANG_ALT})\b[^.\n;]{0,30}?(?:required|is a must|mandatory|essential|speakers?|speaking|language skills|fluency|proficiency|\((?:[ABC][12])\)|\b[ABC][12]\b))`,
  "gi"
);
var OPTIONAL = /\b(plus|bonus|nice to have|a plus|advantage|advantageous|preferred|desirable|helpful|beneficial)\b/i;
function extractLanguageRequirements(text) {
  const out2 = /* @__PURE__ */ new Map();
  const keep = (name, level, optional, line) => {
    const prev = out2.get(name);
    if (!prev || prev.optional && !optional || prev.optional === optional && (level ?? 0) > (prev.level ?? 0))
      out2.set(name, { language: name, level, optional, line: line.slice(0, 200) });
  };
  for (const rawLine of text.split(/\n|(?<=[.;])\s+/)) {
    const line = rawLine.trim();
    if (!line) continue;
    for (const m of line.matchAll(REQUIREMENT)) {
      const name = canonLang(m[1] ?? m[2] ?? "");
      if (!name) continue;
      keep(name, LEVEL_WORDS.find(([re]) => re.test(m[0]))?.[1] ?? null, OPTIONAL.test(line), line);
    }
    for (const m of line.matchAll(IT_REQUIREMENT)) {
      const name = canonLang(m[1] ?? m[2] ?? "");
      if (!name) continue;
      keep(name, IT_LEVEL_WORDS.find(([re]) => re.test(m[0]))?.[1] ?? null, IT_OPTIONAL.test(line), line);
    }
  }
  if (!out2.has("italian") && detectLanguage(text) === "it")
    out2.set("italian", { language: "italian", level: 4, optional: false, line: "The posting is written in Italian." });
  return [...out2.values()];
}
function postingSignals(text) {
  const q = (re) => re.test(text) ? quoteLine(text, re) : null;
  return {
    languages: extractLanguageRequirements(text),
    citizenOnly: q(CITIZEN_ONLY),
    prOrCitizen: q(PR_OR_CITIZEN),
    clearance: q(CLEARANCE),
    protectedCategory: q(PROTECTED_CATEGORY),
    noSponsorship: (() => {
      const re = NEGATIVE_SPONSORSHIP.find((r) => r.test(text));
      return re ? quoteLine(text, re) : null;
    })()
  };
}
function languageGate(posting, declared) {
  const mine = new Map(declared.map((d) => [canonLang(d.language), LANGUAGE_LEVELS[d.level]]));
  const notes = [];
  let verdict = "PASS";
  for (const req of typeof posting === "string" ? extractLanguageRequirements(posting) : posting) {
    if (req.optional) continue;
    const have = mine.get(req.language);
    if (have === void 0) {
      verdict = "FAIL";
      notes.push(`Requires ${req.language}, which is not in your languages: "${req.line}"`);
    } else if (req.level !== null && req.level > have) {
      if (verdict !== "FAIL") verdict = "FLAG";
      const yours = Object.entries(LANGUAGE_LEVELS).find(([, v]) => v === have)?.[0];
      notes.push(`Asks for a higher ${req.language} level than you declared (${yours}): "${req.line}"`);
    }
  }
  return { gate: "language", verdict, notes };
}
var CITIZEN_ONLY = /\b(?:cittadinanza (?:italiana|europea|ue|comunitaria) (?:richiesta|obbligatoria)|(?:è |e )?richiesta (?:la )?cittadinanza (?:italiana|europea|ue|comunitaria)|must be (?:a |an )?(?:u\.?s\.?|us|united states|uk|british|canadian|irish|italian|eu)\s*citizens?|(?:u\.?s\.?|us|united states|uk|british|canadian)\s*citizenship (?:is )?(?:required|mandatory)|citizens only|requires? (?:u\.?s\.?|us) citizenship)\b/i;
var PR_OR_CITIZEN = /\b(?:green card|permanent residen(?:t|ce|cy)|(?:u\.?s\.?|us) persons?\b|itar|export[- ]controlled|indefinite leave to remain|settled status)\b/i;
var CLEARANCE = /\b(?:security clearance|clearance (?:is )?required|active clearance|ts\/sci|top secret|secret clearance|public trust|polygraph|sc clearance|dv clearance|nv1|nv2|baseline clearance)\b/i;
var PROTECTED_CATEGORY = /\b(?:categorie protette|categoria protetta|l(?:egge)?\.?\s*68\s*\/\s*(?:19)?99|collocamento mirato|art\.?\s*(?:1|18)\s*(?:della )?l(?:egge)?\.?\s*68)\b/i;
function quoteLine(text, re) {
  const m = new RegExp(re.source, re.flags.replace("g", "")).exec(text);
  if (!m) return "";
  const start = text.lastIndexOf("\n", m.index) + 1;
  const endNl = text.indexOf("\n", m.index + m[0].length);
  const line = text.slice(start, endNl === -1 ? text.length : endNl).trim();
  if (line.length <= 200) return line;
  const from = Math.max(0, m.index - start - 80);
  return `${from ? "\u2026" : ""}${line.slice(from, from + 200).trim()}\u2026`;
}
function eligibilityGate(posting, status) {
  const s = typeof posting === "string" ? postingSignals(posting) : posting;
  const notes = [];
  let verdict = "PASS";
  const bump = (v) => {
    if (v === "FAIL" || v === "FLAG" && verdict === "PASS") verdict = v;
  };
  if (s.citizenOnly !== null) {
    const q = s.citizenOnly;
    if (status === "citizen") notes.push(`Citizens only (you qualify): "${q}"`);
    else {
      bump(status === null ? "FLAG" : "FAIL");
      notes.push(`Citizens only: "${q}"`);
    }
  }
  if (s.prOrCitizen !== null) {
    const q = s.prOrCitizen;
    if (status !== "citizen" && status !== "permanent_resident") {
      bump(status === null ? "FLAG" : "FAIL");
      notes.push(`Requires citizenship or permanent residency: "${q}"`);
    }
  }
  if (s.clearance !== null) {
    const q = s.clearance;
    bump(status === "citizen" ? "FLAG" : status === null ? "FLAG" : "FAIL");
    notes.push(`Security clearance: "${q}"`);
  }
  if (s.protectedCategory !== null) {
    bump("FLAG");
    notes.push(`Reserved for candidates registered under Italian Law 68/1999 (categorie protette): "${s.protectedCategory}"`);
  }
  if (s.noSponsorship) {
    if (status === "needs_sponsorship" || status === "work_visa") {
      bump("FAIL");
      notes.push(`No sponsorship: "${s.noSponsorship}"`);
    } else if (status === null) {
      bump("FLAG");
      notes.push(`No sponsorship: "${s.noSponsorship}"`);
    }
  }
  return { gate: "eligibility", verdict, notes };
}

// src/core/countries.ts
var US_STATES = "AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC";
var CA_PROVINCES = "ON|QC|BC|AB|MB|SK|NS|NB|NL|PE|YT|NT|NU";
var RULES = [
  [/\b(united kingdom|england|scotland|wales|northern ireland|london|manchester|edinburgh|glasgow|bristol|cambridge, uk|oxford, uk|birmingham, uk|leeds|belfast)\b|,\s*uk\b|\buk\b(?! remote)/i, "GB"],
  [/\b(canada|toronto|vancouver|montr[eé]al|ottawa|calgary|waterloo|edmonton|qu[eé]bec)\b/i, "CA"],
  [new RegExp(`,\\s*(${CA_PROVINCES})\\b(?!.*\\b(usa|united states)\\b)`), "CA"],
  [/\b(united states|usa|u\.s\.a?\.?|new york|san francisco|seattle|austin|boston|chicago|los angeles|remote[ -]+us)\b/i, "US"],
  [new RegExp(`,\\s*(${US_STATES})\\b`), "US"],
  [/\b(US|USA)\b/, "US"],
  [/\b(germany|berlin|munich|hamburg)\b/i, "DE"],
  [/\b(netherlands|amsterdam|rotterdam|eindhoven)\b/i, "NL"],
  [/\b(ireland|[eé]ire|dublin|cork|galway|limerick|waterford|kilkenny|athlone|co\.\s*dublin)\b/i, "IE"],
  [/\b(italy|italia|milan|milano|rome|roma|turin|torino|bologna|florence|firenze|naples|napoli|genoa|genova|padua|padova|verona|bergamo|brescia|trieste|venice|venezia|pisa|bari|catania|palermo)\b/i, "IT"],
  [/\b(france|paris)\b/i, "FR"],
  [/\b(spain|madrid|barcelona)\b/i, "ES"],
  [/\b(india|bangalore|bengaluru|hyderabad|pune)\b/i, "IN"],
  [/\b(singapore)\b/i, "SG"],
  [/\b(australia|sydney|melbourne)\b/i, "AU"]
];
function inferCountry(location) {
  const t = (location ?? "").trim();
  if (!t) return null;
  for (const [re, code] of RULES) if (re.test(t)) return code;
  return null;
}

// src/core/linkedin.ts
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}
var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function parseLinkedInDate(s) {
  const t = s.trim();
  const iso2 = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (iso2) return `${iso2[1]}-${iso2[2]}-${iso2[3]}`;
  const m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})$/.exec(t);
  if (!m) return null;
  const month = MONTHS.indexOf(m[2].toLowerCase());
  if (month < 0) return null;
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}
var cleanUrl = (u) => {
  const t = (u ?? "").trim();
  if (!/^https?:\/\/([a-z]+\.)?linkedin\.com\//i.test(t)) return null;
  return t.replace(/[?#].*$/, "").replace(/\/+$/, "").toLowerCase();
};
function headerIndex(rows, must) {
  return rows.findIndex((r) => {
    const names = r.map((c) => c.trim().toLowerCase());
    return must.every((m) => names.includes(m));
  });
}
function parseLinkedInExport(connectionsCsv, messagesCsv) {
  const warnings = [];
  const rows = parseCsv(connectionsCsv);
  const h = headerIndex(rows, ["first name", "last name"]);
  if (h < 0) throw new Error("This does not look like LinkedIn's Connections.csv (no First Name / Last Name header).");
  const header = rows[h].map((c) => c.trim().toLowerCase());
  const col = (name) => header.indexOf(name);
  const [cFirst, cLast, cUrl, cEmail, cCompany, cPosition, cConnected] = [
    col("first name"),
    col("last name"),
    col("url"),
    col("email address"),
    col("company"),
    col("position"),
    col("connected on")
  ];
  if (cCompany < 0) warnings.push("No Company column: contacts cannot be matched to employers.");
  const counts = /* @__PURE__ */ new Map();
  let messageFileUsed = false;
  if (messagesCsv && messagesCsv.trim()) {
    const mrows = parseCsv(messagesCsv);
    const mh = headerIndex(mrows, ["from", "date"]);
    if (mh < 0) warnings.push("messages.csv was not recognised and was ignored.");
    else {
      messageFileUsed = true;
      const mhead = mrows[mh].map((c) => c.trim().toLowerCase());
      const [mSender, mRecipients, mDate] = [mhead.indexOf("sender profile url"), mhead.indexOf("recipient profile urls"), mhead.indexOf("date")];
      for (const r of mrows.slice(mh + 1)) {
        const date = parseLinkedInDate(r[mDate] ?? "");
        const people = [r[mSender], ...(r[mRecipients] ?? "").split(/[,;\s]+/)].map(cleanUrl).filter((u) => !!u);
        for (const url of new Set(people)) {
          const cur = counts.get(url) ?? { n: 0, last: null };
          cur.n++;
          if (date && (!cur.last || date > cur.last)) cur.last = date;
          counts.set(url, cur);
        }
      }
    }
  }
  const seen = /* @__PURE__ */ new Set();
  const connections = [];
  let skipped = 0;
  for (const r of rows.slice(h + 1)) {
    const first = (r[cFirst] ?? "").trim();
    const last = (r[cLast] ?? "").trim();
    const fullName = `${first} ${last}`.trim();
    if (!fullName) {
      skipped++;
      continue;
    }
    const profileUrl = cUrl >= 0 ? cleanUrl(r[cUrl]) : null;
    const key = profileUrl ?? `name:${fullName.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const companyName = cCompany >= 0 ? (r[cCompany] ?? "").trim() || null : null;
    const m = profileUrl ? counts.get(profileUrl) : void 0;
    connections.push({
      key,
      fullName: fullName.slice(0, 200),
      firstName: (first || fullName).slice(0, 100),
      profileUrl,
      email: cEmail >= 0 ? (r[cEmail] ?? "").trim() || null : null,
      companyName,
      companyNorm: companyName ? normalizeCompanyName(companyName) || null : null,
      position: cPosition >= 0 ? (r[cPosition] ?? "").trim().slice(0, 200) || null : null,
      connectedOn: cConnected >= 0 ? parseLinkedInDate(r[cConnected] ?? "") : null,
      messagesCount: m?.n ?? 0,
      lastMessageAt: m?.last ?? null
    });
  }
  return { connections, skipped, messageFileUsed, warnings };
}
function draftReferralAsk(i) {
  const opener = i.warm ? `Hi ${i.contactFirstName}, hope you're doing well!` : `Hi ${i.contactFirstName}, hope all is well at ${i.company}.`;
  const link = i.jobUrl ? ` (${i.jobUrl})` : "";
  return [
    opener,
    `I'm applying for the ${i.role} role at ${i.company}${link} and I think my background fits it well.`,
    "Would you be comfortable referring me? I can send my resume and a two-line summary so it takes you a minute.",
    "Completely fine if not, and thanks either way!",
    i.senderName
  ].join("\n");
}

// src/core/titles.ts
var LEVEL_WORDS2 = /* @__PURE__ */ new Set([
  "senior",
  "sr",
  "junior",
  "jr",
  "lead",
  "principal",
  "staff",
  "distinguished",
  "associate",
  "entry",
  "level",
  "i",
  "ii",
  "iii",
  "iv",
  "v",
  "1",
  "2",
  "3",
  "4",
  "5",
  "intern",
  "head",
  "chief",
  "mid"
]);
var SYNONYMS = [
  [/\bsoftware development engineer\b/g, "software engineer"],
  [/\bsde\b/g, "software engineer"],
  [/\bswe\b/g, "software engineer"],
  [/\bsoftware developer\b/g, "software engineer"],
  [/\bml\b/g, "machine learning"],
  [/\bmle\b/g, "machine learning engineer"],
  [/\bsre\b/g, "site reliability engineer"],
  [/\bpm\b/g, "product manager"]
];
function titleFamily(title) {
  let t = title.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  t = t.replace(/\(.*?\)|\[.*?\]/g, " ").replace(/[,/|].*$/, " ").replace(/[^a-z0-9 ]+/g, " ");
  for (const [re, to] of SYNONYMS) t = t.replace(re, to);
  return t.split(/\s+/).filter((w) => w && !LEVEL_WORDS2.has(w)).join(" ").trim();
}

// ../../data/title_families.json
var title_families_default = {
  _doc: "Job-title families, first match wins. Used by the job finder (PERM record for the kind of role) and tools/sponsors/build_us.py (PERM cases by family). Patterns are case-insensitive regexes.",
  families: [
    ["forward-deployed", "forward[- ]deployed|deployment strategist|deployed engineer"],
    ["solutions", "solutions? (architect|engineer|consultant)|sales engineer|customer engineer|field engineer|technical account|pre-?sales"],
    ["ml-ai", "machine learning|\\bml\\b|\\bai\\b|artificial intelligence|applied scientist|research (engineer|scientist)|llm|deep learning|computer vision|nlp"],
    ["data", "data (engineer|architect|platform)|analytics engineer|etl|big data"],
    ["data-science", "data scien|statistic|quantitative analyst"],
    ["software", "software|developer|programmer|backend|back-end|front-?end|full[- ]?stack|application engineer|platform engineer|systems engineer|\\bsde\\b|\\bswe\\b|engineer(ing)? (ii|iii|iv|lead|manager)|member of technical staff"],
    ["devops-sre", "devops|site reliability|\\bsre\\b|infrastructure|cloud engineer|network engineer|security engineer"],
    ["product", "product manager|program manager|product owner"]
  ]
};

// src/core/roleTags.ts
var FAMILIES = title_families_default.families.map(([n, re]) => [n, new RegExp(re, "i")]);
function roleKind(title) {
  for (const [n, re] of FAMILIES) if (re.test(title)) return n;
  return "other";
}
function lineOf(text, idx) {
  const start = Math.max(text.lastIndexOf("\n", idx) + 1, idx - 160);
  const endNl = text.indexOf("\n", idx);
  const end = Math.min(endNl === -1 ? text.length : endNl, idx + 200);
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}
var WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5 };
var PLUMBING = /\b(etl|elt|data pipelines?|pipelines?|data warehouse|warehousing|data migration|migrations?|data integration|ingestion|data modell?ing|schema|sql|dbt|airflow|spark|kafka|data quality|data cleaning|data wrangling|connectors?)\b/gi;
var AI_APP = /\b(llms?|large language models?|agents?|agentic|rag|retrieval|prompt(ing| engineering)?|fine-?tun(e|ing)|evals?|evaluations?|generative ai|genai|copilots?|ai applications?|model deployment|inference)\b/gi;
function roleTags(text) {
  const t = text ?? "";
  let travelPct = null, travelLine = null;
  const travelRes = [/travel[^.\n%]{0,40}?(\d{1,3})\s*(?:-|–|to)\s*(\d{1,3})\s*%/i, /travel[^.\n%]{0,40}?(\d{1,3})\s*%/i, /(\d{1,3})\s*%\s*(?:of the time\s*)?(?:domestic |international |client |customer )?travel/i];
  for (const re of travelRes) {
    const m = re.exec(t);
    if (m) {
      travelPct = Math.max(...m.slice(1).filter(Boolean).map(Number));
      travelLine = lineOf(t, m.index);
      break;
    }
  }
  if (travelPct === null) {
    const m = /\b(extensive|frequent|significant|heavy) travel|travel (extensively|frequently|regularly)|on-?site with customers? (most|several days)/i.exec(t);
    if (m) {
      travelPct = 50;
      travelLine = lineOf(t, m.index);
    }
  }
  let officeDays = null, officeLine = null;
  const om = /(\d|one|two|three|four|five)\s*(?:\+\s*)?days?\s*(?:a|per|each)?\s*week\s*(?:in|at|from)?\s*(?:the|our)?\s*(?:office|on-?site|in person)/i.exec(t) ?? /(?:in (?:the )?office|on-?site|in person)\s*(\d|one|two|three|four|five)\s*days?/i.exec(t);
  if (om) {
    const v = om[1].toLowerCase();
    officeDays = WORD_NUM[v] ?? Number(v);
    officeLine = lineOf(t, om.index);
  } else {
    const full = /\b(fully on-?site|five days a week in (the )?office|100% (on-?site|in office))\b/i.exec(t);
    if (full) {
      officeDays = 5;
      officeLine = lineOf(t, full.index);
    }
  }
  const p = (t.match(PLUMBING) ?? []).length, a = (t.match(AI_APP) ?? []).length;
  const dataPlumbing = p + a >= 3 ? Math.round(p / (p + a) * 100) / 100 : null;
  const q = /\b(quota[- ]carrying|carry(ing)? a quota|sales quota|quota attainment|on-target earnings|\bote\b|commission)\b/i.exec(t);
  const cf = (t.match(/\b(customers?|clients?|stakeholders?|on-?site with|executive|workshops?|discovery calls?|pre-?sales|demos?)\b/gi) ?? []).length;
  return {
    travelPct,
    travelLine,
    officeDays,
    officeLine,
    dataPlumbing,
    quota: q ? lineOf(t, q.index) : null,
    customerFacing: cf >= 8 ? "high" : cf >= 3 ? "some" : "low"
  };
}

// src/lib/robots.ts
var BOT_NAME = "CareerAgentBot";
function parseRobotsFull(text, agent = BOT_NAME) {
  const groups = [];
  let cur = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2].trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [] };
        groups.push(cur);
      }
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if ((key === "allow" || key === "disallow") && cur) {
      lastWasAgent = false;
      if (key === "disallow" && value === "") continue;
      cur.rules.push({ allow: key === "allow", pattern: value });
    } else if (key === "crawl-delay" && cur) {
      lastWasAgent = false;
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) cur.delay = Math.min(n, 30);
    } else {
      lastWasAgent = false;
    }
  }
  const me = agent.toLowerCase();
  const named = groups.filter((g) => g.agents.some((a) => a !== "*" && me.includes(a)));
  const chosen = named.length ? named : groups.filter((g) => g.agents.includes("*"));
  const delay = Math.max(0, ...chosen.map((g) => g.delay ?? 0));
  return { rules: chosen.flatMap((g) => g.rules), delayMs: delay * 1e3 };
}
function matches(pattern, path) {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const re = new RegExp("^" + body.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + (anchored ? "$" : ""));
  return re.test(path) ? pattern.length : -1;
}
function allowedBy(rules, pathAndQuery) {
  let best = null, bestLen = -1;
  for (const r of rules) {
    const n = matches(r.pattern, pathAndQuery);
    if (n > bestLen || n === bestLen && n >= 0 && r.allow) {
      best = r;
      bestLen = n;
    }
  }
  return best ? best.allow : true;
}
var cache = /* @__PURE__ */ new Map();
var lastHit = /* @__PURE__ */ new Map();
var denyWhy = /* @__PURE__ */ new Map();
async function robotsAllows(url, f = fetch) {
  const u = new URL(url);
  const key = u.origin;
  if (!cache.has(key)) {
    cache.set(key, (async () => {
      try {
        const r = await f(`${u.origin}/robots.txt`, { headers: { "user-agent": `${BOT_NAME}/0.1 (+https://github.com/ayushjainid/mycareeragent)` }, redirect: "follow" });
        if (!r.ok) await r.body?.cancel().catch(() => {
        });
        if (r.status >= 400 && r.status < 500) return { rules: [], delayMs: 0 };
        if (!r.ok) {
          denyWhy.set(key, `robots.txt returned HTTP ${r.status}`);
          return "deny-all";
        }
        return parseRobotsFull(await r.text());
      } catch (e) {
        const c = e.cause;
        denyWhy.set(key, `robots.txt unreachable (${c?.code ?? c?.message ?? e.message})`);
        return "deny-all";
      }
    })());
  }
  const p = await cache.get(key);
  return p === "deny-all" ? false : allowedBy(p.rules, u.pathname + u.search);
}
var queue = /* @__PURE__ */ new Map();
async function honourDelay(url) {
  const origin = new URL(url).origin;
  const p = await cache.get(origin);
  const delay = p && p !== "deny-all" ? p.delayMs : 0;
  if (!delay) return;
  const turn = (queue.get(origin) ?? Promise.resolve()).then(async () => {
    const wait = (lastHit.get(origin) ?? 0) + delay - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastHit.set(origin, Date.now());
  });
  queue.set(origin, turn);
  await turn;
}
var RobotsDisallowedError = class extends Error {
};
function politeFetch(base = fetch) {
  return async (input, init) => {
    if (typeof process !== "undefined" && process.env?.MCA_SKIP_ROBOTS === "1") return base(input, init);
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!await robotsAllows(url, base)) {
      const u = new URL(url);
      const why = denyWhy.get(u.origin);
      throw new RobotsDisallowedError(why ? `${u.host}: ${why}; not fetching until it can be read` : `${u.host}: robots.txt asks bots not to fetch ${u.pathname}`);
    }
    await honourDelay(url);
    return base(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(6e4) });
  };
}
function paceMs(fallback) {
  const v = typeof process !== "undefined" ? process.env?.MCA_PACE_MS : void 0;
  return v !== void 0 && v !== "" && Number.isFinite(Number(v)) ? Number(v) : fallback;
}

// src/lib/html.ts
var escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function guardedDescription(parts) {
  const markup = parts.map((p) => p.html ? `<div>${p.html}</div>` : p.plain ? `<div>${escapeHtml(p.plain).replace(/\n/g, "<br>")}</div>` : "").filter(Boolean).join("\n");
  const { text, report } = guardPosting(markup, "html");
  return { text, integrity: report };
}

// src/ats/more.ts
var BoardGoneError = class extends Error {
};
var UA = { "user-agent": "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)", accept: "application/json" };
var TECH_TITLE = /\b(engineer|engineering|developer|software|programmer|data|scientist|science|machine learning|\bml\b|\bai\b|analytics|analyst|architect|devops|sre|site reliability|platform|infrastructure|cloud|security|cyber|product manager|technical|technology|qa|quality assurance|test|sdet|firmware|embedded|mobile|ios|android|frontend|front-end|backend|back-end|full[- ]?stack|database|network)\b/i;
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var str = (v) => typeof v === "string" && v.trim() ? v.trim() : null;
var num = (v) => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null;
function toIso(v) {
  if (typeof v === "string") {
    const s = v.replace(" UTC", "Z").replace(/^(\d{4}-\d{2}-\d{2}) (\d)/, "$1T$2");
    if (!Number.isNaN(Date.parse(s))) return new Date(s).toISOString();
  }
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v).toISOString();
  return null;
}
function remoteFrom(...hints) {
  const h = hints.filter((x) => typeof x === "string").join(" ").toLowerCase();
  if (/\bhybrid\b/.test(h)) return "hybrid";
  if (/\bremote\b/.test(h)) return "remote";
  if (/on-?site|in[- ]office/.test(h)) return "onsite";
  return "unknown";
}
async function getJson(url, f, init = {}) {
  const r = await f(url, { ...init, headers: { ...UA, ...init.headers } });
  if (!r.ok) await r.body?.cancel().catch(() => {
  });
  if (r.status === 404 || r.status === 410) throw new BoardGoneError(`${url} not found`);
  if (!r.ok) throw new Error(`${new URL(url).host} HTTP ${r.status}`);
  return r.json();
}
async function mapLimit(items, n, fn) {
  const out2 = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const k = i++;
      out2[k] = await fn(items[k]);
    }
  }));
  return out2;
}
function workdayParts(board) {
  const m = /^(?:https?:\/\/)?([a-z0-9-]+)\.(wd\d+)\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([A-Za-z0-9_-]+)\/?$/.exec(board.trim());
  return m ? { host: `${m[1]}.${m[2]}.myworkdayjobs.com`, tenant: m[1], site: m[3] } : null;
}
function parseWorkdayDetail(body, item, base) {
  const info = isObj(body) && isObj(body.jobPostingInfo) ? body.jobPostingInfo : null;
  if (!info) return null;
  const title = str(info.title) ?? item.title;
  const id = str(info.jobReqId) ?? str(info.id) ?? item.externalPath;
  const { text, integrity } = guardedDescription([{ html: str(info.jobDescription) }]);
  const extra = Array.isArray(info.additionalLocations) ? info.additionalLocations.filter((x) => typeof x === "string") : [];
  const location = [str(info.location) ?? item.locationsText ?? null, ...extra].filter(Boolean).join("; ") || null;
  return {
    atsVendor: "workday",
    atsJobId: id,
    title,
    locationText: location,
    remoteType: remoteFrom(str(info.remoteType), location, title),
    pay: parsePayFromText(text),
    postedAt: toIso(info.startDate),
    applyUrl: str(info.externalUrl) ?? `${base}${item.externalPath}`,
    descriptionText: text,
    integrity
  };
}
async function fetchWorkday(board, opts = {}) {
  const p = workdayParts(board);
  if (!p) throw new Error(`workday board "${board}" should look like tenant.wd5.myworkdayjobs.com/SiteName`);
  const f = opts.fetcher ?? fetch;
  const api = `https://${p.host}/wday/cxs/${p.tenant}/${p.site}`;
  const items = [];
  const maxPages = opts.maxPages ?? 50;
  let reported = null;
  let ended = false;
  const gap = opts.gapMs ?? paceMs(600);
  let refused = false;
  for (let page = 0; page < maxPages; page++) {
    let body;
    try {
      body = await getJson(`${api}/jobs`, f, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ appliedFacets: {}, limit: 20, offset: page * 20, searchText: "" })
      });
    } catch (e) {
      if (page > 0 && /HTTP (429|403|503)/.test(e.message)) {
        refused = true;
        break;
      }
      throw e;
    }
    if (gap) await new Promise((r) => setTimeout(r, gap));
    const posts = isObj(body) && Array.isArray(body.jobPostings) ? body.jobPostings.filter(isObj) : [];
    if (page === 0 && isObj(body)) reported = num(body.total);
    for (const j of posts) {
      const title = str(j.title), path = str(j.externalPath);
      if (title && path) items.push({ title, externalPath: path, locationsText: str(j.locationsText) ?? void 0 });
    }
    if (posts.length < 20) {
      ended = true;
      break;
    }
    if (reported !== null && items.length >= Math.min(reported, 2e3)) {
      ended = true;
      break;
    }
  }
  const complete = !refused && ended && (reported === null ? items.length > 0 : items.length >= reported && reported < 2e3);
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = [];
  const todo = [];
  for (const it of items) {
    if (known.has(it.externalPath)) touch.push(it.externalPath);
    else if (TECH_TITLE.test(it.title)) todo.push(it);
  }
  const base = `https://${p.host}/en-US/${p.site}`;
  let slowed = false;
  const details = await mapLimit(todo.slice(0, opts.maxDetails ?? 150), 2, async (it) => {
    if (slowed) return null;
    try {
      const d = parseWorkdayDetail(await getJson(`${api}${it.externalPath}`, f), it, base);
      if (gap) await new Promise((r) => setTimeout(r, gap));
      return d;
    } catch (e) {
      if (/HTTP (429|403|503)/.test(e.message)) slowed = true;
      return null;
    }
  });
  const jobs = details.flatMap((j, k) => j ? [{ ...j, atsJobId: todo[k].externalPath }] : []);
  return { jobs, touch, complete };
}
function parseSmartRecruitersDetail(body) {
  if (!isObj(body)) return null;
  const id = str(body.id) ?? (body.id != null ? String(body.id) : null);
  const title = str(body.name);
  if (!id || !title) return null;
  const loc = isObj(body.location) ? body.location : {};
  const location = [str(loc.city), str(loc.region), str(loc.country)?.toUpperCase()].filter(Boolean).join(", ") || null;
  const sections = isObj(body.jobAd) && isObj(body.jobAd.sections) ? body.jobAd.sections : {};
  const part = (k) => isObj(sections[k]) ? str(sections[k].text) : null;
  const { text, integrity } = guardedDescription([
    { html: part("jobDescription") },
    { html: part("qualifications") },
    { html: part("additionalInformation") }
  ]);
  return {
    atsVendor: "smartrecruiters",
    atsJobId: id,
    title,
    locationText: location,
    remoteType: loc.remote === true ? "remote" : remoteFrom(location, title),
    pay: parsePayFromText(text),
    postedAt: toIso(body.releasedDate),
    applyUrl: str(body.applyUrl) ?? str(body.postingUrl),
    descriptionText: text,
    integrity
  };
}
async function fetchSmartRecruiters(company, opts = {}) {
  const f = opts.fetcher ?? fetch;
  const base = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(company)}/postings`;
  const list = [];
  let reported = null;
  let ended = false;
  const maxPages = opts.maxPages ?? 20;
  for (let page = 0; page < maxPages; page++) {
    const body = await getJson(`${base}?limit=100&offset=${page * 100}`, f);
    const content = isObj(body) && Array.isArray(body.content) ? body.content.filter(isObj) : [];
    if (page === 0 && isObj(body)) reported = num(body.totalFound);
    for (const j of content) {
      const id = j.id != null ? String(j.id) : null, name = str(j.name);
      if (id && name) list.push({ id, name });
    }
    if (content.length < 100 || reported !== null && list.length >= reported) {
      ended = true;
      break;
    }
  }
  const total = ended && (reported === null || list.length >= reported) ? list.length : Infinity;
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = list.filter((j) => known.has(j.id)).map((j) => j.id);
  const todo = list.filter((j) => !known.has(j.id) && TECH_TITLE.test(j.name));
  const cap = opts.maxDetails ?? 150;
  const details = await mapLimit(todo.slice(0, cap), 4, async (j) => {
    try {
      return parseSmartRecruitersDetail(await getJson(`${base}/${encodeURIComponent(j.id)}`, f));
    } catch {
      return null;
    }
  });
  return { jobs: details.filter((j) => !!j), touch, complete: list.length >= total && todo.length <= cap };
}
function parseWorkable(body) {
  const jobs = isObj(body) && Array.isArray(body.jobs) ? body.jobs.filter(isObj) : [];
  return jobs.flatMap((j) => {
    const id = str(j.shortcode) ?? str(j.code);
    const title = str(j.title);
    if (!id || !title) return [];
    const locs2 = Array.isArray(j.locations) ? j.locations.filter(isObj).filter((l) => l.hidden !== true) : [];
    const location = (locs2.length ? locs2.map((l) => [str(l.city), str(l.region), str(l.country)].filter(Boolean).join(", ")) : [[str(j.city), str(j.state), str(j.country)].filter(Boolean).join(", ")]).filter(Boolean).join("; ") || null;
    const { text, integrity } = guardedDescription([{ html: str(j.description) }]);
    return [{
      atsVendor: "workable",
      atsJobId: id,
      title,
      locationText: location,
      remoteType: j.telecommuting === true ? "remote" : remoteFrom(str(j.workplace), location, title),
      pay: parsePayFromText(text),
      postedAt: toIso(j.published_on) ?? toIso(j.created_at),
      applyUrl: str(j.application_url) ?? str(j.url) ?? str(j.shortlink),
      descriptionText: text,
      integrity
    }];
  });
}
async function fetchWorkable(account, opts = {}) {
  const body = await getJson(`https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(account)}?details=true`, opts.fetcher ?? fetch);
  return { jobs: parseWorkable(body), touch: [], complete: true };
}
function parseRecruitee(body) {
  const offers = isObj(body) && Array.isArray(body.offers) ? body.offers.filter(isObj) : [];
  return offers.flatMap((o) => {
    const id = o.id != null ? String(o.id) : null;
    const title = str(o.title);
    if (!id || !title) return [];
    if (o.status && o.status !== "published") return [];
    const location = str(o.location) ?? ([str(o.city), str(o.country)].filter(Boolean).join(", ") || null);
    const { text, integrity } = guardedDescription([{ html: str(o.description) }, { html: str(o.requirements) }]);
    let pay = null;
    if (isObj(o.salary) && (num(o.salary.min) !== null || num(o.salary.max) !== null)) {
      const per = String(o.salary.period ?? "year");
      pay = { min: num(o.salary.min), max: num(o.salary.max), currency: str(o.salary.currency), period: /hour/.test(per) ? "hour" : /month/.test(per) ? "month" : "year", source: "structured" };
    }
    return [{
      atsVendor: "recruitee",
      atsJobId: id,
      title,
      locationText: location,
      remoteType: o.remote === true ? "remote" : o.hybrid === true ? "hybrid" : o.on_site === true ? "onsite" : remoteFrom(location, title),
      pay: pay ?? parsePayFromText(text),
      postedAt: toIso(o.published_at) ?? toIso(o.created_at),
      applyUrl: str(o.careers_apply_url) ?? str(o.careers_url),
      descriptionText: text,
      integrity
    }];
  });
}
async function fetchRecruitee(company, opts = {}) {
  if (!/^[a-z0-9-]+$/i.test(company)) throw new Error(`recruitee board "${company}" should be the subdomain, e.g. "acme"`);
  const body = await getJson(`https://${company.toLowerCase()}.recruitee.com/api/offers/`, opts.fetcher ?? fetch);
  return { jobs: parseRecruitee(body), touch: [], complete: true };
}

// src/ats/sites.ts
var UA2 = { "user-agent": "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)", accept: "application/json" };
var isObj2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var str2 = (v) => typeof v === "string" && v.trim() ? v.trim() : null;
var num2 = (v) => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null;
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var SlowDownError = class extends Error {
};
async function getJson2(url, f, init = {}) {
  const r = await f(url, { ...init, headers: { ...UA2, ...init.headers } });
  if (!r.ok) await r.body?.cancel().catch(() => {
  });
  if (r.status === 404 || r.status === 410) throw new BoardGoneError(`${url} not found`);
  if (r.status === 429 || r.status === 403 || r.status === 503) throw new SlowDownError(`${new URL(url).host} HTTP ${r.status}`);
  if (!r.ok) throw new Error(`${new URL(url).host} HTTP ${r.status}`);
  return r.json();
}
function remoteFrom2(...hints) {
  const h = hints.filter(Boolean).join(" ").toLowerCase();
  if (/\bhybrid\b/.test(h)) return "hybrid";
  if (/\bremote\b|work from home|telecommut/.test(h)) return "remote";
  if (/on-?site|in[- ]office/.test(h)) return "onsite";
  return "unknown";
}
var isoDate = (v) => {
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v < 1e12 ? v * 1e3 : v).toISOString();
  if (typeof v === "string" && !Number.isNaN(Date.parse(v))) return new Date(v).toISOString();
  return null;
};
var TARGET_ISO2 = /* @__PURE__ */ new Set(["US", "GB", "IE", "CA", "IT"]);
var TARGET_NAMES = /\b(united states|usa|united kingdom|uk|england|scotland|wales|northern ireland|ireland|canada|italy|italia)\b/i;
var AMAZON_CATEGORIES = [
  "software-development",
  "machine-learning-science",
  "data-science",
  "research-science",
  "solutions-architect",
  "systems-quality-security-engineering",
  "project-program-product-management-technical",
  "hardware-development",
  "business-intelligence",
  "database-administration",
  "operations-it-support-engineering",
  "economics"
];
var AMAZON_COUNTRIES = ["USA", "GBR", "IRL", "CAN", "ITA"];
function parseAmazonJob(j) {
  if (!isObj2(j)) return null;
  const id = str2(j.id_icims) ?? (j.id_icims != null ? String(j.id_icims) : null) ?? str2(j.id);
  const title = str2(j.title);
  if (!id || !title) return null;
  const { text, integrity } = guardedDescription([
    { html: str2(j.description) },
    { html: str2(j.basic_qualifications) ? `<h3>Basic qualifications</h3>${j.basic_qualifications}` : null },
    { html: str2(j.preferred_qualifications) ? `<h3>Preferred qualifications</h3>${j.preferred_qualifications}` : null }
  ]);
  const location = str2(j.normalized_location) ?? str2(j.location);
  return {
    atsVendor: "amazon",
    atsJobId: id,
    title,
    locationText: location,
    remoteType: remoteFrom2(location, title),
    pay: parsePayFromText(text),
    postedAt: isoDate(j.posted_date),
    applyUrl: str2(j.job_path) ? `https://www.amazon.jobs${j.job_path}` : `https://www.amazon.jobs/en/jobs/${id}`,
    descriptionText: text,
    integrity
  };
}
async function fetchAmazon(_board, opts = {}) {
  const f = opts.fetcher ?? fetch;
  const gap = opts.gapMs ?? paceMs(400);
  const seen = /* @__PURE__ */ new Map();
  let complete = true;
  const maxPages = opts.maxPages ?? 100;
  let pages = 0, okPages = 0;
  let lastError = null;
  outer: for (const country of AMAZON_COUNTRIES) {
    for (const cat of AMAZON_CATEGORIES) {
      let offset = 0, hits = null, got = 0;
      for (; ; ) {
        if (pages++ >= maxPages) {
          complete = false;
          break outer;
        }
        let body;
        try {
          body = await getJson2(`https://www.amazon.jobs/en/search.json?result_limit=100&offset=${offset}&sort=recent&country=${country}&category[]=${cat}`, f);
        } catch (e) {
          complete = false;
          lastError = e;
          if (e instanceof SlowDownError) break outer;
          break;
        }
        okPages++;
        const list = isObj2(body) && Array.isArray(body.jobs) ? body.jobs : [];
        if (hits === null && isObj2(body)) hits = num2(body.hits);
        for (const j of list) {
          const n = parseAmazonJob(j);
          if (n) seen.set(n.atsJobId, n);
        }
        got += list.length;
        offset += list.length;
        await sleep(gap);
        if (list.length < 100 || hits !== null && got >= hits) break;
        if (offset >= 1e4) {
          complete = false;
          break;
        }
      }
      if (hits !== null && got < hits) complete = false;
    }
  }
  if (okPages === 0 && lastError) throw lastError;
  return { jobs: [...seen.values()], touch: [], complete };
}
function eightfoldParts(board) {
  const [host, domain] = board.split("|").map((s) => s.trim());
  return host && domain ? { host, domain } : null;
}
function efItem(p, host) {
  const id = p.id != null ? String(p.id) : null;
  const title = str2(p.name) ?? str2(p.title);
  if (!id || !title) return null;
  const locs2 = (Array.isArray(p.standardizedLocations) && p.standardizedLocations.length ? p.standardizedLocations : Array.isArray(p.locations) ? p.locations : [str2(p.location)]).filter((x) => typeof x === "string");
  const url = str2(p.canonicalPositionUrl) ?? (str2(p.positionUrl) ? `https://${host}${p.positionUrl}` : null);
  return {
    id,
    title,
    locations: locs2,
    posted: isoDate(p.postedTs ?? p.t_create),
    remote: str2(p.workLocationOption) ?? str2(p.location_flexibility),
    desc: str2(p.jobDescription) ?? str2(p.job_description),
    url
  };
}
var efInTarget = (it) => it.locations.some((l) => TARGET_NAMES.test(l) || /,\s*(US|GB|IE|CA|IT)\s*$/.test(l)) || it.locations.length === 0;
async function fetchEightfold(board, opts = {}) {
  const p = eightfoldParts(board);
  if (!p) throw new Error(`eightfold board "${board}" should look like host|domain`);
  const f = opts.fetcher ?? fetch;
  const gap = opts.gapMs ?? paceMs(1500);
  const items = [];
  let complete = false, reported = null, pcsx = true;
  const maxPages = opts.maxPages ?? 400;
  try {
    for (let page = 0, start = 0; page < maxPages; page++) {
      let body;
      if (pcsx) {
        try {
          body = await getJson2(`https://${p.host}/api/pcsx/search?domain=${encodeURIComponent(p.domain)}&query=&location=&start=${start}&sort_by=timestamp`, f);
        } catch (e) {
          if (page === 0 && !/HTTP 429/.test(e.message)) {
            pcsx = false;
            page--;
            continue;
          }
          throw e;
        }
      } else {
        body = await getJson2(`https://${p.host}/api/apply/v2/jobs?domain=${encodeURIComponent(p.domain)}&start=${start}&num=100&sort_by=timestamp`, f);
      }
      const data = isObj2(body) && isObj2(body.data) ? body.data : isObj2(body) ? body : {};
      const list = Array.isArray(data.positions) ? data.positions.filter(isObj2) : [];
      if (pcsx && page === 0 && !list.length) {
        pcsx = false;
        page--;
        continue;
      }
      if (reported === null) reported = num2(data.count) ?? num2(data.total) ?? num2(data.totalCount);
      for (const x of list) {
        const it = efItem(x, p.host);
        if (it) items.push(it);
      }
      start += list.length;
      await sleep(gap);
      if (!list.length || reported !== null && start >= reported) {
        complete = reported === null ? items.length > 0 : start >= reported;
        break;
      }
    }
  } catch (e) {
    if (!(e instanceof SlowDownError) && items.length === 0) throw e;
    complete = false;
  }
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = [];
  const todo = [];
  for (const it of items) {
    if (known.has(it.id)) touch.push(it.id);
    else if (TECH_TITLE.test(it.title) && efInTarget(it)) todo.push(it);
  }
  const cap = opts.maxDetails ?? 200;
  const jobs = [];
  let lastError;
  for (const it of todo.slice(0, cap)) {
    let desc = it.desc;
    let url = it.url;
    if (!desc) {
      try {
        const d = await getJson2(pcsx ? `https://${p.host}/api/pcsx/position_details?position_id=${it.id}&domain=${encodeURIComponent(p.domain)}&hl=en` : `https://${p.host}/api/apply/v2/jobs/${it.id}?domain=${encodeURIComponent(p.domain)}`, f);
        const dd = isObj2(d) && isObj2(d.data) ? d.data : isObj2(d) ? d : {};
        desc = str2(dd.jobDescription) ?? str2(dd.job_description);
        url = str2(dd.publicUrl) ?? str2(dd.canonicalPositionUrl) ?? url;
      } catch (e) {
        lastError = e.message;
        if (e instanceof SlowDownError) {
          complete = false;
          break;
        }
        continue;
      }
      await sleep(gap);
    }
    const { text, integrity } = guardedDescription([{ html: desc }]);
    const location = it.locations.join("; ") || null;
    jobs.push({
      atsVendor: "eightfold",
      atsJobId: it.id,
      title: it.title,
      locationText: location,
      remoteType: remoteFrom2(it.remote, location, it.title),
      pay: parsePayFromText(text),
      postedAt: it.posted,
      applyUrl: url ?? `https://${p.host}/careers/job/${it.id}`,
      descriptionText: text,
      integrity
    });
  }
  return { jobs, touch, complete, listed: items.length, sample: [`todo ${todo.length}`, `pcsx ${pcsx}`, ...lastError ? [lastError] : []] };
}
function oracleParts(board) {
  const [host, site] = board.split("|").map((s) => s.trim());
  return host && site ? { host, site } : null;
}
async function fetchOracle(board, opts = {}) {
  const p = oracleParts(board);
  if (!p) throw new Error(`oracle board "${board}" should look like host|siteNumber`);
  const f = opts.fetcher ?? fetch;
  const gap = opts.gapMs ?? paceMs(400);
  const api = `https://${p.host}/hcmRestApi/resources/latest`;
  const items = [];
  let reported = null, complete = false;
  const maxPages = opts.maxPages ?? 200;
  try {
    for (let page = 0, offset = 0; page < maxPages; page++) {
      const body = await getJson2(`${api}/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations&finder=findReqs;siteNumber=${p.site},limit=100,offset=${offset},sortBy=POSTING_DATES_DESC`, f);
      const search = isObj2(body) && Array.isArray(body.items) && isObj2(body.items[0]) ? body.items[0] : {};
      if (reported === null) reported = num2(search.TotalJobsCount);
      const list = Array.isArray(search.requisitionList) ? search.requisitionList.filter(isObj2) : [];
      for (const r of list) {
        const id = str2(r.Id) ?? (r.Id != null ? String(r.Id) : null), title = str2(r.Title);
        if (!id || !title) continue;
        const sec = Array.isArray(r.secondaryLocations) ? r.secondaryLocations.filter(isObj2).map((s) => str2(s.Name)).filter((x) => !!x) : [];
        items.push({
          id,
          title,
          location: [str2(r.PrimaryLocation), ...sec].filter(Boolean).join("; ") || null,
          country: str2(r.PrimaryLocationCountry),
          posted: isoDate(r.PostedDate),
          workplace: str2(r.WorkplaceType)
        });
      }
      offset += list.length;
      await sleep(gap);
      if (!list.length || reported !== null && offset >= reported) {
        complete = reported === null ? items.length > 0 : offset >= reported;
        break;
      }
    }
  } catch (e) {
    if (!(e instanceof SlowDownError) && items.length === 0) throw e;
    complete = false;
  }
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = [];
  const todo = [];
  for (const it of items) {
    if (known.has(it.id)) touch.push(it.id);
    else if (TECH_TITLE.test(it.title) && (!it.country || TARGET_ISO2.has(it.country.toUpperCase()))) todo.push(it);
  }
  const cap = opts.maxDetails ?? 200;
  const jobs = [];
  for (const it of todo.slice(0, cap)) {
    let d;
    try {
      d = await getJson2(`${api}/recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22${it.id}%22,siteNumber=${p.site}`, f);
    } catch (e) {
      if (e instanceof SlowDownError) {
        complete = false;
        break;
      }
      continue;
    }
    await sleep(gap);
    const x = isObj2(d) && Array.isArray(d.items) && isObj2(d.items[0]) ? d.items[0] : {};
    const { text, integrity } = guardedDescription([
      { html: str2(x.ExternalDescriptionStr) },
      { html: str2(x.ExternalResponsibilitiesStr) },
      { html: str2(x.ExternalQualificationsStr) }
    ]);
    jobs.push({
      atsVendor: "oracle",
      atsJobId: it.id,
      title: it.title,
      locationText: it.location,
      remoteType: remoteFrom2(it.workplace, it.location, it.title),
      pay: parsePayFromText(text),
      postedAt: it.posted,
      applyUrl: `https://${p.host}/hcmUI/CandidateExperience/en/sites/${p.site}/job/${it.id}`,
      descriptionText: text,
      integrity
    });
  }
  return { jobs, touch, complete };
}

// src/ats/feeds.ts
var UA3 = { "user-agent": "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)" };
var isObj3 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var str3 = (v) => typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : null;
var num3 = (v) => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null;
var sleep2 = (ms) => ms ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve();
var iso = (v) => typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : typeof v === "number" ? new Date(v < 1e12 ? v * 1e3 : v).toISOString() : null;
async function get(url, f, accept = "application/json") {
  const r = await f(url, { headers: { ...UA3, accept }, redirect: "follow" });
  if (!r.ok) await r.body?.cancel().catch(() => {
  });
  if (r.status === 404 || r.status === 410) throw new BoardGoneError(`${url} not found`);
  if (r.status === 429 || r.status === 403 || r.status === 503) throw new SlowDownError(`${new URL(url).host} HTTP ${r.status}`);
  if (!r.ok) throw new Error(`${new URL(url).host} HTTP ${r.status}`);
  return r;
}
async function getJson3(url, f) {
  const r = await get(url, f);
  const t = await r.text();
  try {
    return JSON.parse(t);
  } catch {
    throw new BoardGoneError(`${url} did not answer JSON`);
  }
}
async function getText(url, f, accept = "text/html,application/xml;q=0.9,*/*;q=0.5") {
  const r = await get(url, f, accept);
  if (url.endsWith(".gz") && r.body && typeof DecompressionStream !== "undefined" && !/gzip/.test(r.headers.get("content-encoding") ?? "")) {
    return await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text();
  }
  return await r.text();
}
function remoteFrom3(...hints) {
  const h = hints.map((x) => x === true ? "remote" : x).filter((x) => typeof x === "string").join(" ").toLowerCase();
  if (/\bhybrid\b/.test(h)) return "hybrid";
  if (/\bremote\b|telecommute/.test(h)) return "remote";
  if (/on-?site|in[- ]office/.test(h)) return "onsite";
  return "unknown";
}
var COUNTRY_NAMES = {
  "united states": "US",
  usa: "US",
  "united states of america": "US",
  us: "US",
  "united kingdom": "GB",
  uk: "GB",
  gb: "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  ireland: "IE",
  ie: "IE",
  canada: "CA",
  ca: "CA",
  italy: "IT",
  italia: "IT",
  it: "IT"
};
function countryCode(v) {
  const s = (isObj3(v) ? str3(v.name) ?? str3(v["@id"]) : str3(v))?.toLowerCase();
  if (!s) return null;
  if (/^[a-z]{2}$/.test(s)) return s.toUpperCase();
  if (/^[a-z]{3}$/.test(s)) return { usa: "US", gbr: "GB", irl: "IE", can: "CA", ita: "IT" }[s] ?? s.toUpperCase();
  return COUNTRY_NAMES[s] ?? null;
}
function jobPostingsIn(html) {
  const out2 = [];
  const visit = (v) => {
    if (Array.isArray(v)) return v.forEach(visit);
    if (!isObj3(v)) return;
    const t = v["@type"];
    if (t === "JobPosting" || Array.isArray(t) && t.includes("JobPosting")) out2.push(v);
    if (Array.isArray(v["@graph"])) visit(v["@graph"]);
  };
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      visit(JSON.parse(m[1].trim()));
    } catch {
    }
  }
  return out2;
}
function payFromSchema(bs) {
  if (!isObj3(bs)) return null;
  const v = isObj3(bs.value) ? bs.value : bs;
  const min = num3(v.minValue) ?? num3(v.value), max = num3(v.maxValue) ?? num3(v.value);
  if (min === null && max === null) return null;
  const unit = (str3(v.unitText) ?? "").toUpperCase();
  const period = unit === "YEAR" ? "year" : unit === "MONTH" ? "month" : unit === "HOUR" ? "hour" : "unknown";
  return { min, max, currency: str3(bs.currency), period, source: "structured" };
}
function fromJobPosting(jp, vendor, id, url) {
  const title = str3(jp.title);
  if (!title) return null;
  const locs2 = (Array.isArray(jp.jobLocation) ? jp.jobLocation : [jp.jobLocation]).filter(isObj3);
  const addr = locs2.map((l) => isObj3(l.address) ? l.address : l);
  const place = addr.map((a) => [str3(a.addressLocality), str3(a.addressRegion), str3(isObj3(a.addressCountry) ? a.addressCountry.name : a.addressCountry)].filter(Boolean).join(", ")).filter(Boolean);
  const country = addr.map((a) => countryCode(a.addressCountry)).find(Boolean) ?? null;
  const { text, integrity } = guardedDescription([{ html: str3(jp.description) }]);
  const remote = str3(jp.jobLocationType) === "TELECOMMUTE" ? "remote" : remoteFrom3(place.join(" "), title);
  return {
    country,
    job: {
      atsVendor: vendor,
      atsJobId: id,
      title,
      locationText: place.join("; ") || null,
      remoteType: remote,
      pay: payFromSchema(jp.baseSalary) ?? parsePayFromText(text),
      postedAt: iso(jp.datePosted),
      applyUrl: str3(jp.url) ?? url,
      descriptionText: text,
      integrity
    }
  };
}
var inTarget = (country) => country === null || TARGET_ISO2.has(country);
var ELSEWHERE = /(^|[\s/])(bengaluru|bangalore|hyderabad|pune|chennai|noida|gurgaon|gurugram|mumbai|kolkata|kochi|coimbatore|mysore|nagpur|ahmedabad|jaipur|chandigarh|indore|bhubaneswar|thiruvananthapuram|visakhapatnam|vadodara|lucknow|india|ind|manila|taguig|cebu|philippines|mexico|ciudad|guadalajara|monterrey|krakow|warsaw|wroclaw|poland|bucharest|romania|budapest|prague|brno|sofia|bulgaria|cairo|egypt|casablanca|morocco|sao|paulo|brazil|campinas|buenos|aires|argentina|caba|bogota|colombia|santiago|chile|lima|peru|shanghai|beijing|shenzhen|china|dalian|chengdu|tokyo|japan|singapore|kuala|lumpur|malaysia|penang|bangkok|jakarta|vietnam|hanoi|seoul|korea|taipei|taiwan|sydney|melbourne|australia|auckland|tel|aviv|israel|dubai|riyadh|johannesburg|paris|france|madrid|barcelona|spain|lisbon|portugal|berlin|munich|frankfurt|germany|amsterdam|netherlands|brussels|zurich|stockholm|copenhagen|oslo|helsinki|vienna|istanbul|turkey|hong|kong|nicosia|cyprus|chennai)($|[\s/])/i;
function microdataPosting(html) {
  if (!/itemtype=["']https?:\/\/schema\.org\/JobPosting["']/i.test(html)) return null;
  const prop = (name) => {
    const m = new RegExp(`itemprop=["']${name}["'][^>]*?(?:content=["']([^"']*)["'][^>]*)?>([\\s\\S]*?)<\\/`, "i").exec(html);
    if (!m) return null;
    return (m[1] ?? m[2] ?? "").trim() || null;
  };
  const desc = (() => {
    const m = /itemprop=["']description["'][^>]*>([\s\S]*?)<\/(?:span|div|section)>\s*(?:<\/(?:span|div|section)>\s*){0,3}/i.exec(html);
    return m ? m[1] : null;
  })();
  const strip = (v) => v ? v.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : null;
  return {
    "@type": "JobPosting",
    title: strip(prop("title")),
    description: desc,
    datePosted: strip(prop("datePosted")),
    jobLocation: { address: { addressLocality: strip(prop("addressLocality")), addressRegion: strip(prop("addressRegion")), addressCountry: strip(prop("addressCountry")) } }
  };
}
function sitemapParts(board) {
  const [url, pat] = board.split("|");
  if (!url || !/^https:\/\//.test(url)) return null;
  try {
    return { url, pattern: new RegExp(pat || "/jobs?/", "i") };
  } catch {
    return null;
  }
}
function locs(xml) {
  const out2 = [];
  for (const m of xml.matchAll(/<(?:url|sitemap)>([\s\S]*?)<\/(?:url|sitemap)>/g)) {
    const loc = /<loc>\s*([^<\s]+)\s*<\/loc>/.exec(m[1])?.[1];
    if (loc) out2.push({ loc: loc.replace(/&amp;/g, "&"), lastmod: /<lastmod>\s*([^<\s]+)/.exec(m[1])?.[1] ?? null });
  }
  return out2;
}
async function fetchSitemap(boardIn, opts = {}) {
  const { board, place } = splitDefault(boardIn);
  const p = sitemapParts(board);
  if (!p) throw new Error(`sitemap board "${board}" should look like https://host/sitemap.xml|pattern`);
  const f = opts.fetcher ?? fetch;
  const gap = opts.gapMs ?? paceMs(500);
  const root = await getText(p.url, f);
  let entries = locs(root);
  let complete = true;
  if (/<sitemapindex/i.test(root)) {
    const subs = entries.map((e) => e.loc);
    const jobSubs = subs.filter((u) => /job|career|position|requisition/i.test(u));
    entries = [];
    for (const u of (jobSubs.length ? jobSubs : subs).slice(0, 40)) {
      try {
        entries.push(...locs(await getText(u, f)));
      } catch (e) {
        complete = false;
        if (e instanceof SlowDownError) break;
      }
      await sleep2(gap);
    }
  }
  const LOCALE = /^\/[a-z]{2}(?:[-_][a-z]{2})?(?=\/)/i;
  const all = entries.filter((e) => p.pattern.test(new URL(e.loc, p.url).pathname)).sort((a, b) => Number(!/^\/en\b/i.test(new URL(a.loc).pathname)) - Number(!/^\/en\b/i.test(new URL(b.loc).pathname)));
  const seenKey = /* @__PURE__ */ new Set();
  const jobs = all.filter((e) => {
    const key = new URL(e.loc).pathname.replace(LOCALE, "").toLowerCase();
    if (seenKey.has(key)) return false;
    seenKey.add(key);
    return true;
  });
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = [];
  const todo = [];
  for (const e of jobs) {
    const id = new URL(e.loc).pathname;
    const words2 = decodeURIComponent(id).replace(/[-_/+%()]/g, " ");
    const titled = words2.split(/\s+/).filter((w) => /^[a-z]{4,}$/i.test(w) && !/^(jobs?|careers?|details?|position|opening|requisition|search|view)$/i.test(w)).length > 0;
    if (known.has(id)) touch.push(id);
    else if ((!titled || TECH_TITLE.test(words2)) && !ELSEWHERE.test(words2.toLowerCase())) todo.push(e.loc);
  }
  const out2 = [];
  for (const url of todo.slice(0, opts.maxDetails ?? 300)) {
    let html;
    try {
      html = await getText(url, f);
    } catch (e) {
      if (e instanceof SlowDownError) break;
      continue;
    }
    await sleep2(gap);
    const jp = jobPostingsIn(html)[0] ?? microdataPosting(html);
    const n = jp && fromJobPosting(jp, "sitemap", new URL(url).pathname, url);
    if (n && TECH_TITLE.test(n.job.title)) out2.push(withPlace(n.job, place));
  }
  return { jobs: out2, touch, complete: complete && jobs.length > 0, listed: jobs.length, sample: (todo.length ? todo : jobs.map((e) => e.loc)).slice(0, 3) };
}
async function fetchTeamtailor(board, opts = {}) {
  const f = opts.fetcher ?? fetch;
  const host = board.includes(".") ? board : `${board}.teamtailor.com`;
  let url = `https://${host}/jobs.json`;
  const jobs = [];
  let name = null, pages = 0, complete = false;
  while (url && pages++ < (opts.maxPages ?? 30)) {
    const body = await getJson3(url, f);
    if (!isObj3(body)) throw new BoardGoneError(`${host} answered no feed`);
    name ??= str3(body.title);
    for (const it of Array.isArray(body.items) ? body.items.filter(isObj3) : []) {
      const jp = isObj3(it._jobposting) ? it._jobposting : { "@type": "JobPosting", title: it.title, description: it.content_html, datePosted: it.date_published };
      const n = fromJobPosting(jp, "teamtailor", String(it.id ?? it.url), str3(it.url));
      if (n && inTarget(n.country)) jobs.push(n.job);
    }
    url = str3(body.next_url);
    if (!url) complete = true;
    await sleep2(opts.gapMs ?? paceMs(300));
  }
  return { jobs, touch: [], complete, name };
}
var xmlText = (block, tag2) => {
  const m = new RegExp(`<${tag2}>([\\s\\S]*?)</${tag2}>`).exec(block);
  return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, "").trim() : null;
};
function parsePersonio(xml, host) {
  const out2 = [];
  for (const m of xml.matchAll(/<position>([\s\S]*?)<\/position>/g)) {
    const b = m[1];
    const id = xmlText(b, "id"), title = xmlText(b, "name");
    if (!id || !title) continue;
    const parts = [...b.matchAll(/<jobDescription>([\s\S]*?)<\/jobDescription>/g)].map((d) => {
      const h = xmlText(d[1], "name"), v = xmlText(d[1], "value");
      return { html: `${h ? `<h3>${h}</h3>` : ""}${v ?? ""}` };
    });
    const { text, integrity } = guardedDescription(parts);
    const offices = [xmlText(b, "office"), ...[...b.matchAll(/<office>([^<]+)<\/office>/g)].map((o) => o[1])].filter(Boolean);
    const location = [...new Set(offices)].join("; ") || null;
    out2.push({
      atsVendor: "personio",
      atsJobId: id,
      title,
      locationText: location,
      remoteType: remoteFrom3(xmlText(b, "schedule"), location, title),
      pay: parsePayFromText(text),
      postedAt: iso(xmlText(b, "createdAt")),
      applyUrl: `https://${host}/job/${id}`,
      descriptionText: text,
      integrity
    });
  }
  return out2;
}
async function fetchPersonio(board, opts = {}) {
  const host = board.includes(".") ? board : `${board}.jobs.personio.de`;
  const xml = await getText(`https://${host}/xml?language=en`, opts.fetcher ?? fetch, "application/xml");
  if (!/<workzag-jobs/i.test(xml)) throw new BoardGoneError(`${host} answered no Personio feed`);
  return { jobs: parsePersonio(xml, host), touch: [], complete: true };
}
async function fetchBambooHR(board, opts = {}) {
  const f = opts.fetcher ?? fetch;
  const base = `https://${board}.bamboohr.com/careers`;
  const body = await getJson3(`${base}/list`, f);
  const list = isObj3(body) && Array.isArray(body.result) ? body.result.filter(isObj3) : null;
  if (!list) throw new BoardGoneError(`${board}.bamboohr.com answered no list`);
  const total = isObj3(body) && isObj3(body.meta) ? num3(body.meta.totalCount) : null;
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = [], todo = [];
  for (const j of list) {
    const id = str3(j.id), title = str3(j.jobOpeningName);
    if (!id || !title) continue;
    if (known.has(id)) touch.push(id);
    else if (TECH_TITLE.test(title)) todo.push(j);
  }
  const jobs = [];
  for (const j of todo.slice(0, opts.maxDetails ?? 100)) {
    let d;
    try {
      d = await getJson3(`${base}/${j.id}/detail`, f);
    } catch (e) {
      if (e instanceof SlowDownError) break;
      continue;
    }
    await sleep2(opts.gapMs ?? paceMs(300));
    const o = isObj3(d) && isObj3(d.result) && isObj3(d.result.jobOpening) ? d.result.jobOpening : {};
    const loc = isObj3(o.location) ? o.location : isObj3(j.location) ? j.location : {};
    const location = [str3(loc.city), str3(loc.state), str3(loc.addressCountry) ?? str3(loc.country)].filter(Boolean).join(", ") || null;
    const { text, integrity } = guardedDescription([{ html: str3(o.description) }, { plain: str3(o.compensation) ? `Compensation: ${o.compensation}` : null }]);
    jobs.push({
      atsVendor: "bamboohr",
      atsJobId: String(j.id),
      title: str3(o.jobOpeningName) ?? String(j.jobOpeningName),
      locationText: location,
      remoteType: remoteFrom3(j.isRemote === true, str3(o.locationType), location),
      pay: parsePayFromText(text),
      postedAt: iso(o.datePosted),
      applyUrl: `${base}/${j.id}`,
      descriptionText: text,
      integrity
    });
  }
  return { jobs, touch, complete: total === null || list.length >= total };
}
async function fetchRippling(board, opts = {}) {
  const f = opts.fetcher ?? fetch;
  const api = `https://api.rippling.com/platform/api/ats/v1/board/${encodeURIComponent(board)}/jobs`;
  const body = await getJson3(api, f);
  if (!Array.isArray(body)) throw new BoardGoneError(`rippling board ${board} answered no list`);
  const byId = /* @__PURE__ */ new Map();
  for (const j of body.filter(isObj3)) {
    const id = str3(j.uuid);
    if (id && !byId.has(id)) byId.set(id, j);
  }
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = [], todo = [];
  for (const [id, j] of byId) {
    if (known.has(id)) touch.push(id);
    else if (TECH_TITLE.test(str3(j.name) ?? "")) todo.push(j);
  }
  const jobs = [];
  for (const j of todo.slice(0, opts.maxDetails ?? 100)) {
    let d;
    try {
      d = await getJson3(`${api}/${j.uuid}`, f);
    } catch (e) {
      if (e instanceof SlowDownError) break;
      continue;
    }
    await sleep2(opts.gapMs ?? paceMs(300));
    const o = isObj3(d) ? d : {};
    const desc = isObj3(o.description) ? [str3(o.description.company), str3(o.description.role)] : [str3(o.description)];
    const { text, integrity } = guardedDescription(desc.map((h) => ({ html: h })));
    const places = (Array.isArray(o.workLocations) ? o.workLocations : [j.workLocation]).map((w) => isObj3(w) ? str3(w.label) ?? str3(w.name) : str3(w)).filter(Boolean);
    const band = Array.isArray(o.payRangeDetails) && isObj3(o.payRangeDetails[0]) ? o.payRangeDetails[0] : null;
    const pay = band && (num3(band.rangeStart) !== null || num3(band.rangeEnd) !== null) ? { min: num3(band.rangeStart), max: num3(band.rangeEnd), currency: str3(band.currency), period: str3(band.frequency) === "HOUR" ? "hour" : str3(band.frequency) === "YEAR" ? "year" : "unknown", source: "structured" } : parsePayFromText(text);
    jobs.push({
      atsVendor: "rippling",
      atsJobId: String(j.uuid),
      title: str3(o.name) ?? String(j.name),
      locationText: places.join("; ") || null,
      remoteType: remoteFrom3(places.join(" "), str3(o.name)),
      pay,
      postedAt: iso(o.createdOn),
      applyUrl: str3(j.url),
      descriptionText: text,
      integrity
    });
  }
  return { jobs, touch, complete: true };
}
async function fetchBreezy(board, opts = {}) {
  const f = opts.fetcher ?? fetch;
  const body = await getJson3(`https://${board}.breezy.hr/json`, f);
  if (!Array.isArray(body)) throw new BoardGoneError(`${board}.breezy.hr answered no list`);
  const list = body.filter(isObj3);
  const name = list.map((j) => isObj3(j.company) ? str3(j.company.name) : null).find(Boolean) ?? null;
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = [], todo = [];
  for (const j of list) {
    const id = str3(j.id) ?? str3(j.friendly_id), title = str3(j.name);
    if (!id || !title) continue;
    const loc = isObj3(j.location) ? j.location : {};
    const country = countryCode(isObj3(loc.country) ? loc.country.id ?? loc.country.name : loc.country);
    if (known.has(id)) touch.push(id);
    else if (TECH_TITLE.test(title) && inTarget(country)) todo.push(j);
  }
  const jobs = [];
  for (const j of todo.slice(0, opts.maxDetails ?? 100)) {
    const url = str3(j.url);
    const loc = isObj3(j.location) ? j.location : {};
    let desc = null;
    if (url) {
      try {
        const jp = jobPostingsIn(await getText(url, f))[0];
        desc = jp ? str3(jp.description) : null;
      } catch (e) {
        if (e instanceof SlowDownError) break;
      }
      await sleep2(opts.gapMs ?? paceMs(300));
    }
    const { text, integrity } = guardedDescription([{ html: desc }]);
    jobs.push({
      atsVendor: "breezy",
      atsJobId: String(j.id ?? j.friendly_id),
      title: String(j.name),
      locationText: str3(loc.name),
      remoteType: remoteFrom3(loc.is_remote === true, str3(loc.name)),
      pay: parsePayFromText(`${str3(j.salary) ?? ""}
${text}`),
      postedAt: iso(j.published_date),
      applyUrl: url,
      descriptionText: text,
      integrity
    });
  }
  return { jobs, touch, complete: true, name };
}
var PLACE = { US: "United States", GB: "United Kingdom", IE: "Ireland", CA: "Canada", IT: "Italy" };
function splitDefault(board) {
  const m = /^(.*)#([A-Z]{2})$/.exec(board);
  return m ? { board: m[1], place: PLACE[m[2]] ?? null } : { board, place: null };
}
var withPlace = (j, place) => place && !j.locationText ? { ...j, locationText: place } : j;
async function fetchAvature(boardIn, opts = {}) {
  const f = opts.fetcher ?? fetch;
  const { board, place } = splitDefault(boardIn);
  const base = board.replace(/\/+$/, "");
  if (!/^https:\/\/[^/]+\/.+/.test(base)) throw new Error(`avature board "${board}" should look like https://host/careers`);
  const gap = opts.gapMs ?? paceMs(500);
  const items = [];
  let complete = false;
  for (let page = 0, offset = 0; page < (opts.maxPages ?? 500); page++) {
    let xml;
    try {
      xml = await getText(`${base}/SearchJobs/feed/?jobRecordsPerPage=100&jobOffset=${offset}`, f, "application/rss+xml,application/xml");
    } catch (e) {
      if (e instanceof SlowDownError || items.length) break;
      throw e;
    }
    const got = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
    for (const it of got) {
      const link = xmlText(it, "link") ?? xmlText(it, "guid");
      const title = xmlText(it, "title");
      if (!link || !title) continue;
      const id = new URL(link).pathname;
      if (!items.some((x) => x.id === id)) items.push({ id, title, link, desc: xmlText(it, "description"), date: xmlText(it, "pubDate") });
    }
    await sleep2(gap);
    const before = items.length;
    if (!got.length) {
      complete = items.length > 0;
      break;
    }
    if (items.length === before && page > 0) break;
    offset += got.length;
  }
  const known = opts.known ?? /* @__PURE__ */ new Set();
  const touch = [], todo = [];
  for (const it of items) {
    if (known.has(it.id)) touch.push(it.id);
    else if (TECH_TITLE.test(it.title) && !ELSEWHERE.test(it.title.toLowerCase())) todo.push(it);
  }
  const jobs = [];
  for (const it of todo.slice(0, opts.maxDetails ?? 200)) {
    let jp = null;
    try {
      const html = await getText(it.link, f);
      jp = jobPostingsIn(html)[0] ?? microdataPosting(html);
    } catch (e) {
      if (e instanceof SlowDownError) break;
    }
    await sleep2(gap);
    const n = fromJobPosting(jp ?? { "@type": "JobPosting", title: it.title, description: it.desc, datePosted: it.date }, "avature", it.id, it.link);
    if (n) jobs.push(withPlace(n.job, place));
  }
  return { jobs, touch, complete, listed: items.length, sample: todo.slice(0, 3).map((t) => t.link) };
}

// src/ats/adapters.ts
var BoardNotFoundError = class extends Error {
};
function boardUrl(ref) {
  const b = encodeURIComponent(ref.board);
  switch (ref.vendor) {
    case "greenhouse":
      return `https://boards-api.greenhouse.io/v1/boards/${b}/jobs?content=true&pay_transparency=true`;
    case "lever":
      return `https://api${ref.region === "eu" ? ".eu" : ""}.lever.co/v0/postings/${b}?mode=json`;
    case "ashby":
      return `https://api.ashbyhq.com/posting-api/job-board/${b}?includeCompensation=true`;
    default:
      throw new Error(`No public feed adapter for ${ref.vendor}`);
  }
}
async function fetchAny(ref, opts = {}) {
  opts = { ...opts, fetcher: opts.fetcher ?? politeFetch(fetch) };
  try {
    switch (ref.vendor) {
      case "workday":
        return await fetchWorkday(ref.board, opts);
      case "smartrecruiters":
        return await fetchSmartRecruiters(ref.board, opts);
      case "workable":
        return await fetchWorkable(ref.board, opts);
      case "recruitee":
        return await fetchRecruitee(ref.board, opts);
      case "amazon":
        return await fetchAmazon(ref.board, opts);
      case "eightfold":
        return await fetchEightfold(ref.board, opts);
      case "oracle":
        return await fetchOracle(ref.board, opts);
      case "teamtailor":
        return await fetchTeamtailor(ref.board, opts);
      case "personio":
        return await fetchPersonio(ref.board, opts);
      case "bamboohr":
        return await fetchBambooHR(ref.board, opts);
      case "rippling":
        return await fetchRippling(ref.board, opts);
      case "breezy":
        return await fetchBreezy(ref.board, opts);
      case "sitemap":
        return await fetchSitemap(ref.board, opts);
      case "avature":
        return await fetchAvature(ref.board, opts);
      default:
        return { jobs: await fetchBoard(ref, opts.fetcher), touch: [], complete: true };
    }
  } catch (e) {
    if (e instanceof BoardGoneError) throw new BoardNotFoundError(`${ref.vendor}:${ref.board} not found`);
    throw e;
  }
}
async function fetchBoard(ref, fetcher = fetch) {
  const res = await fetcher(boardUrl(ref), {
    headers: { accept: "application/json", "user-agent": "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)" }
  });
  if (!res.ok) await res.body?.cancel().catch(() => {
  });
  if (res.status === 404) throw new BoardNotFoundError(`${ref.vendor}:${ref.board} not found`);
  if (!res.ok) throw new Error(`${ref.vendor}:${ref.board} HTTP ${res.status}`);
  const body = await res.json();
  switch (ref.vendor) {
    case "greenhouse":
      return parseGreenhouse(body);
    case "lever":
      return parseLever(body);
    case "ashby":
      return parseAshby(body);
    default:
      return [];
  }
}
var isObj4 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var str4 = (v) => typeof v === "string" && v.trim() ? v.trim() : null;
var num4 = (v) => typeof v === "number" && Number.isFinite(v) ? v : null;
function remoteFrom4(...hints) {
  const h = hints.filter(Boolean).join(" ").toLowerCase();
  if (/\bhybrid\b/.test(h)) return "hybrid";
  if (/\bremote\b/.test(h)) return "remote";
  if (/on-?site|in[- ]office/.test(h)) return "onsite";
  return "unknown";
}
function toIso2(v) {
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v).toISOString();
  if (typeof v === "string" && !Number.isNaN(Date.parse(v))) return new Date(v).toISOString();
  return null;
}
function parseGreenhouse(body) {
  const jobs = isObj4(body) && Array.isArray(body.jobs) ? body.jobs : [];
  return jobs.filter(isObj4).flatMap((j) => {
    const id = j.id != null ? String(j.id) : null;
    const title = str4(j.title);
    if (!id || !title) return [];
    const { text: description, integrity } = guardedDescription([{ html: str4(j.content) }]);
    const location = isObj4(j.location) ? str4(j.location.name) : null;
    let pay = null;
    const ranges = Array.isArray(j.pay_input_ranges) ? j.pay_input_ranges.filter(isObj4) : [];
    const r = ranges[0];
    if (r) {
      const min = num4(r.min_cents);
      const max = num4(r.max_cents);
      if (min !== null || max !== null)
        pay = {
          min: min !== null ? min / 100 : null,
          max: max !== null ? max / 100 : null,
          currency: str4(r.currency_type),
          period: "year",
          source: "structured"
        };
    }
    pay ??= parsePayFromText(description);
    return [{
      atsVendor: "greenhouse",
      atsJobId: id,
      title,
      locationText: location,
      remoteType: remoteFrom4(location, title),
      pay,
      postedAt: toIso2(j.first_published) ?? toIso2(j.updated_at),
      applyUrl: str4(j.absolute_url),
      descriptionText: description,
      integrity
    }];
  });
}
function parseLever(body) {
  const jobs = Array.isArray(body) ? body : [];
  return jobs.filter(isObj4).flatMap((j) => {
    const id = str4(j.id);
    const title = str4(j.text);
    if (!id || !title) return [];
    const cats = isObj4(j.categories) ? j.categories : {};
    const lists = Array.isArray(j.lists) ? j.lists.filter(isObj4) : [];
    const { text: description, integrity } = guardedDescription([
      { plain: str4(j.descriptionPlain) },
      ...lists.flatMap((l) => [{ plain: str4(l.text) }, { html: str4(l.content) }]),
      { plain: str4(j.additionalPlain) }
    ]);
    let pay = null;
    if (isObj4(j.salaryRange)) {
      const interval = String(j.salaryRange.interval ?? "");
      pay = {
        min: num4(j.salaryRange.min),
        max: num4(j.salaryRange.max),
        currency: str4(j.salaryRange.currency),
        period: /hour/.test(interval) ? "hour" : /month/.test(interval) ? "month" : "year",
        source: "structured"
      };
    }
    pay ??= parsePayFromText(description);
    return [{
      atsVendor: "lever",
      atsJobId: id,
      title,
      locationText: str4(cats.location),
      remoteType: remoteFrom4(str4(j.workplaceType)?.replace("on-site", "onsite"), str4(cats.location)),
      pay,
      postedAt: toIso2(j.createdAt),
      applyUrl: str4(j.applyUrl) ?? str4(j.hostedUrl),
      descriptionText: description,
      integrity
    }];
  });
}
function parseAshby(body) {
  const jobs = isObj4(body) && Array.isArray(body.jobs) ? body.jobs : [];
  return jobs.filter(isObj4).flatMap((j) => {
    const title = str4(j.title);
    const id = str4(j.id) ?? str4(j.jobUrl);
    if (!id || !title) return [];
    if (j.isListed === false) return [];
    const html = str4(j.descriptionHtml);
    const { text: description, integrity } = guardedDescription([html ? { html } : { plain: str4(j.descriptionPlain) }]);
    let pay = null;
    const comp = isObj4(j.compensation) ? j.compensation : null;
    const parts = comp && Array.isArray(comp.summaryComponents) ? comp.summaryComponents.filter(isObj4) : [];
    const salary = parts.find((p) => String(p.compensationType ?? "").toLowerCase() === "salary");
    if (salary) {
      const interval = String(salary.interval ?? "").toUpperCase();
      pay = {
        min: num4(salary.minValue),
        max: num4(salary.maxValue),
        currency: str4(salary.currencyCode),
        period: interval.includes("HOUR") ? "hour" : interval.includes("MONTH") ? "month" : "year",
        source: "structured"
      };
    }
    pay ??= parsePayFromText(description);
    const workplace = str4(j.workplaceType);
    return [{
      atsVendor: "ashby",
      atsJobId: id,
      title,
      locationText: str4(j.location),
      remoteType: j.isRemote === true ? "remote" : remoteFrom4(workplace?.replace(/OnSite/i, "onsite"), str4(j.location)),
      pay,
      postedAt: toIso2(j.publishedAt),
      applyUrl: str4(j.applyUrl) ?? str4(j.jobUrl),
      descriptionText: description,
      integrity
    }];
  });
}

// src/alerts.ts
var SOURCES = [
  // [link pattern, source, may we fetch the link]
  [/linkedin\.com\/(comm\/)?jobs\/view\//i, "linkedin", false],
  [/indeed\.com\/(rc\/clk|pagead\/clk|viewjob|m\/viewjob)/i, "indeed", false],
  [/builtin(nyc|sf|la|chicago|austin|boston|seattle|colorado)?\.com\/job\//i, "builtin", false],
  [/wellfound\.com\/(jobs|l)\//i, "wellfound", false],
  [/glassdoor\.[a-z.]+\/(partner\/jobListing|job-listing|Job\/)/i, "glassdoor", false],
  [/ziprecruiter\.com\/(jobs|c\/|k\/)/i, "ziprecruiter", false],
  [/(greenhouse\.io|lever\.co|ashbyhq\.com|myworkdayjobs\.com|smartrecruiters\.com|workable\.com)\//i, "employer-ats", true]
];
var decode = (s) => s.replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#x27;/g, "'").replace(/&middot;|&#183;/g, "\xB7");
function unQuotedPrintable(s) {
  if (!/=\r?\n|=3D/i.test(s)) return s;
  return s.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}
function toLines(raw) {
  let s = unQuotedPrintable(raw);
  s = s.replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, " ");
  s = s.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => `
\u27E6${decode(href)}\u27E7${text}
`);
  s = s.replace(/<(br|\/p|\/div|\/tr|\/td|\/li|\/h\d|\/table)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ");
  s = s.replace(/(^|[\s(<])(https?:\/\/[^\s<>()"']+)/g, (_, sp, u) => `${sp}\u27E6${u.replace(/[)>\].,]+$/, "")}\u27E7`);
  return decode(s).split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
}
function classify(url) {
  for (const [re, source, fetchable] of SOURCES) if (re.test(url)) return { source, fetchable };
  return null;
}
var NOISE = /^(view job|apply( now)?|see (all )?(more )?jobs|easy apply|new|promoted|actively recruiting|be an early applicant|save|unsubscribe|\d+ (connections?|alumni|applicants?).*|.*\bago$|.*\$[\d,]+.*)$/i;
var SPLIT = /\s+[·•|–—-]\s+/;
function parseAlertEmail(raw) {
  const lines = toLines(raw);
  const out2 = [];
  const seen = /* @__PURE__ */ new Set();
  for (let i = 0; i < lines.length; i++) {
    const m = /^(.*?)⟦([^⟧]+)⟧(.*)$/.exec(lines[i]);
    if (!m) continue;
    const link = m[2];
    const kind = classify(link);
    if (!kind) continue;
    let title = m[3].replace(/⟦[^⟧]*⟧/g, "").replace(/^[)\]\s]+/, "").trim();
    if (!title && m[1].trim()) title = m[1].replace(/[\s([]+$/, "").trim();
    if (!title || NOISE.test(title)) {
      const prev = lines[i - 1] ?? "";
      if (prev && !prev.startsWith("\u27E6") && !NOISE.test(prev)) title = prev;
    }
    if (!title || NOISE.test(title) || title.length > 140) continue;
    const rest2 = [];
    for (let j = i + 1; j < lines.length && rest2.length < 2; j++) {
      const l = lines[j];
      if (l.startsWith("\u27E6")) {
        const text = l.replace(/^⟦[^⟧]+⟧/, "").replace(/^[·•|–—-]\s*/, "").trim();
        if (classify(l.slice(1, l.indexOf("\u27E7")))) break;
        if (text && !NOISE.test(text)) rest2.push(text);
        continue;
      }
      const clean = l.replace(/^[·•|–—-]\s*/, "");
      if (clean && !NOISE.test(clean)) rest2.push(clean);
    }
    let company = null, location = null;
    if (rest2[0] && SPLIT.test(rest2[0])) [company, location] = rest2[0].split(SPLIT, 2).map((x) => x.trim());
    else {
      company = rest2[0] ?? null;
      location = rest2[1] ?? null;
    }
    if (location && (SPLIT.test(location) || location.length > 80)) location = location.split(SPLIT)[0].trim();
    const key = `${normalizeCompanyName(company ?? "")}|${title.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out2.push({ source: kind.source, title, company, location, link, fetchable: kind.fetchable });
  }
  return out2;
}

// src/dedupe.ts
var STOP = /* @__PURE__ */ new Set([
  "and",
  "the",
  "of",
  "for",
  "to",
  "in",
  "at",
  "a",
  "an",
  "remote",
  "hybrid",
  "onsite",
  "on",
  "site",
  "us",
  "usa",
  "uk",
  "new",
  "york",
  "nyc",
  "ny",
  "sf",
  "san",
  "francisco",
  "bay",
  "area",
  "la",
  "seattle",
  "boston",
  "austin",
  "chicago",
  "london",
  "dublin",
  "toronto",
  "emea",
  "amer",
  "americas",
  "apac",
  "east",
  "west",
  "coast",
  "central",
  "north",
  "south",
  "america"
]);
function titleTokens(title) {
  return new Set(titleFamily(title).split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)));
}
function titleSimilarity(a, b) {
  const x = titleTokens(a), y = titleTokens(b);
  if (!x.size || !y.size) return 0;
  let inter = 0;
  for (const w of x) if (y.has(w)) inter++;
  return inter / (x.size + y.size - inter);
}
function foldNearDuplicates(items, threshold = 0.8) {
  const sorted = [...items].sort((a, b) => b.prescore - a.prescore);
  const kept = [];
  let folded = 0;
  for (const it of sorted) {
    const co = normalizeCompanyName(it.company);
    const home = kept.find((k) => normalizeCompanyName(k.company) === co && titleSimilarity(k.title, it.title) >= threshold);
    if (home) {
      (home.alsoAt ??= []).push({ title: it.title, location: it.location, url: it.url });
      folded++;
    } else kept.push({ ...it });
  }
  return { kept, folded };
}
function repostVerdict(entry, postedAt, now = /* @__PURE__ */ new Date(), gapDays = 21, openDays = 60) {
  const first = Date.parse(entry.first);
  const daysSinceFirst = Math.floor((now.getTime() - first) / 864e5);
  const posted = postedAt ? Date.parse(postedAt) : NaN;
  const repost = Number.isFinite(posted) && posted - first >= gapDays * 864e5;
  const longRunning = daysSinceFirst >= openDays;
  const note = repost ? `reposted: first seen ${entry.first.slice(0, 10)}, posted again ${new Date(posted).toISOString().slice(0, 10)}` : longRunning ? `listed for ${daysSinceFirst}+ days` : null;
  return { repost, longRunning, daysSinceFirst, note };
}

// src/coverage.ts
var FRAGILE = /* @__PURE__ */ new Set(["workday", "eightfold", "oracle", "avature", "amazon", "sitemap"]);
function recordStatus(prev, vendor, board, ok, jobs, error, at) {
  const k = `${vendor}:${board}`;
  const old = prev[k];
  prev[k] = { vendor, board, ok, jobs, error: error ? error.slice(0, 200) : null, at, fails: ok ? 0 : (old?.fails ?? 0) + 1 };
  return prev;
}
function coverageRows(companies, status) {
  return companies.map((c) => {
    const st = c.vendor && c.board ? status[`${c.vendor}:${c.board}`] : void 0;
    const site = c.domain ? `its careers site (${c.domain})` : "its careers site";
    let state, fallback = null;
    if (!c.vendor || !c.board) {
      state = "no board";
      fallback = `No job board on file. Sign up for job alerts on ${site} and run /alerts on them; add the board if you find one (/contribute).`;
    } else if (st && !st.ok) {
      state = "failing";
      fallback = /429|403|refus|robots/i.test(st.error ?? "") ? `The board refuses or rate-limits automated reads. Don't work around it: sign up for job alerts on ${site} and run /alerts.` : `Last read failed (${st.error ?? "error"}). Check the board id with \`scout board ${c.vendor}:${c.board}\`; meanwhile use job alerts from ${site}.`;
    } else if (FRAGILE.has(c.vendor)) {
      state = st ? "read" : "fragile";
      fallback = `${c.vendor} sites often rate-limit. Back it up with job alerts from ${site}, read by /alerts.`;
    } else {
      state = st ? "read" : "unknown";
      if (!st) fallback = "Not read yet: the next /scout or /watch run will check it.";
    }
    return { ...c, state, jobs: st?.jobs ?? null, lastError: st && !st.ok ? st.error : null, fallback };
  }).sort((a, b) => (a.tier ?? 9) - (b.tier ?? 9) || a.name.localeCompare(b.name));
}
function coverageMarkdown(rows) {
  const n = (s) => rows.filter((r) => r.state === s).length;
  const lines = [`Coverage: ${n("read")} read \xB7 ${n("fragile")} fragile \xB7 ${n("failing")} failing \xB7 ${n("no board")} no board \xB7 ${n("unknown")} not checked yet`, ""];
  for (const r of rows.filter((x) => x.state !== "read" || x.fallback))
    lines.push(`- ${r.name}${r.tier ? ` (tier ${r.tier})` : ""}: ${r.state}${r.vendor ? ` [${r.vendor}:${r.board}]` : ""}${r.fallback ? ` \u2014 ${r.fallback}` : ""}`);
  return lines.join("\n");
}
function idOf(url) {
  const m = /(?:jobs?|positions?|postings?|job_id=|gh_jid=|req)[/=]?([A-Za-z0-9-]{5,})/i.exec(url) ?? /\/([0-9a-f-]{8,}|\d{5,})(?:[/?#]|$)/i.exec(url);
  return m ? m[1].toLowerCase() : null;
}
var normTitle = (t) => t.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
function recheckRole(r, jobs, complete) {
  const base = { key: r.key, company: r.company, role: r.role, status: r.status };
  const id = idOf(r.url);
  const byUrl = jobs.find((j) => j.applyUrl && (j.applyUrl === r.url || id && (idOf(j.applyUrl) === id || j.applyUrl.toLowerCase().includes(id))));
  if (byUrl) return { ...base, state: "open", note: "still listed" };
  const same = jobs.find((j) => normTitle(j.title) === normTitle(r.role));
  if (same) return { ...base, state: "reposted", note: "the same title is listed under a new link: the old posting was closed and re-opened, or a second opening", newUrl: same.applyUrl };
  if (!complete) return { ...base, state: "unknown", note: "the board was only partly read; can't tell" };
  return { ...base, state: "closed", note: "no longer on the company's board" };
}
function companyMatches(a, b) {
  return normalizeCompanyName(a) === normalizeCompanyName(b);
}

// src/freehire.ts
var FREEHIRE_API = process.env.FREEHIRE_API_URL ?? "https://freehire.me";
var UA4 = { "user-agent": "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)", accept: "application/json" };
var PLACE2 = { us: "United States", gb: "United Kingdom", ie: "Ireland", ca: "Canada", it: "Italy" };
var isObj5 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var str5 = (v) => typeof v === "string" && v.trim() ? v.trim() : null;
function parseFreehire(j) {
  if (!isObj5(j)) return null;
  const slug = str5(j.public_slug), title = str5(j.title), company = str5(j.company);
  if (!slug || !title || !company || str5(j.closed_at)) return null;
  const countries = Array.isArray(j.countries) ? j.countries.filter((c) => typeof c === "string") : [];
  const country = countries.find((c) => PLACE2[c]) ?? null;
  const loc = str5(j.location);
  const locationText = country ? loc && !new RegExp(PLACE2[country], "i").test(loc) ? `${loc}, ${PLACE2[country]}` : loc ?? PLACE2[country] : loc;
  const { text, integrity } = guardedDescription([{ html: str5(j.description) }]);
  const mode = str5(j.enrichment?.work_mode) ?? str5(j.work_mode);
  const remote = mode === "remote" || mode === "hybrid" || mode === "onsite" ? mode : /\bremote\b/i.test(loc ?? "") ? "remote" : "unknown";
  return {
    company,
    source: str5(j.source) ?? "",
    country: country ? country.toUpperCase() : null,
    job: {
      atsVendor: "freehire",
      atsJobId: slug,
      title,
      locationText,
      remoteType: remote,
      pay: parsePayFromText(text),
      postedAt: str5(j.posted_at),
      applyUrl: str5(j.url) ?? `${FREEHIRE_API}/jobs/${slug}`,
      descriptionText: text,
      integrity
    }
  };
}
async function searchFreehire(opts) {
  const f = opts.fetcher ?? fetch;
  const out2 = [];
  for (let page = 0, offset = 0; page < (opts.maxPages ?? 3); page++) {
    const url = `${FREEHIRE_API}/api/v1/agent/jobs/search?q=${encodeURIComponent(opts.q)}&countries=${opts.country}&posted_within_days=${opts.days}&limit=100&offset=${offset}&description_format=html`;
    let r;
    try {
      r = await f(url, { headers: UA4 });
    } catch (e) {
      return { jobs: out2, stopped: e.message };
    }
    if (!r.ok) {
      await r.body?.cancel().catch(() => {
      });
      return { jobs: out2, stopped: `HTTP ${r.status}` };
    }
    const body = await r.json();
    const list = isObj5(body) && Array.isArray(body.data) ? body.data : [];
    for (const j of list) {
      const p = parseFreehire(j);
      if (p) out2.push(p);
    }
    offset += list.length;
    if (list.length < 100) break;
    await new Promise((res) => setTimeout(res, opts.gapMs ?? 1e3));
  }
  return { jobs: out2, stopped: null };
}

// src/gaps.ts
function families(postings, top = 5) {
  const n = /* @__PURE__ */ new Map();
  for (const p of postings) {
    const f = titleFamily(p.title) || "other";
    n.set(f, (n.get(f) ?? 0) + 1);
  }
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(([f]) => f);
}
function skillGaps(postings, cvText, minPostings = 2) {
  const cv = new Set(findSkills(cvText).map((s) => s.toLowerCase()));
  const fams = families(postings);
  const strong = postings.filter((p) => (p.fit ?? 0) >= 75);
  const counts = /* @__PURE__ */ new Map();
  for (const p of postings) {
    const fam = fams.includes(titleFamily(p.title)) ? titleFamily(p.title) : "other";
    for (const s of new Set(findSkills(`${p.title}
${p.text}`).map((x) => x.toLowerCase()))) {
      const c = counts.get(s) ?? { n: 0, strong: 0, fam: {} };
      c.n++;
      if ((p.fit ?? 0) >= 75) c.strong++;
      c.fam[fam] = (c.fam[fam] ?? 0) + 1;
      counts.set(s, c);
    }
  }
  const rows = [...counts.entries()].filter(([, c]) => c.n >= minPostings).map(([skill, c]) => ({ skill, postings: c.n, share: c.n / postings.length, strongFitShare: strong.length ? c.strong / strong.length : null, inCv: cv.has(skill), families: c.fam })).sort((a, b) => Number(a.inCv) - Number(b.inCv) || b.postings - a.postings);
  return { rows, families: [...fams, "other"], total: postings.length };
}
function gapMarkdown(r, limit = 25) {
  const shade = (x) => x >= 0.6 ? "\u2588" : x >= 0.35 ? "\u2593" : x >= 0.15 ? "\u2592" : x > 0 ? "\u2591" : "\xB7";
  const famTotals = {};
  for (const row of r.rows) for (const [f, n] of Object.entries(row.families)) famTotals[f] = Math.max(famTotals[f] ?? 0, n);
  const head = `| Skill | In CV | Postings | ${r.families.join(" | ")} |
|---|---|---|${r.families.map(() => "---").join("|")}|`;
  const lines = r.rows.slice(0, limit).map((row) => `| ${row.skill} | ${row.inCv ? "yes" : "**no**"} | ${row.postings} (${Math.round(row.share * 100)}%) | ${r.families.map((f) => shade((row.families[f] ?? 0) / Math.max(1, famTotals[f] ?? 1))).join(" | ")} |`);
  return [`${r.total} postings. Shade = how often the skill appears within that role family (\u2588 most, \xB7 never).`, "", head, ...lines].join("\n");
}

// src/referrals.ts
function fromLinkedIn(conns) {
  return conns.map((c) => ({
    key: c.key,
    name: c.fullName,
    firstName: c.firstName,
    company: c.companyName,
    companyNorm: c.companyNorm,
    title: c.position,
    email: c.email,
    profileUrl: c.profileUrl,
    source: "linkedin",
    since: c.connectedOn,
    messages: c.messagesCount,
    lastContact: c.lastMessageAt
  }));
}
function table(csv) {
  const rows = parseCsv(csv).filter((r) => r.some((c) => c.trim()));
  return { head: (rows[0] ?? []).map((h) => h.trim().toLowerCase()), rows: rows.slice(1) };
}
function fromGoogleCsv(csv) {
  const { head, rows } = table(csv);
  const col = (...names) => names.map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1;
  const [first, last, name, org, title, email] = [
    col("first name", "given name"),
    col("last name", "family name"),
    col("name"),
    col("organization name", "organization 1 - name"),
    col("organization title", "organization 1 - title"),
    col("e-mail 1 - value", "email 1 - value")
  ];
  return rows.map((r) => {
    const full = name >= 0 && r[name]?.trim() || `${r[first] ?? ""} ${r[last] ?? ""}`.trim();
    const company = org >= 0 && r[org]?.trim() || null;
    const mail = email >= 0 && r[email]?.trim() || null;
    return {
      key: mail ? `mail:${mail.toLowerCase()}` : `name:${full.toLowerCase()}`,
      name: full,
      firstName: (r[first] ?? full.split(" ")[0] ?? "").trim(),
      company,
      companyNorm: company ? normalizeCompanyName(company) || null : null,
      title: title >= 0 && r[title]?.trim() || null,
      email: mail,
      profileUrl: null,
      source: "google",
      since: null,
      messages: 0,
      lastContact: null
    };
  }).filter((c) => c.name);
}
function fromGenericCsv(csv) {
  const { head, rows } = table(csv);
  const i = (n) => head.indexOf(n);
  return rows.map((r) => {
    const full = (r[i("name")] ?? `${r[i("first")] ?? r[i("first name")] ?? ""} ${r[i("last")] ?? r[i("last name")] ?? ""}`).trim();
    const company = r[i("company")]?.trim() || null;
    const email = r[i("email")]?.trim() || null;
    return {
      key: email ? `mail:${email.toLowerCase()}` : `name:${full.toLowerCase()}`,
      name: full,
      firstName: full.split(" ")[0] ?? full,
      company,
      companyNorm: company ? normalizeCompanyName(company) || null : null,
      title: r[i("title")]?.trim() || null,
      email,
      profileUrl: r[i("url")]?.trim() || null,
      source: "csv",
      since: null,
      messages: Number(r[i("messages")] ?? 0) || 0,
      lastContact: r[i("last_contact")]?.trim() || null
    };
  }).filter((c) => c.name);
}
function importLinkedIn(connectionsCsv, messagesCsv) {
  const r = parseLinkedInExport(connectionsCsv, messagesCsv);
  return { contacts: fromLinkedIn(r.connections), warnings: r.warnings, skipped: r.skipped };
}
function mergeContacts(...lists) {
  const by = /* @__PURE__ */ new Map();
  for (const list of lists) for (const c of list) {
    const cur = by.get(c.key);
    if (!cur) {
      by.set(c.key, c);
      continue;
    }
    for (const k of Object.keys(c)) if ((cur[k] === null || cur[k] === "" || cur[k] === 0) && c[k]) cur[k] = c[k];
  }
  return [...by.values()];
}
function applyEmailHistory(contacts, history) {
  const byEmail = new Map(history.filter((h) => h.email).map((h) => [h.email.toLowerCase(), h]));
  const byName = new Map(history.filter((h) => h.name).map((h) => [h.name.toLowerCase().trim(), h]));
  return contacts.map((c) => {
    const h = c.email && byEmail.get(c.email.toLowerCase()) || byName.get(c.name.toLowerCase().trim());
    if (!h) return c;
    const twoWay = h.sent > 0 && h.received > 0;
    const extra = Math.min(h.sent, 10) + Math.min(h.received, 10) + (twoWay ? 3 : 0);
    const last = [c.lastContact, h.last].filter(Boolean).sort().pop() ?? null;
    return { ...c, messages: c.messages + extra, lastContact: last, email: c.email ?? h.email };
  });
}
function warmth(c, now = /* @__PURE__ */ new Date()) {
  let s = Math.min(40, c.messages * 8);
  if (c.lastContact) {
    const days = (now.getTime() - Date.parse(c.lastContact)) / 864e5;
    s += days < 90 ? 40 : days < 365 ? 25 : days < 1095 ? 10 : 0;
  }
  if (c.email) s += 10;
  if (c.title && /recruit|talent|hiring|people partner/i.test(c.title)) s += 10;
  return Math.min(100, Math.round(s));
}
function matchTargets(contacts, targets, senderName, now = /* @__PURE__ */ new Date()) {
  const out2 = [];
  for (const t of targets) {
    const norm = normalizeCompanyName(t.company);
    if (!norm) continue;
    const people = contacts.filter((c) => c.companyNorm && (c.companyNorm === norm || c.companyNorm.startsWith(`${norm} `)));
    if (!people.length) continue;
    out2.push({
      company: t.company,
      role: t.role ?? null,
      contacts: people.map((c) => {
        const w = warmth(c, now);
        return { ...c, warmth: w, ask: draftReferralAsk({ contactFirstName: c.firstName, company: t.company, role: t.role ?? "open", jobUrl: t.url ?? null, senderName, warm: w >= 40 }) };
      }).sort((a, b) => b.warmth - a.warmth).slice(0, 8)
    });
  }
  return out2.sort((a, b) => (b.contacts[0]?.warmth ?? 0) - (a.contacts[0]?.warmth ?? 0));
}

// src/shared.ts
var import_yaml = __toESM(require_dist(), 1);
import { existsSync as existsSync2, mkdirSync, readFileSync as readFileSync2, writeFileSync } from "node:fs";
import { dirname, join as join2, resolve } from "node:path";

// src/fixtures.ts
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
function fixtureFetch(dir) {
  const routesPath = join(dir, "routes.json");
  if (!existsSync(routesPath)) throw new Error(`fixtures: no routes.json in ${dir}`);
  const routes = JSON.parse(readFileSync(routesPath, "utf8"));
  const log = [];
  const f = async (input) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const r = routes.find((x) => x.regex ? new RegExp(x.match).test(url) : url === x.match || url.startsWith(x.match + "?"));
    log.push(`${r ? r.status ?? 200 : 404} ${url}`);
    if (!r) return new Response("not found", { status: 404 });
    const body = r.body ?? (r.file ? readFileSync(join(dir, r.file), "utf8") : "");
    const type = r.contentType ?? (r.file?.endsWith(".json") ? "application/json" : r.file?.endsWith(".xml") ? "application/xml" : "text/html");
    return new Response(body, { status: r.status ?? 200, headers: { "content-type": type } });
  };
  f.log = log;
  return f;
}

// src/shared.ts
var ROOT = resolve(dirname(new URL(import.meta.url).pathname), "../../..");
var UA5 = "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)";
var argv = process.argv.slice(2);
var [cmd, ...rest] = argv;
var flag = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : void 0;
};
var has = (name) => rest.includes(`--${name}`);
var VALUE_FLAGS = /* @__PURE__ */ new Set([
  "--me",
  "--days",
  "--limit",
  "--out",
  "--score",
  "--note",
  "--country",
  "--messages",
  "--google",
  "--csv",
  "--text",
  "--fixtures",
  "--pages",
  "--required",
  "--posting",
  "--companies",
  "--role",
  "--url",
  "--min-pages",
  "--max-pages",
  "--sender",
  "--linkedin",
  "--limit"
]);
var positional = rest.filter((a, i) => !a.startsWith("--") && !VALUE_FLAGS.has(rest[i - 1] ?? ""));
var fixturesDir = flag("fixtures") ?? process.env.SCOUT_FIXTURES;
var baseFetch = fixturesDir ? fixtureFetch(resolve(fixturesDir)) : fetch;
var meDir = resolve(flag("me") ?? process.env.CAREER_AGENT_ME ?? (existsSync2(join2(process.cwd(), "me")) || !existsSync2(join2(ROOT, "me")) ? join2(process.cwd(), "me") : join2(ROOT, "me")));
var statePath = (name) => join2(meDir, "state", name);
function readJson(path, fallback) {
  return existsSync2(path) ? JSON.parse(readFileSync2(path, "utf8")) : fallback;
}
function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 1));
}
function readYaml(path) {
  return existsSync2(path) ? (0, import_yaml.parse)(readFileSync2(path, "utf8")) : null;
}
function readCsv(path) {
  if (!existsSync2(path)) return [];
  const lines = readFileSync2(path, "utf8").replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  const split = (l) => {
    const out2 = [];
    let cur = "", q = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (q) {
        if (c === '"' && l[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (c === '"') q = false;
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ",") {
        out2.push(cur);
        cur = "";
      } else cur += c;
    }
    out2.push(cur);
    return out2;
  };
  const head = split(lines[0] ?? "");
  return lines.slice(1).map((l) => Object.fromEntries(split(l).map((v, i) => [head[i] ?? `c${i}`, v])));
}
var jobKey = (company, title) => `${normalizeCompanyName(company).toLowerCase().replace(/ /g, "-")}__${title.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
var loadSeen = () => readJson(statePath("seen.json"), {});
var saveSeen = (s) => writeJson(statePath("seen.json"), s);
var aliasCache = null;
function companyAliases(company) {
  if (!aliasCache) {
    aliasCache = /* @__PURE__ */ new Map();
    const add = (name, alias) => {
      if (!name || !alias) return;
      const k = normalizeCompanyName(name);
      const list = aliasCache.get(k) ?? [];
      for (const a of alias.split(/[;|]/).map((x) => x.trim()).filter(Boolean)) if (!list.includes(a)) list.push(a);
      aliasCache.set(k, list);
    };
    for (const r of [...readCsv(join2(ROOT, "data", "companies.csv")), ...readCsv(join2(meDir, "companies.csv"))]) add(r.name, r.aliases);
    for (const r of readCsv(join2(ROOT, "data", "sponsors", "aliases.csv"))) add(r.company, r.legal_name);
  }
  return aliasCache.get(normalizeCompanyName(company)) ?? [];
}
var sponsorCache = null;
var lastPrefixEntities = 0;
function sponsorMatch(norm, country, prefix) {
  lastPrefixEntities = 0;
  const exact = sponsorCache.get(`${country}|${norm}`);
  if (exact !== void 0) return exact;
  if (!prefix) return null;
  let sum = 0, any = false;
  const flat = norm.replace(/ /g, "");
  for (const [k, v] of sponsorCache) {
    if (!k.startsWith(`${country}|`)) continue;
    const name = k.slice(country.length + 1);
    if (name.startsWith(`${norm} `) || flat.length >= 5 && name.replace(/ /g, "") === flat) {
      sum += v;
      any = true;
      lastPrefixEntities++;
    }
  }
  return any ? sum : null;
}
function sponsorLookup(company, country = "US") {
  if (!sponsorCache) {
    sponsorCache = /* @__PURE__ */ new Map();
    for (const r of readCsv(join2(ROOT, "data", "sponsors", "sponsors.csv"))) sponsorCache.set(`${r.country}|${r.employer_norm}`, Number(r.filings) || 0);
  }
  if (!sponsorCache.size) return null;
  const aliases = companyAliases(company);
  if (aliases.length) {
    let sum = 0, via = null;
    for (const n of /* @__PURE__ */ new Set([normalizeCompanyName(company), ...aliases.map(normalizeCompanyName)])) {
      const v = sponsorMatch(n, country, false);
      if (v !== null) {
        sum += v;
        via ??= n;
      }
    }
    if (via) return { filings: sum, matched: true, via };
  }
  const direct = sponsorMatch(normalizeCompanyName(company), country, true);
  if (direct !== null) return { filings: direct, matched: true, via: lastPrefixEntities > 1 ? `${lastPrefixEntities} entities named ${normalizeCompanyName(company)}\u2026: add the legal name to data/sponsors/aliases.csv` : null };
  return { filings: 0, matched: false, via: null };
}
var permCache = null;
var permFamilyCache = null;
function permMatch(norm, prefix = true) {
  const hit = permCache.get(norm);
  if (hit) return { ...hit };
  if (!prefix) return null;
  let cases = 0, certified = 0, any = false;
  const flat = norm.replace(/ /g, "");
  for (const [k, v] of permCache) if (k.startsWith(`${norm} `) || flat.length >= 5 && k.replace(/ /g, "") === flat) {
    cases += v.cases;
    certified += v.certified;
    any = true;
  }
  return any ? { cases, certified, medianDays: null } : null;
}
function permRecord(company, family) {
  if (!permCache) {
    permCache = /* @__PURE__ */ new Map();
    for (const r of readCsv(join2(ROOT, "data", "sponsors", "us_perm.csv")))
      permCache.set(r.employer_norm, { cases: Number(r.cases) || 0, certified: Number(r.certified) || 0, medianDays: r.median_days ? Number(r.median_days) : null });
  }
  if (!permCache.size) return null;
  const aliases = companyAliases(company).map(normalizeCompanyName);
  const names = [.../* @__PURE__ */ new Set([normalizeCompanyName(company), ...aliases])];
  let rec = null;
  for (const n of names) {
    const m = permMatch(n, !aliases.length);
    if (m) rec = rec ? { cases: rec.cases + m.cases, certified: rec.certified + m.certified, medianDays: rec.medianDays ?? m.medianDays } : m;
  }
  if (!rec && aliases.length) rec = permMatch(names[0], true);
  rec ??= { cases: 0, certified: 0, medianDays: null };
  if (family) {
    if (!permFamilyCache) {
      permFamilyCache = /* @__PURE__ */ new Map();
      for (const r of readCsv(join2(ROOT, "data", "sponsors", "us_perm_family.csv")))
        permFamilyCache.set(`${r.employer_norm}|${r.family}`, { cases: Number(r.cases) || 0, certified: Number(r.certified) || 0 });
    }
    if (permFamilyCache.size) {
      let cases = 0, certified = 0;
      for (const n of names) {
        const flat = n.replace(/ /g, "");
        for (const [k, v] of permFamilyCache) {
          const [emp, fam] = k.split("|");
          if (fam === family && (emp === n || !aliases.length && (emp.startsWith(`${n} `) || flat.length >= 5 && emp.replace(/ /g, "") === flat))) {
            cases += v.cases;
            certified += v.certified;
          }
        }
      }
      rec.family = { name: family, cases, certified };
    }
  }
  return rec;
}
function reason(e) {
  const err = e;
  return `${err.name && err.name !== "Error" ? err.name + ": " : ""}${err.message ?? String(e)}${err.cause?.code ? ` (${err.cause.code})` : ""}`.slice(0, 200);
}
var today = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
var out = (v) => console.log(JSON.stringify(v, null, 1));

// src/signals.ts
var decode2 = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
var tag = (block, name) => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(block);
  return m ? decode2(m[1]) : "";
};
function parseFeed(xml) {
  const blocks = [...xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  return blocks.map((b) => {
    const atomLink = /<link\b[^>]*href="([^"]+)"/i.exec(b)?.[1] ?? null;
    const link = tag(b, "link") || atomLink;
    const date = tag(b, "pubDate") || tag(b, "updated") || tag(b, "published") || tag(b, "dc:date") || null;
    const iso2 = date && !Number.isNaN(Date.parse(date)) ? new Date(date).toISOString() : null;
    return { title: tag(b, "title"), link: link || null, date: iso2, summary: (tag(b, "description") || tag(b, "summary") || tag(b, "content")).slice(0, 600) };
  }).filter((i) => i.title);
}
function classify2(item, rules) {
  const text = ` ${`${item.title} ${item.summary}`.toLowerCase().replace(/[^a-z0-9$€£%]+/g, " ")} `;
  const categories = [];
  const matched = [];
  let score = 0;
  for (const r of rules) {
    const hits = r.phrases.filter((p) => text.includes(` ${p.toLowerCase().replace(/[^a-z0-9$€£%]+/g, " ").trim()} `));
    if (hits.length) {
      categories.push(r.category);
      matched.push(...hits);
      score += r.weight ?? 1;
    }
  }
  return { categories, score, matched };
}
async function runSignals(companies, rules, maxAgeDays = 45) {
  const path = statePath("signals.json");
  const state = readJson(path, { seen: [] });
  const seen = new Set(state.seen);
  const f = politeFetch(baseFetch);
  const signals = [];
  const log = [];
  for (const c of companies) {
    for (const url of c.feeds ?? []) {
      try {
        const r = await f(url, { headers: { "user-agent": UA5, accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" } });
        if (!r.ok) {
          await r.body?.cancel().catch(() => {
          });
          log.push(`${c.name}: ${url} HTTP ${r.status}`);
          continue;
        }
        const items = parseFeed(await r.text());
        let n = 0;
        for (const it of items) {
          const id = it.link ?? `${c.name}|${it.title}`;
          if (seen.has(id)) continue;
          seen.add(id);
          if (it.date && Date.now() - Date.parse(it.date) > maxAgeDays * 864e5) continue;
          const k = classify2(it, rules);
          if (k.categories.length) {
            signals.push({ ...it, company: c.name, ...k });
            n++;
          }
        }
        log.push(`${c.name}: ${items.length} items, ${n} new signal${n === 1 ? "" : "s"}`);
      } catch (e) {
        log.push(`${c.name}: ${url} ${reason(e)}`);
      }
    }
  }
  writeJson(path, { seen: [...seen].slice(-5e3), last: (/* @__PURE__ */ new Date()).toISOString() });
  signals.sort((a, b) => b.score - a.score || (b.date ?? "").localeCompare(a.date ?? ""));
  const latestPath = statePath("signals-latest.json");
  const prior = readJson(latestPath, { signals: [] }).signals.filter((s) => !s.date || Date.now() - Date.parse(s.date) < maxAgeDays * 864e5);
  writeJson(latestPath, { updated: (/* @__PURE__ */ new Date()).toISOString(), signals: [...signals, ...prior].slice(0, 200) });
  return { signals, log };
}

// src/watch.ts
function titleMatches(title, roles, exclude = []) {
  const t = ` ${title.toLowerCase().replace(/[^a-z0-9+#]+/g, " ")} `;
  if (exclude.some((x) => t.includes(` ${x.toLowerCase()} `))) return false;
  return roles.some((r) => r.toLowerCase().split(/\s+/).filter(Boolean).every((w) => t.includes(` ${w} `) || t.includes(` ${w}s `)));
}
function placeMatches(job, countries) {
  if (!countries?.length) return true;
  const c = inferCountry(job.locationText);
  if (!c) return job.remoteType === "remote" || !job.locationText;
  return countries.map((x) => x.toUpperCase().replace(/^UK$/, "GB")).includes(c);
}
function newMatches(company, jobs, w, known, now = /* @__PURE__ */ new Date()) {
  const out2 = [];
  for (const j of jobs) {
    if (!titleMatches(j.title, w.roles, w.exclude) || !placeMatches(j, w.countries)) continue;
    const key = jobKey(company.name, j.title);
    if (known.has(key)) continue;
    known.add(key);
    out2.push({
      key,
      company: company.name,
      tier: company.tier ?? null,
      title: j.title,
      location: j.locationText,
      remote: j.remoteType,
      url: j.applyUrl,
      postedAt: j.postedAt,
      found: now.toISOString()
    });
  }
  return out2;
}
async function runWatch(w, opts = {}) {
  const statePathWatch = statePath("watch.json");
  const state = readJson(statePathWatch, { known: [], runs: 0 });
  const known = new Set(state.known);
  const firstRun = opts.first ?? state.runs === 0;
  const f = politeFetch(baseFetch);
  const alerts2 = [];
  const log = [];
  for (const c of w.companies) {
    if (!c.board) {
      log.push(`${c.name}: no board set (add board: vendor:board)`);
      continue;
    }
    const [vendor, ...b] = c.board.split(":");
    try {
      const r = await fetchAny({ vendor, board: b.join(":") }, { fetcher: f, maxDetails: 25 });
      const found = newMatches(c, r.jobs, w, known);
      alerts2.push(...found);
      log.push(`${c.name}: ${r.jobs.length} open, ${found.length} new match${found.length === 1 ? "" : "es"}`);
    } catch (e) {
      log.push(`${c.name}: ${reason(e)}`);
    }
  }
  writeJson(statePathWatch, { known: [...known], runs: state.runs + 1, last: (/* @__PURE__ */ new Date()).toISOString() });
  const fresh = firstRun ? [] : alerts2;
  if (fresh.length) {
    const path = statePath(`alerts-${today()}.json`);
    const prior = readJson(path, []);
    writeJson(path, [...prior, ...fresh]);
  }
  return { firstRun, baseline: firstRun ? alerts2.length : 0, alerts: fresh, log };
}

// src/cli.ts
function words(s) {
  return new Set(s.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length > 1));
}
function prescore(c, p) {
  const why = [];
  let s = 0;
  const t = c.title.toLowerCase();
  const best = Math.max(0, ...p.roles.map((r, i) => {
    const rw = words(r);
    const tw = words(t);
    const hit = [...rw].filter((w) => tw.has(w)).length / Math.max(1, rw.size);
    return hit * (1 - i * 0.05);
  }));
  s += best * 40;
  if (best >= 0.99) why.push("title matches a target role");
  if (p.seniority?.some((x) => t.includes(x.toLowerCase()))) {
    s += 10;
    why.push("seniority matches");
  }
  const age = c.postedAt ? (Date.now() - Date.parse(c.postedAt)) / 864e5 : 14;
  s += Math.max(0, 10 - age);
  if (c.remote === "remote") {
    s += p.remote === "required" || p.remote === "preferred" ? 12 : 4;
    why.push("remote");
  }
  if (c.pay?.max && p.pay?.base_min) {
    if (c.pay.max >= (p.pay.total_target ?? p.pay.base_min)) {
      s += 12;
      why.push(`pay up to ${c.pay.max.toLocaleString()}`);
    } else if (c.pay.max >= p.pay.base_min) s += 6;
  }
  if (c.sponsorFilings) {
    s += Math.min(12, Math.log10(1 + c.sponsorFilings) * 4);
    why.push(`${c.sponsorFilings} sponsor filings (${c.country ?? "?"})${c.sponsorVia?.includes("entities") ? `; ${c.sponsorVia}` : ""}`);
  } else if (c.sponsorMatched === false && p.needs_sponsorship) why.push("no sponsor record found under this name: check the legal name or ask");
  const gc = gcWeight;
  if (gc > 0 && (c.country ?? "US") === "US" && c.perm !== null) {
    const { certified, cases } = c.perm;
    const fam = c.perm.family;
    if (certified >= 10 && cases > 0 && certified / cases >= 0.85) {
      s += 6 * gc;
      why.push(`green-card sponsor (${certified} PERM certified)`);
    } else if (certified > 0) {
      s += 2 * gc;
      why.push(`some PERM history (${certified} certified)`);
    } else if (c.sponsorFilings) {
      s -= 4 * gc;
      why.push("no PERM cases on record: ask about green card timing");
    }
    if (fam && fam.name !== "other") {
      if (fam.certified >= 3) {
        s += 2 * gc;
        why.push(`${fam.certified} PERM certified for ${fam.name} roles`);
      } else if (certified >= 10 && fam.cases === 0) why.push(`PERM history, but none for ${fam.name} roles`);
    }
  }
  const tg = c.tags;
  const maxTravel = p.travel_max_pct ?? p.max_travel;
  if (tg.travelPct !== null && maxTravel !== void 0 && tg.travelPct > maxTravel) {
    s -= 10;
    why.push(`travel ${tg.travelPct}% (over your ${maxTravel}%)`);
  }
  if (tg.officeDays !== null && p.max_office_days !== void 0 && tg.officeDays > p.max_office_days) {
    s -= 6;
    why.push(`${tg.officeDays} office days a week (over your ${p.max_office_days})`);
  }
  if (tg.quota && p.avoid_quota) {
    s -= 10;
    why.push("mentions quota or commission");
  }
  if (tg.dataPlumbing !== null && tg.dataPlumbing >= 0.6 && p.avoid_data_plumbing) {
    s -= 6;
    why.push(`mostly data plumbing (${Math.round(tg.dataPlumbing * 100)}% of the work words)`);
  }
  if (p.companies?.prefer?.some((x) => normalizeCompanyName(x) === normalizeCompanyName(c.company))) {
    s += 15;
    why.push("preferred company");
  }
  if (c.gates.verdict === "FLAG") {
    s -= 8;
    why.push("gate flag: check");
  }
  return { score: Math.round(s), why };
}
var emptyDropped = () => ({ seen: 0, country: 0, title: 0, avoid: 0, gate: 0, pay: 0, sponsor: 0, remote: 0, old: 0, duplicate: 0 });
var gcWeight = 0;
var gcNote = null;
function context(p, days) {
  const gc = p.green_card ?? (p.needs_sponsorship ? "normal" : "off");
  gcWeight = gc === "important" ? 2 : gc === "normal" ? 1 : 0;
  const im = readYaml(join3(meDir, "immigration.yaml"));
  const approved = im?.green_card?.i140_approved || im?.niw?.approved_on || (im?.niw?.status === "approved" ? "yes" : null);
  gcNote = null;
  if (approved && gcWeight) {
    gcWeight /= 2;
    gcNote = "an I-140 is approved, so the priority date carries over: PERM records count half";
  }
  return {
    p,
    days,
    countries: (p.countries ?? ["US"]).map((c) => c.toUpperCase().replace(/^UK$/, "GB")),
    status: p.work_status ?? (p.needs_sponsorship ? "needs_sponsorship" : null),
    declared: (p.languages ?? []).map((l) => ({ language: l.language, level: /native/i.test(l.level) ? "native" : /fluent|c2/i.test(l.level) ? "C2" : /c1|professional/i.test(l.level) ? "C1" : /b2|conversational/i.test(l.level) ? "B2" : /b1/i.test(l.level) ? "B1" : "A2" })),
    avoid: new Set((p.companies?.avoid ?? []).map(normalizeCompanyName)),
    exclude: (p.exclude_titles ?? []).map((x) => x.toLowerCase())
  };
}
function consider(ctx, seen, j, company, source, c0, now, reposts) {
  const { p, days, countries, status, declared, avoid, exclude } = ctx;
  const key = jobKey(company, j.title);
  const prior = seen[key];
  if (prior) {
    const v = repostVerdict(prior, j.postedAt, now);
    if (prior.last?.slice(0, 10) !== now.toISOString().slice(0, 10)) prior.n = (prior.n ?? 1) + 1;
    prior.last = now.toISOString();
    if (j.postedAt && (!prior.posted || j.postedAt > prior.posted)) prior.posted = j.postedAt;
    if (v.repost && prior.status !== "applied" && !reposts.some((r) => r.key === key))
      reposts.push({ key, company, title: j.title, url: j.applyUrl, note: v.note, status: prior.status });
    return { drop: "seen" };
  }
  const country = c0 ?? inferCountry(j.locationText);
  if (country && !countries.includes(country)) return { drop: "country" };
  if (p.cities?.length && j.remoteType !== "remote" && !p.cities.some((c) => (j.locationText ?? "").toLowerCase().includes(c.toLowerCase()))) return { drop: "country" };
  const t = j.title.toLowerCase();
  if (exclude.some((x) => t.includes(x))) return { drop: "title" };
  if (!p.roles.some((r) => [...words(r)].some((w) => w.length > 2 && words(t).has(w)))) return { drop: "title" };
  if (avoid.has(normalizeCompanyName(company))) return { drop: "avoid" };
  if (p.remote === "required" && j.remoteType !== "remote") return { drop: "remote" };
  if (j.postedAt && (now.getTime() - Date.parse(j.postedAt)) / 864e5 > Math.max(days, 1) + 30) return { drop: "old" };
  if (j.pay?.max && p.pay?.base_min && (j.pay.currency ?? p.pay.currency) === (p.pay.currency ?? "USD") && j.pay.max < p.pay.base_min * 0.9) return { drop: "pay" };
  const guarded = j.descriptionText ? guardPosting(j.descriptionText) : null;
  const text = guarded?.text ?? j.descriptionText ?? "";
  const gates = [eligibilityGate(postingSignals(text), status)];
  if (declared.length) gates.push(languageGate(text, declared));
  const verdict = gates.some((g) => g.verdict === "FAIL") ? "FAIL" : gates.some((g) => g.verdict === "FLAG") ? "FLAG" : "PASS";
  const notes = gates.flatMap((g) => g.notes);
  if (verdict === "FAIL") {
    seen[key] = { first: now.toISOString(), status: "gate-fail", note: notes.join(" | ").slice(0, 300), title: j.title, company, url: j.applyUrl, last: now.toISOString(), n: 1, posted: j.postedAt };
    return { drop: "gate" };
  }
  const sp = sponsorLookup(company, country && country !== "US" ? country : "US");
  const filings = sp ? sp.filings : null;
  if (p.needs_sponsorship && (country ?? "US") === "US" && sp) {
    if (sp.matched && (p.min_sponsor_filings ?? 0) > 0 && sp.filings < (p.min_sponsor_filings ?? 0)) return { drop: "sponsor" };
    if (!sp.matched && p.drop_unknown_sponsors) return { drop: "sponsor" };
  }
  const kind = roleKind(j.title);
  const perm = (country ?? "US") === "US" ? permRecord(company, kind) : null;
  const base = {
    key,
    title: j.title,
    company,
    location: j.locationText,
    country,
    remote: j.remoteType,
    url: j.applyUrl,
    postedAt: j.postedAt,
    pay: j.pay,
    source,
    sponsorFilings: filings,
    sponsorMatched: sp ? sp.matched : null,
    sponsorVia: sp?.via ?? null,
    perm,
    kind,
    tags: roleTags(text),
    gates: { verdict, notes },
    description: text.slice(0, 6e3),
    integrity: guarded && guarded.report.level === "alarm" ? guarded.report.verdict : null
  };
  const { score, why } = prescore(base, p);
  if (base.integrity) why.unshift(`posting has hidden text aimed at AI (${base.integrity}): read it yourself before applying`);
  return { candidate: { ...base, prescore: base.integrity ? score - 15 : score, why } };
}
async function run() {
  const p = readYaml(join3(meDir, "preferences.yaml"));
  if (!p) {
    console.error(`No ${join3(meDir, "preferences.yaml")}: run /setup first.`);
    process.exit(2);
  }
  const days = Number(flag("days") ?? p.sources?.days ?? 3);
  const limit = Number(flag("limit") ?? 60);
  const countries = (p.countries ?? ["US"]).map((c) => c.toUpperCase());
  const seen = loadSeen();
  const now = /* @__PURE__ */ new Date();
  const f = politeFetch(baseFetch);
  const raw = [];
  const log = [];
  if (p.sources?.boards !== false && !has("no-boards")) {
    const boards = [...readCsv(join3(ROOT, "data", "companies.csv")), ...readCsv(join3(meDir, "companies.csv"))].filter((b) => b.ats_vendor && b.ats_board);
    let i = 0, ok = 0, failed = 0;
    const failures = [];
    const status = readJson(statePath("board-status.json"), {});
    const at = now.toISOString();
    const worker = async () => {
      while (i < boards.length) {
        const b = boards[i++];
        try {
          const r = await fetchAny({ vendor: b.ats_vendor, board: b.ats_board }, { fetcher: f, maxDetails: 40 });
          for (const j of r.jobs) raw.push({ job: j, company: b.name, source: b.ats_vendor, country: inferCountry(j.locationText) });
          recordStatus(status, b.ats_vendor, b.ats_board, true, r.jobs.length, null, at);
          ok++;
        } catch (e) {
          failed++;
          failures.push(`${b.name} (${b.ats_vendor}): ${reason(e)}`);
          recordStatus(status, b.ats_vendor, b.ats_board, false, 0, reason(e), at);
        }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    writeJson(statePath("board-status.json"), status);
    log.push(`boards: ${ok} read, ${failed} failed, of ${boards.length}`);
    for (const x of failures.slice(0, 25)) log.push(`  ${x}`);
    if (failures.length > 25) log.push(`  \u2026and ${failures.length - 25} more`);
  }
  if (p.sources?.freehire !== false && !has("no-freehire")) {
    for (const country of countries) for (const role of p.roles) {
      const r = await searchFreehire({ q: role, country: country.toLowerCase(), days, fetcher: f });
      for (const j of r.jobs) raw.push(j);
      log.push(`freehire ${country} "${role}": ${r.jobs.length}${r.stopped ? ` (stopped: ${r.stopped})` : ""}`);
      if (r.stopped?.includes("429")) break;
    }
  }
  const byKey = /* @__PURE__ */ new Map();
  const reposts = [];
  const dropped = emptyDropped();
  const ctx = context(p, days);
  for (const { job: j, company, source, country: c0 } of raw) {
    const key = jobKey(company, j.title);
    if (byKey.has(key)) continue;
    const r = consider(ctx, seen, j, company, source, c0, now, reposts);
    if ("drop" in r) {
      dropped[r.drop]++;
      continue;
    }
    byKey.set(key, r.candidate);
  }
  const { kept, folded } = foldNearDuplicates([...byKey.values()]);
  dropped.duplicate = folded;
  const list = kept.sort((a, b) => b.prescore - a.prescore).slice(0, limit);
  for (const c of list) if (c.alsoAt?.length) c.why.push(`also posted ${c.alsoAt.length}\xD7 more (folded)`);
  const path = flag("out") ?? statePath(`candidates-${today()}.json`);
  const carried = carryOver(path, list, seen);
  writeJson(path, { generated: now.toISOString(), days, log, dropped, total: kept.length, reposts, carried: carried.length, candidates: [...list, ...carried] });
  for (const c of [...list, ...list.flatMap((x) => (x.alsoAt ?? []).map((a) => ({ ...x, key: jobKey(x.company, a.title), title: a.title, url: a.url })))])
    seen[c.key] ??= { first: now.toISOString(), status: "candidate", title: c.title, company: c.company, url: c.url, last: now.toISOString(), n: 1, posted: c.postedAt };
  saveSeen(seen);
  out({ wrote: path, fetched: raw.length, kept: kept.length, offered: list.length, reposts: reposts.length, dropped, log });
}
function carryOver(path, fresh, seen) {
  if (!existsSync3(path)) return [];
  const prev = readJson(path, {}).candidates ?? [];
  const have = new Set(fresh.map((c) => c.key));
  return prev.filter((c) => !have.has(c.key) && (seen[c.key]?.status ?? "candidate") === "candidate");
}
function trackerTargets() {
  const rows = readCsv(statePath("applications.csv"));
  const open = rows.filter((r) => !["Rejected", "Withdrawn", "Accepted", "No response"].includes(r.Status ?? ""));
  const t = open.map((r) => ({ company: r.Company ?? "", role: r.Role, url: r["Posting URL"] || null }));
  const w = readYaml(join3(meDir, "watchlist.yaml"));
  for (const c of w?.companies ?? []) if (!t.some((x) => normalizeCompanyName(x.company) === normalizeCompanyName(c.name))) t.push({ company: c.name });
  return t.filter((x) => x.company);
}
async function referrals() {
  const sub = positional[0];
  const store = join3(meDir, "network", "contacts.json");
  if (sub === "import") {
    const lists = [readJson(store, [])];
    const warnings = [];
    const li = flag("linkedin");
    if (li) {
      const r = importLinkedIn(readFileSync3(li, "utf8"), flag("messages") ? readFileSync3(flag("messages"), "utf8") : null);
      lists.push(r.contacts);
      warnings.push(...r.warnings);
    }
    if (flag("google")) lists.push(fromGoogleCsv(readFileSync3(flag("google"), "utf8")));
    if (flag("csv")) lists.push(fromGenericCsv(readFileSync3(flag("csv"), "utf8")));
    const merged = mergeContacts(...lists);
    writeJson(store, merged);
    const companies = new Set(merged.map((c) => c.companyNorm).filter(Boolean));
    return out({ wrote: store, contacts: merged.length, companies: companies.size, warnings });
  }
  if (sub === "match") {
    const history = readCsv(join3(meDir, "network", "email_history.csv")).map((r) => ({ email: r.email ?? "", name: r.name, sent: Number(r.sent) || 0, received: Number(r.received) || 0, last: r.last || null }));
    const contacts = applyEmailHistory(readJson(store, []), history);
    if (!contacts.length) {
      console.error(`No contacts yet: scout referrals import --linkedin Connections.csv (see /referrals).`);
      process.exit(2);
    }
    const targets = flag("companies") ? flag("companies").split(",").map((c) => ({ company: c.trim() })) : trackerTargets();
    const cv = readYaml(join3(meDir, "cv.yaml"));
    const matches2 = matchTargets(contacts, targets, flag("sender") ?? cv?.basics?.name ?? "");
    writeJson(statePath(`referrals-${today()}.json`), matches2);
    return out({ targets: targets.length, withContacts: matches2.length, matches: matches2.map((m) => ({ ...m, contacts: m.contacts.map(({ ask, ...c }) => ({ name: c.name, title: c.title, warmth: c.warmth, source: c.source, email: c.email, profileUrl: c.profileUrl, ask })) })) });
  }
  console.error("usage: referrals import [--linkedin F] [--messages F] [--google F] [--csv F] | referrals match [--companies A,B] [--sender NAME]");
  process.exit(2);
}
function postingsForGaps(days) {
  const stateDir = join3(meDir, "state");
  const cutoff = Date.now() - days * 864e5;
  const seen = loadSeen();
  const posts = /* @__PURE__ */ new Map();
  if (existsSync3(stateDir)) for (const f of readdirSync(stateDir).filter((x) => /^candidates-\d{4}-\d{2}-\d{2}\.json$/.test(x))) {
    if (Date.parse(f.slice(11, 21)) < cutoff) continue;
    const d = readJson(join3(stateDir, f), { candidates: [] });
    for (const c of d.candidates) posts.set(c.key, { title: c.title, text: c.description, fit: seen[c.key]?.score ?? null });
  }
  const appDir = join3(meDir, "applications");
  if (existsSync3(appDir)) for (const k of readdirSync(appDir)) {
    const pth = join3(appDir, k, "posting.md");
    if (existsSync3(pth)) posts.set(k, { title: readFileSync3(pth, "utf8").split("\n").find((l) => l.startsWith("# "))?.slice(2) ?? k, text: readFileSync3(pth, "utf8"), fit: seen[k]?.score ?? null });
  }
  return [...posts.values()];
}
async function alerts() {
  const p = readYaml(join3(meDir, "preferences.yaml"));
  if (!p) {
    console.error("No me/preferences.yaml: run /setup first.");
    process.exit(2);
  }
  const files = positional.flatMap((x) => existsSync3(x) && statSync(x).isDirectory() ? readdirSync(x).filter((f2) => /\.(html?|txt|eml)$/i.test(f2)).map((f2) => join3(x, f2)) : [x]);
  if (!files.length) {
    console.error("usage: alerts <email files or a folder of them> (save alert emails from Gmail first; see /alerts)");
    process.exit(2);
  }
  const parsed = [];
  for (const f2 of files) parsed.push(...parseAlertEmail(readFileSync3(f2, "utf8")));
  const unique = [...new Map(parsed.map((a) => [jobKey(a.company ?? "?", a.title), a])).values()].filter((a) => a.company);
  const seen = loadSeen();
  const now = /* @__PURE__ */ new Date();
  const ctx = context(p, 30);
  const f = politeFetch(baseFetch);
  const cache2 = /* @__PURE__ */ new Map();
  const candidates = [];
  const dropped = emptyDropped();
  const reposts = [];
  const country = (ctx.countries[0] ?? "US").toLowerCase();
  for (const a of unique) {
    let job = null;
    if (!has("no-resolve")) {
      const q = a.title.replace(/\(.*?\)/g, "").trim();
      if (!cache2.has(q)) {
        const r2 = await searchFreehire({ q, country, days: 30, fetcher: f, maxPages: 1 });
        cache2.set(q, r2.jobs.map((x) => ({ ...x.job, company: x.company })));
      }
      const norm = normalizeCompanyName(a.company);
      job = (cache2.get(q) ?? []).find((x) => normalizeCompanyName(x.company) === norm) ?? null;
    }
    const j = job ?? {
      title: a.title,
      locationText: a.location,
      remoteType: /remote/i.test(a.location ?? "") ? "remote" : "unknown",
      applyUrl: a.fetchable ? a.link : null,
      postedAt: null,
      descriptionText: "",
      pay: null
    };
    const r = consider(ctx, seen, j, a.company, `alert:${a.source}`, null, now, reposts);
    if ("drop" in r) {
      dropped[r.drop]++;
      continue;
    }
    if (!job) r.candidate.why.push("employer posting not found yet: find it on the company's careers site before /apply");
    candidates.push({ ...r.candidate, alert: a, matched: !!job });
  }
  candidates.sort((x, y) => y.prescore - x.prescore);
  const path = statePath(`alert-candidates-${today()}.json`);
  const carried = carryOver(path, candidates, seen);
  writeJson(path, { generated: now.toISOString(), files: files.length, parsed: parsed.length, unique: unique.length, dropped, reposts, carried: carried.length, candidates: [...candidates, ...carried] });
  for (const c of candidates) seen[c.key] ??= { first: now.toISOString(), status: "candidate", title: c.title, company: c.company, url: c.url, last: now.toISOString(), n: 1, posted: c.postedAt };
  saveSeen(seen);
  out({ wrote: path, emails: files.length, jobs: parsed.length, unique: unique.length, kept: candidates.length, matchedToEmployer: candidates.filter((c) => c.matched).length, dropped });
}
function coverageCompanies() {
  const byName = /* @__PURE__ */ new Map();
  for (const b of [...readCsv(join3(ROOT, "data", "companies.csv")), ...readCsv(join3(meDir, "companies.csv"))])
    byName.set(normalizeCompanyName(b.name), { name: b.name, vendor: b.ats_vendor || null, board: b.ats_board || null, domain: b.domain || null, tier: null, watch: false });
  const wl = readYaml(join3(meDir, "watchlist.yaml"));
  for (const c of wl?.companies ?? []) {
    const [vendor, ...rest2] = (c.board ?? "").split(":");
    const k = normalizeCompanyName(c.name);
    const prev = byName.get(k);
    byName.set(k, { name: c.name, vendor: vendor || prev?.vendor || null, board: rest2.join(":") || prev?.board || null, domain: prev?.domain ?? null, tier: c.tier ?? null, watch: true });
  }
  return [...byName.values()];
}
async function coverage() {
  const status = readJson(statePath("board-status.json"), {});
  let companies = coverageCompanies();
  if (has("probe")) {
    const f = politeFetch(baseFetch);
    const at = (/* @__PURE__ */ new Date()).toISOString();
    for (const c of companies.filter((x) => x.vendor && x.board && (x.watch || has("all")))) {
      try {
        const r = await fetchAny({ vendor: c.vendor, board: c.board }, { fetcher: f, maxPages: 1, maxDetails: 0 });
        recordStatus(status, c.vendor, c.board, true, r.jobs.length, null, at);
      } catch (e) {
        recordStatus(status, c.vendor, c.board, false, 0, reason(e), at);
      }
    }
    writeJson(statePath("board-status.json"), status);
  }
  if (!has("all")) companies = companies.filter((c) => c.watch || c.vendor && c.board && status[`${c.vendor}:${c.board}`]?.ok === false);
  const rows = coverageRows(companies, status);
  writeJson(statePath("coverage.json"), { generated: (/* @__PURE__ */ new Date()).toISOString(), rows });
  if (has("json")) return out(rows);
  console.log(coverageMarkdown(rows));
}
async function recheck() {
  const csv = join3(meDir, "state", "applications.csv");
  const active = /* @__PURE__ */ new Set(["Shortlisted", "Drafting", "Ready to apply", "Applied", "Recruiter screen", "Interviewing"]);
  const rows = readCsv(csv).filter((r) => active.has(r.Status ?? "") && r["Posting URL"]).map((r) => ({ key: r.Key, company: r.Company, role: r.Role, status: r.Status, url: r["Posting URL"] }));
  const companies = coverageCompanies();
  const f = politeFetch(baseFetch);
  const results = [];
  const cache2 = /* @__PURE__ */ new Map();
  for (const r of rows) {
    const c = companies.find((x) => companyMatches(x.name, r.company) && x.vendor && x.board);
    if (!c) {
      results.push({ key: r.key, company: r.company, role: r.role, status: r.status, state: "unknown", note: "no readable board for this company" });
      continue;
    }
    const k = `${c.vendor}:${c.board}`;
    if (!cache2.has(k)) {
      try {
        const x = await fetchAny({ vendor: c.vendor, board: c.board }, { fetcher: f, maxDetails: 0 });
        cache2.set(k, { jobs: x.jobs, complete: x.complete !== false });
      } catch {
        cache2.set(k, null);
      }
    }
    const got = cache2.get(k);
    results.push(got ? recheckRole(r, got.jobs, got.complete) : { key: r.key, company: r.company, role: r.role, status: r.status, state: "unknown", note: "couldn't read the board this time" });
  }
  const path = statePath(`recheck-${today()}.json`);
  writeJson(path, { generated: (/* @__PURE__ */ new Date()).toISOString(), checked: results.length, results });
  out({
    wrote: path,
    checked: results.length,
    closed: results.filter((x) => x.state === "closed").length,
    reposted: results.filter((x) => x.state === "reposted").length,
    changes: results.filter((x) => x.state === "closed" || x.state === "reposted")
  });
}
async function main() {
  if (cmd === "run") return run();
  if (cmd === "coverage") return coverage();
  if (cmd === "tags") {
    const src = positional[0] && positional[0] !== "-" ? readFileSync3(positional[0], "utf8") : readFileSync3(0, "utf8");
    return out({ kind: flag("title") ? roleKind(flag("title")) : null, ...roleTags(guardPosting(src).text) });
  }
  if (cmd === "recheck") return recheck();
  if (cmd === "board") {
    const [vendor, ...b] = (positional[0] ?? "").split(":");
    const r = await fetchAny({ vendor, board: b.join(":") }, { fetcher: politeFetch(baseFetch), maxPages: 2, maxDetails: 3 });
    return out({ jobs: r.jobs.length, complete: r.complete, listed: r.listed, sample: r.jobs.slice(0, 3).map((j) => ({ title: j.title, location: j.locationText, url: j.applyUrl })) });
  }
  if (cmd === "guard") {
    const src = positional[0] && positional[0] !== "-" ? readFileSync3(positional[0], "utf8") : readFileSync3(0, "utf8");
    const { text, report } = guardPosting(src);
    return out({ report, text });
  }
  if (cmd === "fetch") {
    const url = positional[0];
    if (/(^|\.)linkedin\.com$/i.test(new URL(url).hostname)) {
      console.error("scout: linkedin.com is never fetched; find the employer's own posting.");
      process.exit(2);
    }
    const r = await politeFetch(baseFetch)(url, { headers: { "user-agent": UA5, accept: "text/html,application/json" } });
    const body = await r.text();
    const jp = jobPostingsIn(body)[0];
    const { text, report } = guardPosting(jp && typeof jp.description === "string" ? `<h1>${jp.title ?? ""}</h1>${jp.description}` : body);
    return out({ status: r.status, structured: !!jp, title: jp?.title ?? null, report, text: text.slice(0, 2e4) });
  }
  if (cmd === "sponsor") {
    const name = positional.join(" ");
    const country = (flag("country") ?? "US").toUpperCase();
    const sp = sponsorLookup(name, country);
    return console.log(JSON.stringify({
      employer: name,
      norm: normalizeCompanyName(name),
      filings: sp?.filings ?? null,
      found: sp?.matched ?? null,
      via: sp?.via ?? null,
      perm: country === "US" ? permRecord(name, flag("kind") ?? null) : null
    }));
  }
  if (cmd === "mark") {
    const [key, status] = positional;
    const s = loadSeen();
    if (!key || !status) {
      console.error("usage: mark <key> <status> [--score N] [--note text]");
      process.exit(2);
    }
    s[key] = { ...s[key] ?? { first: (/* @__PURE__ */ new Date()).toISOString(), title: "", company: "", url: null }, status, score: flag("score") ? Number(flag("score")) : s[key]?.score, note: flag("note") ?? s[key]?.note };
    saveSeen(s);
    return console.log(JSON.stringify({ key, ...s[key] }));
  }
  if (cmd === "watch") {
    const w = readYaml(join3(meDir, "watchlist.yaml"));
    if (!w?.companies?.length) {
      console.error(`No companies in ${join3(meDir, "watchlist.yaml")} (copy me.example/watchlist.yaml).`);
      process.exit(2);
    }
    return out(await runWatch(w, { first: has("first") }));
  }
  if (cmd === "signals") {
    const w = readYaml(join3(meDir, "watchlist.yaml"));
    const rules = readYaml(join3(meDir, "signals.yaml")) ?? readYaml(join3(ROOT, "data", "signals.yaml"));
    if (!w?.companies?.some((c) => c.feeds?.length)) {
      console.error("No feeds in me/watchlist.yaml (add feeds: [url] to companies).");
      process.exit(2);
    }
    return out(await runSignals(w.companies, rules?.rules ?? [], Number(flag("days") ?? 45)));
  }
  if (cmd === "referrals") return referrals();
  if (cmd === "alerts") return alerts();
  if (cmd === "gaps") {
    const posts = postingsForGaps(Number(flag("days") ?? 30));
    if (!posts.length) {
      console.error("No postings yet: run /scout first.");
      process.exit(2);
    }
    const cvPath = join3(meDir, "cv.yaml");
    const r = skillGaps(posts, existsSync3(cvPath) ? readFileSync3(cvPath, "utf8") : "");
    writeJson(statePath(`gaps-${today()}.json`), r);
    return console.log(gapMarkdown(r, Number(flag("limit") ?? 25)));
  }
  if (cmd === "ats") {
    const textPath = flag("text");
    if (!textPath) {
      console.error("usage: ats --text cv.txt [--pages N] [--posting posting.md] [--required 'a|b'] [--min-pages 1 --max-pages 2]");
      process.exit(2);
    }
    const posting = flag("posting") ? readFileSync3(flag("posting"), "utf8") : null;
    const req = posting ? extractRequirements(posting.split("\n").find((l) => l.trim())?.replace(/^#\s*/, "") ?? "", posting) : null;
    const keywords = req ? [...req.mustHave, ...req.niceToHave] : [];
    return out(checkTextLayer({
      text: readFileSync3(textPath, "utf8"),
      pages: flag("pages") ? Number(flag("pages")) : null,
      expectedPages: { min: flag("min-pages") ? Number(flag("min-pages")) : void 0, max: flag("max-pages") ? Number(flag("max-pages")) : void 0 },
      required: (flag("required") ?? "").split("|").map((s) => s.trim()).filter(Boolean),
      keywords
    }));
  }
  console.error("commands: run | board | guard | fetch | sponsor | mark | watch | signals | alerts | referrals | gaps | ats | coverage | recheck | tags   (see the header of tools/scout/src/cli.ts)");
  process.exit(2);
}
main().catch((e) => {
  console.error(`scout: ${reason(e)}`);
  if (process.env.SCOUT_DEBUG) console.error(e);
  process.exit(1);
});
export {
  jobKey
};
